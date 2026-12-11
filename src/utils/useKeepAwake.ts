import { useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { KeepAwake } from '@capacitor-community/keep-awake';

/**
 * Hook React que impede o desligamento automático da tela durante a oração.
 *
 * @remarks
 * - Em plataformas nativas Capacitor, utiliza `KeepAwake.keepAwake()` e libera com `KeepAwake.allowSleep()`.
 * - Em navegadores compatíveis, requisita `navigator.wakeLock.request('screen')` e renova automaticamente
 *   o bloqueio no evento `visibilitychange` caso o usuário minimize e retorne à aba.
 *
 * @param enabled - Define se o bloqueio de tela deve permanecer ativo (padrão: `true`).
 *
 * @example
 * ```tsx
 * useKeepAwake(!isCompleted);
 * ```
 */
export function useKeepAwake(enabled: boolean = true): void {
  useEffect(() => {
    if (!enabled) return;

    let wakeLockSentinel: WakeLockSentinel | null = null;
    let cancelled = false;

    const acquireLock = async () => {
      try {
        if (Capacitor.isNativePlatform()) {
          const { isSupported } = await KeepAwake.isSupported();
          if (isSupported && !cancelled) {
            await KeepAwake.keepAwake();
          }
          return;
        }

        if (typeof navigator !== 'undefined' && 'wakeLock' in navigator) {
          wakeLockSentinel = await navigator.wakeLock.request('screen');
        }
      } catch {
        // Permissão negada ou aba em segundo plano — falha segura
      }
    };

    void acquireLock();

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && !cancelled) {
        void acquireLock();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);

      if (Capacitor.isNativePlatform()) {
        void KeepAwake.allowSleep().catch(() => {});
      } else if (wakeLockSentinel) {
        void wakeLockSentinel.release().catch(() => {});
      }
    };
  }, [enabled]);
}
