//go:build darwin

package main

/*
#cgo darwin CFLAGS: -fobjc-arc
#cgo darwin LDFLAGS: -framework Cocoa
#include <stdlib.h>

extern void ghcnShowAlert(const char *title, const char *message);
extern void ghcnShowErrorAndTerminate(const char *title, const char *message);
extern void ghcnCopyText(const char *text);
extern void ghcnHideTray(void);
extern void ghcnTerminateApp(void);
extern void ghcnRunTray(
    const void *iconBytes,
    int iconLen,
    const char *statusTitle,
    const char *copyTitle,
    const char *quitTitle,
    const char *tooltip,
    const char *reopenMessage
);
*/
import "C"

import (
	"context"
	"fmt"
	"os"
	"os/signal"
	"path/filepath"
	"runtime"
	"strconv"
	"sync"
	"syscall"
	"time"
	"unsafe"
)

func init() {
	runtime.LockOSThread()
}

var (
	darwinMu       sync.Mutex
	darwinServer   *ProxyServer
	darwinAPIURL   string
	darwinQuitOnce sync.Once
)

//export goOnCopyURL
func goOnCopyURL() {
	darwinMu.Lock()
	url := darwinAPIURL
	darwinMu.Unlock()
	if url == "" {
		return
	}
	cURL := C.CString(url)
	defer C.free(unsafe.Pointer(cURL))
	C.ghcnCopyText(cURL)
}

//export goOnQuit
func goOnQuit() {
	darwinQuitOnce.Do(func() {
		C.ghcnHideTray()

		darwinMu.Lock()
		srv := darwinServer
		darwinServer = nil
		darwinMu.Unlock()

		go func() {
			if srv != nil {
				ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
				_ = srv.Shutdown(ctx)
				cancel()
			}
			C.ghcnTerminateApp()
		}()
	})
}

func showDarwinAlert(title, message string) {
	cTitle := C.CString(title)
	cMsg := C.CString(message)
	defer C.free(unsafe.Pointer(cTitle))
	defer C.free(unsafe.Pointer(cMsg))
	C.ghcnShowAlert(cTitle, cMsg)
}

func acquireSingleInstanceLock(port int) (*os.File, bool) {
	lockDir := os.TempDir()
	if cacheDir, err := os.UserCacheDir(); err == nil && cacheDir != "" {
		candidate := filepath.Join(cacheDir, "IndexTranslateBridge")
		if mkErr := os.MkdirAll(candidate, 0o700); mkErr == nil {
			lockDir = candidate
		}
	}

	lockPath := filepath.Join(lockDir, fmt.Sprintf("bridge-%d.lock", port))
	f, err := os.OpenFile(lockPath, os.O_CREATE|os.O_RDWR, 0o600)
	if err != nil {
		fmt.Fprintf(os.Stderr, "打开实例锁文件失败 (%s): %v\n", lockPath, err)
		return nil, true
	}
	if err := syscall.Flock(int(f.Fd()), syscall.LOCK_EX|syscall.LOCK_NB); err != nil {
		_ = f.Close()
		return nil, false
	}
	_ = f.Truncate(0)
	_, _ = f.Seek(0, 0)
	_, _ = f.WriteString(strconv.Itoa(os.Getpid()) + "\n")
	return f, true
}

func runTrayApp(cfg ProxyConfig, apiURL string) {
	lockFile, acquired := acquireSingleInstanceLock(cfg.Port)
	if !acquired {
		showDarwinAlert(
			fmt.Sprintf("Index-Translate 本地代理 v%s 已在运行", bridgeVersion),
			fmt.Sprintf("本地代理已在后台运行中：\n%s\n\n点击顶部菜单栏图标可复制地址或退出。", apiURL),
		)
		return
	}
	defer func() {
		if lockFile != nil {
			_ = syscall.Flock(int(lockFile.Fd()), syscall.LOCK_UN)
			_ = lockFile.Close()
		}
	}()

	srv, err := StartServer(cfg)
	if err != nil {
		showDarwinAlert(
			"启动本地代理失败",
			fmt.Sprintf("本地端口 %d 已被占用（可能已运行旧版代理、call_api.py --serve 或其他程序）：\n%v", cfg.Port, err),
		)
		os.Exit(1)
	}

	darwinMu.Lock()
	darwinServer = srv
	darwinAPIURL = apiURL
	darwinMu.Unlock()

	sigCh := make(chan os.Signal, 2)
	signal.Notify(sigCh, os.Interrupt, syscall.SIGTERM)
	defer signal.Stop(sigCh)
	go func() {
		<-sigCh
		goOnQuit()
	}()

	go func() {
		serveErr, ok := <-srv.Done()
		if !ok || serveErr == nil {
			return
		}
		darwinQuitOnce.Do(func() {
			darwinMu.Lock()
			darwinServer = nil
			darwinMu.Unlock()

			cTitle := C.CString("本地代理异常停止")
			cMsg := C.CString(fmt.Sprintf("监听服务意外退出：%v", serveErr))
			defer C.free(unsafe.Pointer(cTitle))
			defer C.free(unsafe.Pointer(cMsg))
			C.ghcnShowErrorAndTerminate(cTitle, cMsg)
		})
	}()

	var iconPtr unsafe.Pointer
	if len(embeddedMacOSPNG) > 0 {
		iconPtr = unsafe.Pointer(&embeddedMacOSPNG[0])
	}
	cStatus := C.CString(fmt.Sprintf("Index-Translate v%s 运行中 (%s:%d)", bridgeVersion, displayHost(cfg.Host), cfg.Port))
	cCopy := C.CString(fmt.Sprintf("复制接口地址 (%s)", apiURL))
	cQuit := C.CString("退出")
	cTip := C.CString(fmt.Sprintf("Bilibili Index-Translate 本地代理 v%s (%s)", bridgeVersion, apiURL))
	cReopen := C.CString(fmt.Sprintf("Index-Translate 本地代理 v%s (%s) 正在后台运行。\n\n接口地址：%s\n点击顶部菜单栏图标可复制地址或退出。", bridgeVersion, bridgeBuildDate, apiURL))
	defer C.free(unsafe.Pointer(cStatus))
	defer C.free(unsafe.Pointer(cCopy))
	defer C.free(unsafe.Pointer(cQuit))
	defer C.free(unsafe.Pointer(cTip))
	defer C.free(unsafe.Pointer(cReopen))

	C.ghcnRunTray(iconPtr, C.int(len(embeddedMacOSPNG)), cStatus, cCopy, cQuit, cTip, cReopen)
}
