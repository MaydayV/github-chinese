package main

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/http/httptrace"
	"net/url"
	"strings"
	"sync"
	"sync/atomic"
	"time"
)

const (
	defaultAPIBase          = "https://index-translate.bilibili.com/v1"
	defaultHost             = "127.0.0.1"
	defaultPort             = 8080
	defaultUserAgent        = "Index-Translate-Client/1.0"
	maxRequestBytes         = 8 << 20
	upstreamBodyIdleTimeout = 120 * time.Second
)

var (
	bridgeVersion   = "1.1.0"
	bridgeBuildDate = "2026-12-16"
)

type ProxyConfig struct {
	Host    string
	Port    int
	APIBase string
}

type ProxyServer struct {
	server     *http.Server
	listener   net.Listener
	baseCancel context.CancelFunc
	client     *http.Client
	serveErr   chan error
}

func (p *ProxyServer) ListenAddr() string {
	if p == nil || p.listener == nil {
		return ""
	}
	return p.listener.Addr().String()
}

func (p *ProxyServer) Done() <-chan error {
	if p == nil || p.serveErr == nil {
		ch := make(chan error)
		close(ch)
		return ch
	}
	return p.serveErr
}

func (p *ProxyServer) Shutdown(ctx context.Context) error {
	if p == nil {
		return nil
	}
	if p.baseCancel != nil {
		p.baseCancel()
	}
	var err error
	if p.server != nil {
		err = p.server.Shutdown(ctx)
		if err != nil {
			_ = p.server.Close()
		}
	}
	if p.client != nil {
		p.client.CloseIdleConnections()
	}
	return err
}

func newUpstreamHTTPClient() *http.Client {
	return &http.Client{
		Transport: &http.Transport{
			Proxy: http.ProxyFromEnvironment,
			DialContext: (&net.Dialer{
				Timeout:   15 * time.Second,
				KeepAlive: 30 * time.Second,
			}).DialContext,
			ForceAttemptHTTP2:     true,
			MaxIdleConns:          16,
			MaxIdleConnsPerHost:   16,
			MaxConnsPerHost:       32,
			IdleConnTimeout:       90 * time.Second,
			TLSHandshakeTimeout:   15 * time.Second,
			ResponseHeaderTimeout: 120 * time.Second,
			ExpectContinueTimeout: 1 * time.Second,
		},
	}
}

func stripPort(hostport string) string {
	hostport = strings.TrimSpace(hostport)
	if hostport == "" {
		return ""
	}
	if strings.HasPrefix(hostport, "[") {
		if h, _, err := net.SplitHostPort(hostport); err == nil {
			return strings.Trim(h, "[]")
		}
		return strings.TrimSuffix(strings.TrimPrefix(hostport, "["), "]")
	}
	if h, _, err := net.SplitHostPort(hostport); err == nil {
		return h
	}
	if strings.Count(hostport, ":") > 1 {
		return hostport
	}
	return hostport
}

func isLoopbackHostname(host string) bool {
	switch strings.ToLower(strings.TrimSpace(host)) {
	case "127.0.0.1", "localhost", "::1":
		return true
	default:
		return false
	}
}

func isAllowedHost(reqHost, listenHost string) bool {
	h := stripPort(reqHost)
	if h == "" {
		return false
	}
	if isLoopbackHostname(h) {
		return true
	}
	lh := strings.TrimSpace(stripPort(listenHost))
	if lh == "0.0.0.0" || lh == "::" {
		return net.ParseIP(h) != nil
	}
	return lh != "" && strings.EqualFold(h, lh)
}

func isAllowedOrigin(origin string) bool {
	trimmed := strings.TrimSpace(origin)
	if trimmed == "" {
		return true
	}
	u, err := url.Parse(trimmed)
	if err != nil || u == nil {
		return false
	}
	scheme := strings.ToLower(u.Scheme)
	switch scheme {
	case "chrome-extension", "moz-extension", "ms-browser-extension", "safari-web-extension":
		return u.Host != ""
	case "http", "https":
		return isLoopbackHostname(u.Hostname())
	default:
		return false
	}
}

