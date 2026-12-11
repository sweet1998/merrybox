import { unlockMobileAudio } from './musicBox';

type MotionPermissionResult = 'granted' | 'denied' | 'unsupported';

let cachedMotionPermission: MotionPermissionResult | null = null;
let inFlightPermission: Promise<MotionPermissionResult> | null = null;

/**
 * Safely requests iOS 13+ DeviceMotionEvent permission inside a user gesture.
 * Caches the decision so subsequent taps never re-prompt or block interaction.
 */
export async function requestShakePermission(): Promise<MotionPermissionResult> {
  if (typeof window === 'undefined' || !('DeviceMotionEvent' in window)) {
    return 'unsupported';
  }
  if (cachedMotionPermission !== null) {
    return cachedMotionPermission;
  }

  const DeviceMotionCtor = window.DeviceMotionEvent as unknown as {
    requestPermission?: () => Promise<'granted' | 'denied'>;
  };
  if (typeof DeviceMotionCtor?.requestPermission !== 'function') {
    cachedMotionPermission = 'granted';
    return 'granted';
  }

  if (inFlightPermission) {
    return inFlightPermission;
  }

  inFlightPermission = DeviceMotionCtor.requestPermission()
    .then((result): MotionPermissionResult => {
      cachedMotionPermission = result === 'granted' ? 'granted' : 'denied';
      return cachedMotionPermission;
    })
    .catch((): MotionPermissionResult => {
      cachedMotionPermission = 'denied';
      return 'denied';
    })
    .finally(() => {
      inFlightPermission = null;
    });

  return inFlightPermission;
}

/**
 * Unlocks Web Audio (including WeChat WKWebView) and primes shake motion permission on gesture.
 */
export function primeMobileInteractiveMedia(): void {
  unlockMobileAudio();
  void requestShakePermission();
}
