package main

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync/atomic"
	"testing"
	"time"
)

func newLocalRequest(method, path string, body io.Reader) *http.Request {
	req := httptest.NewRequest(method, "http://127.0.0.1:8080"+path, body)
	req.Host = "127.0.0.1:8080"
	return req
}

func TestProxyOptionsCORS(t *testing.T) {
	h := NewHandler("https://example.invalid/v1", nil)
	req := newLocalRequest(http.MethodOptions, "/v1/chat/completions", nil)
	req.Header.Set("Origin", "chrome-extension://test-ext-id")
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", rec.Code)
	}
	if got := rec.Header().Get("Access-Control-Allow-Origin"); got != "chrome-extension://test-ext-id" {
		t.Fatalf("expected echoed extension origin, got %q", got)
	}
	if got := rec.Header().Get("Access-Control-Allow-Methods"); !strings.Contains(got, "POST") {
		t.Fatalf("expected POST in Allow-Methods, got %q", got)
	}
	if got := rec.Header().Get("X-Bridge-Version"); got != bridgeVersion {
		t.Fatalf("expected X-Bridge-Version %q, got %q", bridgeVersion, got)
	}
	if got := rec.Header().Get("X-Bridge-Date"); got != bridgeBuildDate {
		t.Fatalf("expected X-Bridge-Date %q, got %q", bridgeBuildDate, got)
	}

	reqNoOrigin := newLocalRequest(http.MethodOptions, "/v1/chat/completions", nil)
	recNoOrigin := httptest.NewRecorder()
	h.ServeHTTP(recNoOrigin, reqNoOrigin)
	if recNoOrigin.Code != http.StatusOK {
		t.Fatalf("expected 200 without origin, got %d", recNoOrigin.Code)
	}
	if got := recNoOrigin.Header().Get("Access-Control-Allow-Origin"); got != "" {
		t.Fatalf("expected empty Allow-Origin when Origin absent, got %q", got)
	}
}

func TestProxyHostAndOriginValidation(t *testing.T) {
	var upstreamHits atomic.Int32
	client := &http.Client{
		Transport: roundTripFunc(func(r *http.Request) (*http.Response, error) {
			upstreamHits.Add(1)
			return &http.Response{
				StatusCode: http.StatusOK,
				Header:     http.Header{"Content-Type": []string{"application/json"}},
				Body:       io.NopCloser(strings.NewReader(`{"ok":true}`)),
			}, nil
		}),
	}
	h := NewHandlerWithConfig(ProxyConfig{Host: "127.0.0.1", Port: 8080, APIBase: "https://example.invalid/v1"}, client)

	for _, badHost := range []string{"evil.com", "evil.com:8080", "127.0.0.1.evil.com:8080", "192.168.1.5:8080"} {
		req := newLocalRequest(http.MethodGet, "/health", nil)
		req.Host = badHost
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, req)
		if rec.Code != http.StatusForbidden {
			t.Fatalf("host %q: expected 403, got %d", badHost, rec.Code)
		}
		if got := rec.Header().Get("Access-Control-Allow-Origin"); got != "" {
			t.Fatalf("host %q: unexpected CORS header %q", badHost, got)
		}
	}

	for _, badOrigin := range []string{"https://evil.com", "http://evil.com:8080", "https://127.0.0.1.evil.com", "null", "file://"} {
		for _, method := range []string{http.MethodOptions, http.MethodGet, http.MethodPost} {
			req := newLocalRequest(method, "/v1/chat/completions", strings.NewReader(`{}`))
			req.Header.Set("Origin", badOrigin)
			rec := httptest.NewRecorder()
			h.ServeHTTP(rec, req)
			if rec.Code != http.StatusForbidden {
				t.Fatalf("%s origin %q: expected 403, got %d", method, badOrigin, rec.Code)
			}
			if got := rec.Header().Get("Access-Control-Allow-Origin"); got != "" {
				t.Fatalf("%s origin %q: unexpected CORS header %q", method, badOrigin, got)
			}
		}
	}

	for _, okOrigin := range []string{
		"chrome-extension://abcdef",
		"moz-extension://1234-5678",
		"http://127.0.0.1:3000",
		"http://localhost:5173",
		"http://[::1]:8080",
	} {
		req := newLocalRequest(http.MethodGet, "/health", nil)
		req.Header.Set("Origin", okOrigin)
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, req)
		if rec.Code != http.StatusOK {
			t.Fatalf("origin %q: expected 200, got %d", okOrigin, rec.Code)
		}
		if got := rec.Header().Get("Access-Control-Allow-Origin"); got != okOrigin {
			t.Fatalf("origin %q: expected echoed origin, got %q", okOrigin, got)
		}
	}

	if upstreamHits.Load() != 0 {
		t.Fatalf("blocked requests must never reach upstream, got %d hits", upstreamHits.Load())
	}
}