func setBridgeHeaders(w http.ResponseWriter) {
	h := w.Header()
	h.Set("X-Bridge-Version", bridgeVersion)
	h.Set("X-Bridge-Date", bridgeBuildDate)
}

func setCORSHeaders(w http.ResponseWriter, origin string) {
	h := w.Header()
	if origin != "" && isAllowedOrigin(origin) {
		h.Set("Access-Control-Allow-Origin", origin)
		h.Add("Vary", "Origin")
	}
	h.Set("Access-Control-Allow-Methods", "GET, HEAD, POST, OPTIONS")
	h.Set("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Requested-With")
	h.Set("Access-Control-Expose-Headers", "X-Bridge-Version, X-Bridge-Date, Retry-After")
	h.Set("Access-Control-Max-Age", "86400")
}

type defaultsProbe struct {
	Temperature        *json.RawMessage `json:"temperature"`
	ChatTemplateKwargs *struct {
		EnableThinking *json.RawMessage `json:"enable_thinking"`
	} `json:"chat_template_kwargs"`
}

func injectDefaults(rawBody []byte) []byte {
	var probe defaultsProbe
	if err := json.Unmarshal(rawBody, &probe); err == nil {
		hasTemp := probe.Temperature != nil && !bytes.Equal(bytes.TrimSpace(*probe.Temperature), []byte("null"))
		hasThinking := probe.ChatTemplateKwargs != nil && probe.ChatTemplateKwargs.EnableThinking != nil
		if hasTemp && hasThinking {
			return rawBody
		}
	}

	var payload map[string]any
	dec := json.NewDecoder(bytes.NewReader(rawBody))
	dec.UseNumber()
	if err := dec.Decode(&payload); err != nil || payload == nil {
		return rawBody
	}

	kwargs, ok := payload["chat_template_kwargs"].(map[string]any)
	if !ok || kwargs == nil {
		kwargs = map[string]any{}
		payload["chat_template_kwargs"] = kwargs
	}
	if _, exists := kwargs["enable_thinking"]; !exists {
		kwargs["enable_thinking"] = false
	}
	if temp, exists := payload["temperature"]; !exists || temp == nil {
		payload["temperature"] = 0.0
	}

	encoded, err := json.Marshal(payload)
	if err != nil {
		return rawBody
	}
	return encoded
}

func resolveUpstreamPath(reqPath string) (string, bool) {
	switch reqPath {
	case "/v1/chat/completions", "/chat/completions":
		return "/chat/completions", true
	case "/v1/completions", "/completions":
		return "/completions", true
	case "/v1/responses", "/responses":
		return "/responses", true
	default:
		return "", false
	}
}

func isTransientEOF(err error) bool {
	if err == nil || errors.Is(err, context.Canceled) || errors.Is(err, context.DeadlineExceeded) {
		return false
	}
	if errors.Is(err, io.EOF) || errors.Is(err, io.ErrUnexpectedEOF) {
		return true
	}
	msg := err.Error()
	return strings.Contains(msg, "EOF") || strings.Contains(msg, "connection reset by peer")
}

// NewHandler creates the OpenAI-compatible local bridge HTTP handler mirroring call_api.py --serve.
func NewHandler(apiBase string, client *http.Client) http.Handler {
	return NewHandlerWithConfig(ProxyConfig{
		Host:    defaultHost,
		APIBase: apiBase,
	}, client)
}

