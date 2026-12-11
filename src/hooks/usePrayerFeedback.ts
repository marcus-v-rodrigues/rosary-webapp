import { useEffect, useRef } from 'react';
import { useRosaryStore } from '../store/useRosaryStore';
import { triggerBeadHaptic } from '../utils/haptics';
import { paperSound } from '../utils/paperSound';
import { useKeepAwake } from '../utils/useKeepAwake';

/**
 * Sincroniza feedback tátil (Haptics), som artesanal de papel e Keep-Awake
 * sempre que o usuário avança/volta contas ou conclui o Terço.
 */
export function usePrayerFeedback(): void {
  const currentBeadIndex = useRosaryStore((s) => s.currentBeadIndex);
  const isCompleted = useRosaryStore((s) => s.isCompleted);
  const soundEnabled = useRosaryStore((s) => s.soundEnabled);
  const steps = useRosaryStore((s) => s.steps);

  // Mantém a tela ativa enquanto o aplicativo de oração estiver aberto e em progresso
  useKeepAwake(!isCompleted);

  const isFirstRender = useRef(true);
  const prevSoundEnabled = useRef(soundEnabled);

  useEffect(() => {
    const step = steps[currentBeadIndex];
    if (!step) return;

    // Quando o usuário ativa o som, toca um feedback imediato
    if (!prevSoundEnabled.current && soundEnabled) {
      paperSound.playStep(step.stageType);
    }
    prevSoundEnabled.current = soundEnabled;

    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    if (isCompleted) {
      void triggerBeadHaptic('complete');
    } else {
      void triggerBeadHaptic(step.stageType);
    }

    if (soundEnabled) {
      paperSound.playStep(step.stageType);
    }
  }, [currentBeadIndex, isCompleted, soundEnabled, steps]);
}
