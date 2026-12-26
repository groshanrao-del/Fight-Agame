import { useEffect, useState } from 'react';
import { useDeviceProfile } from '../game/platform/deviceDetection';
import { useGameStore } from '../store/useGameStore';

/**
 * Cross-platform browser safeguards:
 * - Polite dismissible Landscape recommendation banner when playing on a phone in portrait mode.
 * - Offline / connection-recovery banner reacting immediately to `navigator.onLine`.
 * - Prevents accidental tab/back navigation during active matches (`beforeunload`).
 */
export function OrientationAndNetworkBanner() {
  const device = useDeviceProfile();
  const screen = useGameStore((s) => s.screen);
  const [dismissed, setDismissed] = useState(false);
  const [online, setOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  );

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const inMatch =
    screen === 'play' || screen === 'multiplayer-play' || screen === 'campaign-play';

  // Guard against accidental page close/navigation while inside an active match
  useEffect(() => {
    if (!inMatch) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [inMatch]);

  const showRotateHint =
    inMatch && device.deviceType === 'phone' && device.isPortrait && !dismissed;

  return (
    <>
      {!online && (
        <div className="offline-banner" role="alert">
          <strong>OFFLINE</strong> — Network connection lost. Reconnecting automatically when online...
        </div>
      )}

      {showRotateHint && (
        <div className="rotate-banner" role="status">
          <span>📱 Rotate device to <strong>Landscape</strong> for best gameplay controls</span>
          <button type="button" onClick={() => setDismissed(true)}>
            Dismiss
          </button>
        </div>
      )}
    </>
  );
}
