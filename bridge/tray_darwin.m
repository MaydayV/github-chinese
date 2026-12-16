#import <Cocoa/Cocoa.h>
#include <stdint.h>
#include <stdlib.h>

extern void goOnCopyURL(void);
extern void goOnQuit(void);

@interface GhcnTrayTarget : NSObject <NSApplicationDelegate>
- (void)onCopyURL:(id)sender;
- (void)onQuit:(id)sender;
@end

static NSStatusItem *gStatusItem = nil;
static NSMenuItem *gCopyItem = nil;
static GhcnTrayTarget *gTarget = nil;
static NSString *gDefaultCopyTitle = nil;
static NSString *gReopenMessage = nil;
static BOOL gAppRunning = NO;
static BOOL gTerminateRequested = NO;
static uint64_t gCopySeq = 0;

static void ghcnActivateApp(void) {
    if (@available(macOS 14.0, *)) {
        [NSApp activate];
    } else {
#pragma clang diagnostic push
#pragma clang diagnostic ignored "-Wdeprecated-declarations"
        [NSApp activateIgnoringOtherApps:YES];
#pragma clang diagnostic pop
    }
}

static void ghcnRunModalAlert(NSString *title, NSString *message, NSAlertStyle style) {
    [NSApplication sharedApplication];
    [NSApp setActivationPolicy:NSApplicationActivationPolicyAccessory];
    ghcnActivateApp();

    NSAlert *alert = [[NSAlert alloc] init];
    alert.alertStyle = style;
    alert.messageText = title ?: @"Index-Translate 本地代理";
    alert.informativeText = message ?: @"";
    [alert addButtonWithTitle:@"好"];
    [alert runModal];
}

@implementation GhcnTrayTarget
- (void)onCopyURL:(id)sender {
    (void)sender;
    goOnCopyURL();
}

- (void)onQuit:(id)sender {
    (void)sender;
    goOnQuit();
}

- (BOOL)applicationShouldHandleReopen:(NSApplication *)sender hasVisibleWindows:(BOOL)flag {
    (void)sender;
    (void)flag;
    if (gReopenMessage) {
        ghcnRunModalAlert(@"Index-Translate 本地代理已在运行", gReopenMessage, NSAlertStyleInformational);
    }
    return NO;
}
@end

void ghcnShowAlert(const char *title, const char *message) {
    NSString *titleStr = title ? [NSString stringWithUTF8String:title] : @"Index-Translate 本地代理";
    NSString *msgStr = message ? [NSString stringWithUTF8String:message] : @"";
    void (^showBlock)(void) = ^{
        @autoreleasepool {
            ghcnRunModalAlert(titleStr, msgStr, NSAlertStyleInformational);
        }
    };
    if ([NSThread isMainThread]) {
        showBlock();
    } else {
        dispatch_sync(dispatch_get_main_queue(), showBlock);
    }
}

void ghcnShowErrorAndTerminate(const char *title, const char *message) {
    NSString *titleStr = title ? [NSString stringWithUTF8String:title] : @"本地代理异常停止";
    NSString *msgStr = message ? [NSString stringWithUTF8String:message] : @"";
    dispatch_async(dispatch_get_main_queue(), ^{
        @autoreleasepool {
            gTerminateRequested = YES;
            if (gStatusItem) {
                [[NSStatusBar systemStatusBar] removeStatusItem:gStatusItem];
                gStatusItem = nil;
            }
            gCopyItem = nil;
            ghcnRunModalAlert(titleStr, msgStr, NSAlertStyleCritical);
            if (gAppRunning && NSApp != nil) {
                [NSApp terminate:nil];
            }
        }
    });
}

