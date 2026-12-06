import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { nowMs, subscribeClock } from './clock';

/**
 * L'heure actuelle, rafraîchie toutes les 30 secondes et à chaque retour dans l'appli.
 * C'est ce qui fait avancer « dans 12 min » et passer au cours suivant tout seul.
 */
export function useNow(intervalMs = 30_000): number {
  const [now, setNow] = useState(() => nowMs());

  useEffect(() => {
    const tick = () => setNow(nowMs());
    const timer = setInterval(tick, intervalMs);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') tick();
    });
    const unsubscribeClock = subscribeClock(tick);
    return () => {
      clearInterval(timer);
      subscription.remove();
      unsubscribeClock();
    };
  }, [intervalMs]);

  return now;
}
