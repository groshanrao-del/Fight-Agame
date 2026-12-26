import { useEffect, useState } from 'react';
import type { QualityLevel } from '../types';

export type DeviceType = 'phone' | 'tablet' | 'desktop';
export type DeviceOS = 'android' | 'ios' | 'windows' | 'macos' | 'linux' | 'other';
export type BrowserName = 'chrome' | 'safari' | 'firefox' | 'edge' | 'other';

export interface DeviceProfile {
  deviceType: DeviceType;
  os: DeviceOS;
  browser: BrowserName;
  hasTouch: boolean;
  isPortrait: boolean;
  screenWidth: number;
  screenHeight: number;
  pixelRatio: number;
  hardwareConcurrency: number;
  deviceMemoryGb: number | null;
  isStandalonePwa: boolean;
  supportsFullscreen: boolean;
  recommendedQuality: QualityLevel;
}

export function detectDeviceProfile(): DeviceProfile {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      deviceType: 'desktop',
      os: 'other',
      browser: 'other',
      hasTouch: false,
      isPortrait: false,
      screenWidth: 1280,
      screenHeight: 720,
      pixelRatio: 1,
      hardwareConcurrency: 4,
      deviceMemoryGb: null,
      isStandalonePwa: false,
      supportsFullscreen: false,
      recommendedQuality: 'high',
    };
  }

  const ua = navigator.userAgent || '';
  const hasTouch =
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    window.matchMedia?.('(pointer: coarse)').matches;

  const w = window.innerWidth;
  const h = window.innerHeight;
  const minDim = Math.min(w, h);
  const maxDim = Math.max(w, h);

  // OS detection (handles iPadOS desktop-mode UA via maxTouchPoints)
  let os: DeviceOS = 'other';
  if (/android/i.test(ua)) os = 'android';
  else if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) os = 'ios';
  else if (/Windows/i.test(ua)) os = 'windows';
  else if (/Macintosh|Mac OS X/i.test(ua)) os = 'macos';
  else if (/Linux/i.test(ua)) os = 'linux';

  // Browser detection
  let browser: BrowserName = 'other';
  if (/Edg\//i.test(ua)) browser = 'edge';
  else if (/Firefox\//i.test(ua)) browser = 'firefox';
  else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browser = 'chrome';
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = 'safari';

  // Device class combining capability + viewport dimensions (not width alone!)
  let deviceType: DeviceType = 'desktop';
  if (/iPhone|iPod/i.test(ua) || (/Android/i.test(ua) && /Mobile/i.test(ua))) {
    deviceType = 'phone';
  } else if (/iPad/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) {
    deviceType = 'tablet';
  } else if (hasTouch && maxDim <= 960) {
    deviceType = 'phone';
  } else if (hasTouch && maxDim <= 1380) {
    deviceType = 'tablet';
  } else if (maxDim <= 940 && minDim <= 520) {
    deviceType = 'phone';
  } else if (minDim >= 600 && maxDim >= 768 && maxDim <= 1180) {
    deviceType = 'tablet';
  } else if (!hasTouch && minDim >= 600) {
    deviceType = 'desktop';
  }

  const cores = navigator.hardwareConcurrency || 4;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? null;
  const pixelRatio = window.devicePixelRatio || 1;
  const isStandalonePwa =
    Boolean(window.matchMedia?.('(display-mode: standalone)').matches) ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
  const supportsFullscreen = Boolean(document.documentElement?.requestFullscreen);

  const recommendedQuality = recommendQualityLevel({
    deviceType,
    cores,
    mem,
    pixelRatio,
  });

  return {
    deviceType,
    os,
    browser,
    hasTouch,
    isPortrait: h > w,
    screenWidth: w,
    screenHeight: h,
    pixelRatio,
    hardwareConcurrency: cores,
    deviceMemoryGb: mem,
    isStandalonePwa,
    supportsFullscreen,
    recommendedQuality,
  };
}

export function recommendQualityLevel(params: {
  deviceType: DeviceType;
  cores: number;
  mem: number | null;
  pixelRatio: number;
}): QualityLevel {
  const { deviceType, cores, mem } = params;
  if (deviceType === 'phone') {
    if ((mem !== null && mem <= 3) || cores <= 4) return 'low';
    return 'medium';
  }
  if (deviceType === 'tablet') {
    if ((mem !== null && mem <= 3) || cores <= 4) return 'low';
    return cores >= 8 && (mem === null || mem >= 6) ? 'high' : 'medium';
  }
  // Desktop / Laptop
  if (cores >= 8 && (mem === null || mem >= 8)) return 'ultra';
  if (cores >= 4 && (mem === null || mem >= 4)) return 'high';
  return 'medium';
}

export function useDeviceProfile(): DeviceProfile {
  const [profile, setProfile] = useState<DeviceProfile>(() => detectDeviceProfile());

  useEffect(() => {
    const update = () => setProfile(detectDeviceProfile());
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  return profile;
}