void ghcnCopyText(const char *text) {
    @autoreleasepool {
        NSString *str = text ? [NSString stringWithUTF8String:text] : @"";
        NSPasteboard *pb = [NSPasteboard generalPasteboard];
        [pb clearContents];
        [pb setString:str forType:NSPasteboardTypeString];

        dispatch_async(dispatch_get_main_queue(), ^{
            uint64_t seq = ++gCopySeq;
            if (gCopyItem) {
                [gCopyItem setTitle:@"已复制接口地址 ✓"];
                dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(1.5 * NSEC_PER_SEC)), dispatch_get_main_queue(), ^{
                    if (gCopyItem && gDefaultCopyTitle && gCopySeq == seq) {
                        [gCopyItem setTitle:gDefaultCopyTitle];
                    }
                });
            }
        });
    }
}

void ghcnHideTray(void) {
    dispatch_async(dispatch_get_main_queue(), ^{
        if (gStatusItem) {
            [[NSStatusBar systemStatusBar] removeStatusItem:gStatusItem];
            gStatusItem = nil;
        }
        gCopyItem = nil;
    });
}

void ghcnTerminateApp(void) {
    dispatch_async(dispatch_get_main_queue(), ^{
        gTerminateRequested = YES;
        if (gAppRunning && NSApp != nil) {
            [NSApp terminate:nil];
        }
    });
}

void ghcnRunTray(
    const void *iconBytes,
    int iconLen,
    const char *statusTitle,
    const char *copyTitle,
    const char *quitTitle,
    const char *tooltip,
    const char *reopenMessage
) {
    @autoreleasepool {
        [NSApplication sharedApplication];
        [NSApp setActivationPolicy:NSApplicationActivationPolicyAccessory];

        if (gTerminateRequested) {
            return;
        }

        gTarget = [[GhcnTrayTarget alloc] init];
        [NSApp setDelegate:gTarget];
        gDefaultCopyTitle = copyTitle ? [NSString stringWithUTF8String:copyTitle] : @"复制接口地址";
        gReopenMessage = reopenMessage ? [NSString stringWithUTF8String:reopenMessage] : nil;

        gStatusItem = [[NSStatusBar systemStatusBar] statusItemWithLength:NSSquareStatusItemLength];
        if (gStatusItem.button) {
            if (iconBytes && iconLen > 0) {
                NSData *data = [NSData dataWithBytes:iconBytes length:(NSUInteger)iconLen];
                NSImage *img = [[NSImage alloc] initWithData:data];
                if (img) {
                    [img setSize:NSMakeSize(18, 18)];
                    [img setTemplate:NO];
                    gStatusItem.button.image = img;
                }
            }
            if (!gStatusItem.button.image) {
                gStatusItem.button.title = @"译";
            }
            if (tooltip) {
                gStatusItem.button.toolTip = [NSString stringWithUTF8String:tooltip];
            }
        }

        NSMenu *menu = [[NSMenu alloc] initWithTitle:@"IndexTranslateBridge"];
        [menu setAutoenablesItems:NO];

        NSMenuItem *statusItem = [[NSMenuItem alloc]
            initWithTitle:(statusTitle ? [NSString stringWithUTF8String:statusTitle] : @"代理运行中")
                   action:nil
            keyEquivalent:@""];
        [statusItem setEnabled:NO];
        [menu addItem:statusItem];

        gCopyItem = [[NSMenuItem alloc]
            initWithTitle:gDefaultCopyTitle
                   action:@selector(onCopyURL:)
            keyEquivalent:@""];
        [gCopyItem setTarget:gTarget];
        [menu addItem:gCopyItem];

        [menu addItem:[NSMenuItem separatorItem]];

        NSMenuItem *quitItem = [[NSMenuItem alloc]
            initWithTitle:(quitTitle ? [NSString stringWithUTF8String:quitTitle] : @"退出")
                   action:@selector(onQuit:)
            keyEquivalent:@"q"];
        [quitItem setTarget:gTarget];
        [menu addItem:quitItem];

        gStatusItem.menu = menu;

        [NSApp finishLaunching];
        if (gTerminateRequested) {
            if (gStatusItem) {
                [[NSStatusBar systemStatusBar] removeStatusItem:gStatusItem];
                gStatusItem = nil;
            }
            gCopyItem = nil;
            return;
        }
        gAppRunning = YES;
        [NSApp run];
        gAppRunning = NO;
    }
}