func TestProxyGetAndHeadEndpoints(t *testing.T) {
	h := NewHandler("https://example.invalid/v1", nil)

	recModels := httptest.NewRecorder()
	h.ServeHTTP(recModels, newLocalRequest(http.MethodGet, "/v1/models", nil))
	if recModels.Code != http.StatusOK {
		t.Fatalf("expected 200 on /v1/models, got %d", recModels.Code)
	}
	var modelsResp struct {
		Object string `json:"object"`
		Data   []struct {
			ID string `json:"id"`
		} `json:"data"`
	}
	if err := json.Unmarshal(recModels.Body.Bytes(), &modelsResp); err != nil {
		t.Fatalf("invalid models json: %v", err)
	}
	if modelsResp.Object != "list" || len(modelsResp.Data) != 3 {
		t.Fatalf("unexpected models response: %+v", modelsResp)
	}

	recHeadModels := httptest.NewRecorder()
	h.ServeHTTP(recHeadModels, newLocalRequest(http.MethodHead, "/v1/models", nil))
	if recHeadModels.Code != http.StatusOK || recHeadModels.Body.Len() != 0 || recHeadModels.Header().Get("Content-Length") == "" {
		t.Fatalf("unexpected HEAD /v1/models response: code=%d bodyLen=%d cl=%q", recHeadModels.Code, recHeadModels.Body.Len(), recHeadModels.Header().Get("Content-Length"))
	}

	recHealth := httptest.NewRecorder()
	h.ServeHTTP(recHealth, newLocalRequest(http.MethodGet, "/health", nil))
	if recHealth.Code != http.StatusOK {
		t.Fatalf("expected 200 on /health, got %d", recHealth.Code)
	}
	var healthResp struct {
		Status    string `json:"status"`
		Version   string `json:"version"`
		BuildDate string `json:"build_date"`
	}
	if err := json.Unmarshal(recHealth.Body.Bytes(), &healthResp); err != nil {
		t.Fatalf("invalid health json: %v", err)
	}
	if healthResp.Status != "ok" || healthResp.Version != bridgeVersion || healthResp.BuildDate != bridgeBuildDate {
		t.Fatalf("unexpected health response: %+v", healthResp)
	}

	recRoot := httptest.NewRecorder()
	h.ServeHTTP(recRoot, newLocalRequest(http.MethodGet, "/", nil))
	if recRoot.Code != http.StatusOK || !strings.Contains(recRoot.Body.String(), "Index-Translate Proxy Ready") {
		t.Fatalf("unexpected root response: %d %q", recRoot.Code, recRoot.Body.String())
	}

	recFavicon := httptest.NewRecorder()
	h.ServeHTTP(recFavicon, newLocalRequest(http.MethodGet, "/favicon.ico", nil))
	if recFavicon.Code != http.StatusNotFound {
		t.Fatalf("expected 404 on /favicon.ico, got %d", recFavicon.Code)
	}
}