// NewHandlerWithConfig creates the hardened local bridge HTTP handler bound to the given config.
func NewHandlerWithConfig(cfg ProxyConfig, client *http.Client) http.Handler {
	base := strings.TrimRight(strings.TrimSpace(cfg.APIBase), "/")
	if base == "" {
		base = defaultAPIBase
	}
	listenHost := strings.TrimSpace(cfg.Host)
	if listenHost == "" {
		listenHost = defaultHost
	}
	if client == nil {
		client = newUpstreamHTTPClient()
	}

	startedAt := time.Now()
	var requestsTotal atomic.Int64
	var errorsTotal atomic.Int64
	var lastErrMu sync.Mutex
	var lastError string
	recordError := func(msg string) {
		errorsTotal.Add(1)
		lastErrMu.Lock()
		lastError = msg
		lastErrMu.Unlock()
	}

	modelsBody, _ := json.Marshal(map[string]any{
		"object": "list",
		"data": []map[string]string{
			{"id": "Index-Translate-35B-A3B", "object": "model"},
			{"id": "Index-Translate-2B", "object": "model"},
			{"id": "Index-Translate-9B", "object": "model"},
		},
	})
	readyBody := []byte(fmt.Sprintf("Index-Translate Proxy Ready (v%s)\n", bridgeVersion))

	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		setBridgeHeaders(w)

		if !isAllowedHost(r.Host, listenHost) {
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusForbidden)
			_, _ = w.Write([]byte(`{"error":"forbidden host"}`))
			return
		}

		origin := r.Header.Get("Origin")
		if !isAllowedOrigin(origin) {
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusForbidden)
			_, _ = w.Write([]byte(`{"error":"forbidden origin"}`))
			return
		}

		setCORSHeaders(w, origin)

		switch r.Method {
		case http.MethodOptions:
			w.WriteHeader(http.StatusOK)
			return

		case http.MethodGet, http.MethodHead:
			isHead := r.Method == http.MethodHead
			switch r.URL.Path {
			case "/v1/models", "/models":
				w.Header().Set("Content-Type", "application/json")
				w.Header().Set("Content-Length", fmt.Sprintf("%d", len(modelsBody)))
				w.WriteHeader(http.StatusOK)
				if !isHead {
					_, _ = w.Write(modelsBody)
				}
			case "/health", "/v1/health":
				lastErrMu.Lock()
				le := lastError
				lastErrMu.Unlock()
				healthBody, _ := json.Marshal(map[string]any{
					"status":         "ok",
					"version":        bridgeVersion,
					"build_date":     bridgeBuildDate,
					"uptime_sec":     int64(time.Since(startedAt).Seconds()),
					"requests_total": requestsTotal.Load(),
					"errors_total":   errorsTotal.Load(),
					"last_error":     le,
				})
				w.Header().Set("Content-Type", "application/json")
				w.Header().Set("Content-Length", fmt.Sprintf("%d", len(healthBody)))
				w.WriteHeader(http.StatusOK)
				if !isHead {
					_, _ = w.Write(healthBody)
				}
			case "/":
				w.Header().Set("Content-Type", "text/plain; charset=utf-8")
				w.Header().Set("Content-Length", fmt.Sprintf("%d", len(readyBody)))
				w.WriteHeader(http.StatusOK)
				if !isHead {
					_, _ = w.Write(readyBody)
				}
			default:
				w.WriteHeader(http.StatusNotFound)
			}
			return

		case http.MethodPost:
			upstreamPath, ok := resolveUpstreamPath(r.URL.Path)
			if !ok {
				w.WriteHeader(http.StatusNotFound)
				return
			}

			requestsTotal.Add(1)

			r.Body = http.MaxBytesReader(w, r.Body, maxRequestBytes)
			rawBody, err := io.ReadAll(r.Body)
			if err != nil {
				var maxErr *http.MaxBytesError
				if errors.As(err, &maxErr) {
					http.Error(w, "request body too large", http.StatusRequestEntityTooLarge)
				} else {
					http.Error(w, "failed to read request body", http.StatusBadRequest)
				}
				return
			}

			forwardBody := rawBody
			if upstreamPath != "/responses" {
				forwardBody = injectDefaults(rawBody)
			}
			upstreamURL := base + upstreamPath

			upstreamCtx, cancelUpstream := context.WithCancel(r.Context())
			defer cancelUpstream()

			var resp *http.Response
			for attempt := 0; attempt < 2; attempt++ {
				var reused atomic.Bool
				trace := &httptrace.ClientTrace{
					GotConn: func(info httptrace.GotConnInfo) {
						reused.Store(info.Reused)
					},
				}
				attemptCtx := httptrace.WithClientTrace(upstreamCtx, trace)
				attemptStart := time.Now()

				req, reqErr := http.NewRequestWithContext(attemptCtx, http.MethodPost, upstreamURL, bytes.NewReader(forwardBody))
				if reqErr != nil {
					err = reqErr
					break
				}
				req.Header.Set("Content-Type", "application/json")
				req.Header.Set("User-Agent", defaultUserAgent)

				resp, err = client.Do(req)
				if err == nil {
					break
				}
				if attempt == 0 && r.Context().Err() == nil && isTransientEOF(err) && (reused.Load() || time.Since(attemptStart) < 3*time.Second) {
					continue
				}
				break
			}

			if err != nil {
				recordError(err.Error())
				w.Header().Set("Content-Type", "application/json")
				w.WriteHeader(http.StatusBadGateway)
				errBody, _ := json.Marshal(map[string]string{"error": err.Error()})
				_, _ = w.Write(errBody)
				return
			}
			defer resp.Body.Close()

			if resp.StatusCode >= 400 {
				recordError(fmt.Sprintf("HTTP %d", resp.StatusCode))
			}

			contentType := resp.Header.Get("Content-Type")
			isSSE := strings.Contains(strings.ToLower(contentType), "text/event-stream")
			for _, headerName := range []string{"Content-Type", "Cache-Control", "Content-Encoding", "Retry-After"} {
				if val := resp.Header.Get(headerName); val != "" {
					w.Header().Set(headerName, val)
				}
			}
			if !isSSE && resp.ContentLength >= 0 {
				w.Header().Set("Content-Length", fmt.Sprintf("%d", resp.ContentLength))
			}
			w.WriteHeader(resp.StatusCode)

			idleTimer := time.AfterFunc(upstreamBodyIdleTimeout, cancelUpstream)
			defer idleTimer.Stop()

			flusher, hasFlusher := w.(http.Flusher)
			buf := make([]byte, 32*1024)
			for {
				n, readErr := resp.Body.Read(buf)
				if n > 0 {
					idleTimer.Reset(upstreamBodyIdleTimeout)
					if _, writeErr := w.Write(buf[:n]); writeErr != nil {
						return
					}
					if isSSE && hasFlusher {
						flusher.Flush()
					}
				}
				if readErr != nil {
					if !errors.Is(readErr, io.EOF) {
						recordError(readErr.Error())
						panic(http.ErrAbortHandler)
					}
					return
				}
			}

		default:
			w.WriteHeader(http.StatusMethodNotAllowed)
		}
	})
}

