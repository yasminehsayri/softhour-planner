import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { StatusBar, Style } from '@capacitor/status-bar';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { ThemeMode } from '../types';
import { handleAuthDeepLinkUrl } from '../db/cloudSync';

export function isNativeIosApp(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'ios';
}

export function isNativeMobileApp(): boolean {
  return Capacitor.isNativePlatform();
}

export function triggerHapticTap(style: 'light' | 'medium' = 'light'): void {
  if (!Capacitor.isNativePlatform()) return;
  void Haptics.impact({
    style: style === 'medium' ? ImpactStyle.Medium : ImpactStyle.Light,
  }).catch(() => {});
}

export function triggerHapticSuccess(): void {
  if (!Capacitor.isNativePlatform()) return;
  void Haptics.notification({ type: NotificationType.Success }).catch(() => {});
}

export function syncNativeStatusBar(theme: ThemeMode): void {
  if (!Capacitor.isNativePlatform()) return;
  void StatusBar.setStyle({
    // In Capacitor StatusBar: Style.Dark = light text for dark backgrounds; Style.Light = dark text for light backgrounds
    style: theme === 'plum' ? Style.Dark : Style.Light,
  }).catch(() => {});
}

export async function sendNativeLocalNotification(title: string, body: string): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const perms = await LocalNotifications.checkPermissions();
    if (perms.display !== 'granted') {
      const req = await LocalNotifications.requestPermissions();
      if (req.display !== 'granted') return;
    }
    await LocalNotifications.schedule({
      notifications: [
        {
          id: Math.floor(Date.now() % 2147483000),
          title,
          body,
          schedule: { at: new Date(Date.now() + 250) },
          sound: undefined,
        },
      ],
    });
  } catch {
    // Notifications are best-effort
  }
}

let nativeListenersStarted = false;

export function initNativeIosBridge(theme: ThemeMode): void {
  if (!Capacitor.isNativePlatform() || nativeListenersStarted) return;
  nativeListenersStarted = true;

  syncNativeStatusBar(theme);

  // Handle softhour://auth-callback deep links from Magic Link emails on iPhone
  void CapApp.addListener('appUrlOpen', ({ url }) => {
    if (url && url.startsWith('softhour://')) {
      void handleAuthDeepLinkUrl(url);
    }
  });

  // Also check if the app was cold-launched from a Magic Link deep link
  void CapApp.getLaunchUrl().then((launch) => {
    if (launch?.url && launch.url.startsWith('softhour://')) {
      void handleAuthDeepLinkUrl(launch.url);
    }
  });

  // Request iOS local notification permission gracefully once on first launch
  void LocalNotifications.checkPermissions()
    .then((p) => {
      if (p.display === 'prompt') {
        return LocalNotifications.requestPermissions();
      }
      return p;
    })
    .catch(() => {});
}