func TestProxyPostInjectionAndHeaderStripping(t *testing.T) {
	var capturedPath string
	var capturedOrigin string
	var capturedCookie string
	var capturedAuth string
	var capturedUA string
	var capturedRaw []byte
	var capturedBody map[string]any

	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		capturedPath = r.URL.Path
		capturedOrigin = r.Header.Get("Origin")
		capturedCookie = r.Header.Get("Cookie")
		capturedAuth = r.Header.Get("Authorization")
		capturedUA = r.Header.Get("User-Agent")
		capturedRaw, _ = io.ReadAll(r.Body)
		_ = json.Unmarshal(capturedRaw, &capturedBody)
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte(`{"choices":[{"message":{"content":"OK"}}]}`))
	}))
	defer upstream.Close()

	h := NewHandler(upstream.URL+"/v1", upstream.Client())
	reqBody := `{"model":"Index-Translate-35B-A3B","messages":[{"role":"user","content":"hi"}]}`
	req := newLocalRequest(http.MethodPost, "/v1/chat/completions", strings.NewReader(reqBody))
	req.Header.Set("Origin", "chrome-extension://test")
	req.Header.Set("Cookie", "secret=1")
	req.Header.Set("Authorization", "Bearer leak")
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d (%s)", rec.Code, rec.Body.String())
	}
	if rec.Header().Get("Connection") == "close" {
		t.Fatalf("expected keep-alive on local response, got Connection: close")
	}
	if rec.Header().Get("Content-Length") == "" {
		t.Fatalf("expected Content-Length preserved on non-SSE response")
	}
	if capturedPath != "/v1/chat/completions" {
		t.Fatalf("unexpected upstream path: %q", capturedPath)
	}
	if capturedOrigin != "" || capturedCookie != "" || capturedAuth != "" {
		t.Fatalf("sensitive/browser headers leaked: origin=%q cookie=%q auth=%q", capturedOrigin, capturedCookie, capturedAuth)
	}
	if capturedUA != defaultUserAgent {
		t.Fatalf("expected User-Agent %q, got %q", defaultUserAgent, capturedUA)
	}
	kwargs, _ := capturedBody["chat_template_kwargs"].(map[string]any)
	if kwargs["enable_thinking"] != false {
		t.Fatalf("expected enable_thinking=false, got %#v", kwargs)
	}
	if temp, ok := capturedBody["temperature"].(float64); !ok || temp != 0.0 {
		t.Fatalf("expected temperature=0.0, got %#v", capturedBody["temperature"])
	}

	// Fast-path: caller already provided temperature & enable_thinking, rawBody forwarded unchanged
	exactBody := `{"model":"Index-Translate-9B","temperature":0.3,"chat_template_kwargs":{"enable_thinking":true,"extra":"keep"},"id":9007199254740993}`
	rec2 := httptest.NewRecorder()
	h.ServeHTTP(rec2, newLocalRequest(http.MethodPost, "/chat/completions", strings.NewReader(exactBody)))
	if rec2.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", rec2.Code)
	}
	if string(capturedRaw) != exactBody {
		t.Fatalf("expected zero-copy forward of exact body, got %s", string(capturedRaw))
	}

	// Strict path matching: arbitrary prefix rejected
	recBadPrefix := httptest.NewRecorder()
	h.ServeHTTP(recBadPrefix, newLocalRequest(http.MethodPost, "/foo/bar/chat/completions", strings.NewReader(`{}`)))
	if recBadPrefix.Code != http.StatusNotFound {
		t.Fatalf("expected 404 on invalid prefix path, got %d", recBadPrefix.Code)
	}
}

