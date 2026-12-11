import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import type { PieceKind } from '../data/rosaryData';

/**
 * Dispara feedback tátil híbrido adaptado à plataforma em execução:
 * - **Mobile Nativo (Android/iOS via Capacitor)**: Utiliza `@capacitor/haptics` com intensidades graduadas.
 * - **Web / Mobile Web**: Utiliza `navigator.vibrate` com padrões temporais equivalentes.
 *
 * @remarks
 * Nunca propaga exceções caso o navegador bloqueie vibração antes da primeira interação do usuário
 * ou não ofereça suporte à API (como no iOS Safari fora do Capacitor).
 *
 * @param kind - Categoria da peça acionada (`'small'`, `'large'`, `'centerpiece'`, `'cross'`) ou `'complete'` ao finalizar o Terço.
 * @returns `Promise<void>` resolvida após o envio do pulso tátil.
 *
 * @example
 * ```ts
 * await triggerBeadHaptic('large');    // Impacto médio no Pai-Nosso
 * await triggerBeadHaptic('complete'); // Notificação tátil de conclusão
 * ```
 */
export async function triggerBeadHaptic(kind: PieceKind | 'complete'): Promise<void> {
  try {
    if (Capacitor.isNativePlatform()) {
      if (kind === 'complete') {
        await Haptics.notification({ type: NotificationType.Success });
        return;
      }

      const styleMap: Record<PieceKind, ImpactStyle> = {
        small: ImpactStyle.Light,
        large: ImpactStyle.Medium,
        centerpiece: ImpactStyle.Medium,
        cross: ImpactStyle.Heavy
      };

      await Haptics.impact({ style: styleMap[kind] });
      return;
    }

    // Fallback seguro para navegadores Web / Mobile Web que suportam Vibration API
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      const patternMap: Record<PieceKind | 'complete', number | number[]> = {
        small: 12,
        large: 24,
        centerpiece: [18, 30, 18],
        cross: 32,
        complete: [20, 40, 35]
      };
      navigator.vibrate(patternMap[kind]);
    }
  } catch {
    // Silencioso caso o dispositivo/navegador bloqueie vibração sem gesto prévio
  }
}