func StartServer(cfg ProxyConfig) (*ProxyServer, error) {
	host := strings.TrimSpace(cfg.Host)
	if host == "" {
		host = defaultHost
	}
	if cfg.Port < 1 || cfg.Port > 65535 {
		return nil, fmt.Errorf("invalid port: %d", cfg.Port)
	}
	addr := net.JoinHostPort(host, fmt.Sprintf("%d", cfg.Port))
	ln, err := net.Listen("tcp", addr)
	if err != nil {
		return nil, err
	}

	baseCtx, baseCancel := context.WithCancel(context.Background())
	client := newUpstreamHTTPClient()
	serveErr := make(chan error, 1)

	srv := &http.Server{
		Handler:           NewHandlerWithConfig(cfg, client),
		BaseContext:       func(net.Listener) context.Context { return baseCtx },
		ReadHeaderTimeout: 15 * time.Second,
		ReadTimeout:       30 * time.Second,
		IdleTimeout:       60 * time.Second,
	}
	ps := &ProxyServer{
		server:     srv,
		listener:   ln,
		baseCancel: baseCancel,
		client:     client,
		serveErr:   serveErr,
	}
	go func() {
		defer close(serveErr)
		if serveExitErr := srv.Serve(ln); serveExitErr != nil && !errors.Is(serveExitErr, http.ErrServerClosed) {
			serveErr <- serveExitErr
		}
	}()
	return ps, nil
}