func TestProxyUnknownPath404AndBodyLimit(t *testing.T) {
	h := NewHandler("https://example.invalid/v1", nil)
	rec404 := httptest.NewRecorder()
	req404 := newLocalRequest(http.MethodPost, "/v1/unknown", strings.NewReader("{}"))
	req404.Header.Set("Origin", "chrome-extension://test-ext")
	h.ServeHTTP(rec404, req404)
	if rec404.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d", rec404.Code)
	}
	if got := rec404.Header().Get("Access-Control-Allow-Origin"); got != "chrome-extension://test-ext" {
		t.Fatalf("expected CORS Allow-Origin on 404, got %q", got)
	}

	rec405 := httptest.NewRecorder()
	req405 := newLocalRequest(http.MethodPut, "/v1/chat/completions", strings.NewReader("{}"))
	req405.Header.Set("Origin", "chrome-extension://test-ext")
	h.ServeHTTP(rec405, req405)
	if rec405.Code != http.StatusMethodNotAllowed {
		t.Fatalf("expected 405, got %d", rec405.Code)
	}
	if got := rec405.Header().Get("Access-Control-Allow-Origin"); got != "chrome-extension://test-ext" {
		t.Fatalf("expected CORS Allow-Origin on 405, got %q", got)
	}

	oversized := bytes.Repeat([]byte("a"), maxRequestBytes+10)
	rec413 := httptest.NewRecorder()
	h.ServeHTTP(rec413, newLocalRequest(http.MethodPost, "/v1/chat/completions", bytes.NewReader(oversized)))
	if rec413.Code != http.StatusRequestEntityTooLarge {
		t.Fatalf("expected 413, got %d", rec413.Code)
	}
}

type roundTripFunc func(*http.Request) (*http.Response, error)

func (f roundTripFunc) RoundTrip(r *http.Request) (*http.Response, error) { return f(r) }

func TestProxyEOFRetryAnd502Fallback(t *testing.T) {
	var attempts int32
	client := &http.Client{
		Transport: roundTripFunc(func(r *http.Request) (*http.Response, error) {
			if atomic.AddInt32(&attempts, 1) == 1 {
				return nil, io.ErrUnexpectedEOF
			}
			return &http.Response{
				StatusCode: http.StatusOK,
				Header:     http.Header{"Content-Type": []string{"application/json"}},
				Body:       io.NopCloser(strings.NewReader(`{"ok":true}`)),
			}, nil
		}),
	}
	h := NewHandler("https://example.invalid/v1", client)
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, newLocalRequest(http.MethodPost, "/v1/chat/completions", strings.NewReader(`{"model":"m"}`)))
	if rec.Code != http.StatusOK || atomic.LoadInt32(&attempts) != 2 {
		t.Fatalf("expected EOF retry recovery (2 attempts, 200), got attempts=%d code=%d", attempts, rec.Code)
	}

	// Canceled context must NOT retry
	var cancelAttempts int32
	cancelClient := &http.Client{
		Transport: roundTripFunc(func(r *http.Request) (*http.Response, error) {
			atomic.AddInt32(&cancelAttempts, 1)
			return nil, io.ErrUnexpectedEOF
		}),
	}
	hCancel := NewHandler("https://example.invalid/v1", cancelClient)
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	reqCanceled := newLocalRequest(http.MethodPost, "/v1/chat/completions", strings.NewReader(`{"model":"m"}`)).WithContext(ctx)
	recCanceled := httptest.NewRecorder()
	hCancel.ServeHTTP(recCanceled, reqCanceled)
	if atomic.LoadInt32(&cancelAttempts) != 1 || recCanceled.Code != http.StatusBadGateway {
		t.Fatalf("expected no retry on canceled ctx, got attempts=%d code=%d", cancelAttempts, recCanceled.Code)
	}

	failClient := &http.Client{
		Transport: roundTripFunc(func(r *http.Request) (*http.Response, error) {
			return nil, errors.New("dial tcp timeout")
		}),
	}
	hFail := NewHandler("https://example.invalid/v1", failClient)
	recFail := httptest.NewRecorder()
	hFail.ServeHTTP(recFail, newLocalRequest(http.MethodPost, "/v1/chat/completions", strings.NewReader(`{"model":"m"}`)))
	if recFail.Code != http.StatusBadGateway {
		t.Fatalf("expected 502 on upstream failure, got %d", recFail.Code)
	}
	if !strings.Contains(recFail.Body.String(), "dial tcp timeout") {
		t.Fatalf("expected upstream error JSON, got %q", recFail.Body.String())
	}
}

func TestStartServerRejectsInvalidPorts(t *testing.T) {
	for _, port := range []int{0, -1, 70000} {
		srv, err := StartServer(ProxyConfig{Host: "127.0.0.1", Port: port})
		if err == nil {
			_ = srv.Shutdown(t.Context())
			t.Fatalf("expected error for invalid port %d, got nil", port)
		}
	}
}

func TestServerShutdownCancelsInFlight(t *testing.T) {
	upstreamStarted := make(chan struct{})
	upstreamCanceled := make(chan struct{})
	testDone := make(chan struct{})
	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		_, _ = io.Copy(io.Discard, r.Body)
		close(upstreamStarted)
		select {
		case <-r.Context().Done():
			close(upstreamCanceled)
		case <-testDone:
		}
	}))
	defer upstream.Close()
	defer close(testDone)

	srv, err := StartServer(ProxyConfig{Host: "127.0.0.1", Port: 0 + 18089, APIBase: upstream.URL + "/v1"})
	if err != nil {
		// Fall back if 18089 happened to be taken
		srv, err = StartServer(ProxyConfig{Host: "127.0.0.1", Port: 18091, APIBase: upstream.URL + "/v1"})
		if err != nil {
			t.Fatalf("failed to start server: %v", err)
		}
	}

	respDone := make(chan error, 1)
	go func() {
		_, reqErr := http.Post("http://"+srv.ListenAddr()+"/v1/chat/completions", "application/json", strings.NewReader(`{"model":"m"}`))
		respDone <- reqErr
	}()

	select {
	case <-upstreamStarted:
	case <-time.After(3 * time.Second):
		t.Fatal("upstream request did not start")
	}

	start := time.Now()
	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
	defer cancel()
	_ = srv.Shutdown(ctx)

	if elapsed := time.Since(start); elapsed > time.Second {
		t.Fatalf("expected fast shutdown when canceling BaseContext, took %v", elapsed)
	}
	select {
	case <-upstreamCanceled:
	case <-time.After(time.Second):
		t.Fatal("expected upstream request context to cancel on Shutdown")
	}
	<-respDone
}

type partialErrorReader struct {
	sent bool
}

func (r *partialErrorReader) Read(p []byte) (int, error) {
	if !r.sent {
		r.sent = true
		n := copy(p, `{"partial":`)
		return n, nil
	}
	return 0, errors.New("upstream stream aborted")
}

func (r *partialErrorReader) Close() error { return nil }

func TestProxyMidStreamReadErrorPanicsAbortHandler(t *testing.T) {
	client := &http.Client{
		Transport: roundTripFunc(func(r *http.Request) (*http.Response, error) {
			return &http.Response{
				StatusCode: http.StatusOK,
				Header:     http.Header{"Content-Type": []string{"application/json"}},
				Body:       &partialErrorReader{},
			}, nil
		}),
	}

	h := NewHandler("https://example.invalid/v1", client)
	rec := httptest.NewRecorder()

	defer func() {
		recovered := recover()
		if recovered == nil {
			t.Fatalf("expected panic(http.ErrAbortHandler), got nil")
		}
		err, ok := recovered.(error)
		if !ok || !errors.Is(err, http.ErrAbortHandler) {
			t.Fatalf("expected panic(http.ErrAbortHandler), got %#v", recovered)
		}
	}()

	h.ServeHTTP(rec, newLocalRequest(http.MethodPost, "/v1/chat/completions", strings.NewReader(`{"model":"m"}`)))
}
