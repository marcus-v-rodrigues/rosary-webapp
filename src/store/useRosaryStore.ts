import { create } from 'zustand';
import {
  buildPrayerSteps,
  getDefaultMysteryKey,
  MYSTERIES,
  type MysteryKey,
  type PrayerStep
} from '../data/rosaryData';

const STORAGE_KEY = 'terco-de-papel-state-v2';

/**
 * Modo de enquadramento da câmera 3D:
 * - `'focus'`: Acompanha de perto a conta/peça ativa da etapa atual.
 * - `'overview'`: Enquadra o terço inteiro e o diorama de papel recortado.
 */
export type CameraMode = 'focus' | 'overview';

/**
 * Informações da peça 3D atualmente sob o cursor do mouse (usada pela tooltip 2D no desktop).
 */
export interface HoveredPieceInfo {
  /** ID da peça física em {@link ROSARY_LAYOUT}. */
  id: string;
  /** Texto descritivo exibido na etiqueta de papel. */
  label: string;
  /** Coordenada horizontal do ponteiro na viewport (`px`). */
  clientX: number;
  /** Coordenada vertical do ponteiro na viewport (`px`). */
  clientY: number;
}

interface PersistedRosaryState {
  currentMystery: MysteryKey;
  currentBeadIndex: number;
  isCompleted: boolean;
  cameraMode: CameraMode;
  stopMotion: boolean;
}

function loadPersistedState(): Partial<PersistedRosaryState> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<PersistedRosaryState>;
    return parsed ?? {};
  } catch {
    return {};
  }
}

function savePersistedState(state: PersistedRosaryState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignora falhas de quota ou navegação privada
  }
}

/**
 * Contrato completo da store global Zustand que sincroniza a UI 2D, a cena WebGL/R3F
 * e os efeitos híbridos (vibração, som e tela ativa).
 */
export interface RosaryStoreState {
  /** Índice da etapa litúrgica atual (`0` = Cruz até `61` = Salve Rainha). */
  currentBeadIndex: number;
  /** Conjunto de Mistérios selecionado para contemplação. */
  currentMystery: MysteryKey;
  /** Indica se o usuário concluiu a última etapa do Terço. */
  isCompleted: boolean;
  /** Sequência derivada das 62 etapas para o `currentMystery` ativo. */
  steps: PrayerStep[];
  /** Modo atual da câmera 3D (`'focus'` ou `'overview'`). */
  cameraMode: CameraMode;
  /** Quando `true`, quantiza as micro-animações 3D em `~11 fps` (estilo Stop-Motion artesanal). */
  stopMotion: boolean;
  /** Indica se o sintetizador de áudio de papel está habilitado. */
  soundEnabled: boolean;
  /** Indica se o painel inferior da oração está recolhido. */
  isCardCollapsed: boolean;
  /** Peça atualmente sob o ponteiro do mouse, ou `null` quando fora das malhas. */
  hoveredPiece: HoveredPieceInfo | null;

  /** Avança para a próxima conta/etapa (ou marca `isCompleted = true` ao concluir a Salve Rainha). */
  nextBead: () => void;
  /** Retorna para a conta/etapa imediatamente anterior. */
  prevBead: () => void;
  /** Altera o conjunto de Mistérios contemplado preservando a posição atual no Terço. */
  selectMystery: (mystery: MysteryKey) => void;
  /** Reinicia o Terço de volta à Cruz (`currentBeadIndex = 0`, `isCompleted = false`). */
  resetRosary: () => void;

  /** Salta diretamente para um índice de etapa específico (`0..61`). */
  goToBead: (index: number) => void;
  /** Salta para a etapa associada ao ID de uma peça clicada diretamente na cena 3D. */
  goToPiece: (pieceId: string) => void;
  /** Alterna a câmera entre foco na conta ativa e visão panorâmica do terço inteiro. */
  toggleCameraMode: () => void;
  /** Alterna a cadência das animações entre Stop-Motion (`11 fps`) e Fluido (`60 fps`). */
  toggleStopMotion: () => void;
  /** Ativa ou desativa o som procedural de papel e notas acústicas. */
  toggleSound: () => void;
  /** Mostra ou recolhe o cartão 2D com o texto da oração. */
  toggleCard: () => void;
  /** Atualiza os dados de hover da peça sob o cursor para renderização do `<HoverTooltip />`. */
  setHoveredPiece: (info: HoveredPieceInfo | null) => void;
}

const persisted = loadPersistedState();
const initialMystery: MysteryKey =
  persisted.currentMystery && persisted.currentMystery in MYSTERIES
    ? persisted.currentMystery
    : getDefaultMysteryKey();
const initialSteps = buildPrayerSteps(initialMystery);
const initialIndex = Math.max(
  0,
  Math.min(initialSteps.length - 1, persisted.currentBeadIndex ?? 0)
);

/**
 * Store Zustand central da aplicação.
 *
 * @remarks
 * Utilize sempre seletores granulares (`useRosaryStore((s) => s.currentBeadIndex)`) nos componentes
 * React e R3F para evitar re-renderizações desnecessárias no `<Canvas>`.
 *
 * @example
 * ```tsx
 * const currentBeadIndex = useRosaryStore((s) => s.currentBeadIndex);
 * const nextBead = useRosaryStore((s) => s.nextBead);
 * ```
 */
export const useRosaryStore = create<RosaryStoreState>((set, get) => ({
  currentBeadIndex: initialIndex,
  currentMystery: initialMystery,
  isCompleted: Boolean(persisted.isCompleted && initialIndex === initialSteps.length - 1),
  steps: initialSteps,
  cameraMode: persisted.cameraMode === 'overview' ? 'overview' : 'focus',
  stopMotion: persisted.stopMotion ?? true,
  soundEnabled: false,
  isCardCollapsed: false,
  hoveredPiece: null,

  nextBead: () => {
    const { currentBeadIndex, steps, isCompleted, currentMystery, cameraMode, stopMotion } = get();
    const lastIdx = steps.length - 1;

    if (currentBeadIndex < lastIdx) {
      const nextIndex = currentBeadIndex + 1;
      savePersistedState({
        currentMystery,
        currentBeadIndex: nextIndex,
        isCompleted: false,
        cameraMode,
        stopMotion
      });
      set({ currentBeadIndex: nextIndex, isCompleted: false });
      return;
    }

    // Na última etapa (Salve Rainha): primeiro clique marca o Terço como concluído;
    // clique seguinte reinicia para a Cruz.
    if (!isCompleted) {
      savePersistedState({
        currentMystery,
        currentBeadIndex: lastIdx,
        isCompleted: true,
        cameraMode,
        stopMotion
      });
      set({ isCompleted: true });
    } else {
      savePersistedState({
        currentMystery,
        currentBeadIndex: 0,
        isCompleted: false,
        cameraMode,
        stopMotion
      });
      set({ currentBeadIndex: 0, isCompleted: false });
    }
  },

  prevBead: () => {
    const { currentBeadIndex, isCompleted, currentMystery, cameraMode, stopMotion } = get();
    if (isCompleted) {
      savePersistedState({
        currentMystery,
        currentBeadIndex,
        isCompleted: false,
        cameraMode,
        stopMotion
      });
      set({ isCompleted: false });
      return;
    }

    if (currentBeadIndex > 0) {
      const prevIndex = currentBeadIndex - 1;
      savePersistedState({
        currentMystery,
        currentBeadIndex: prevIndex,
        isCompleted: false,
        cameraMode,
        stopMotion
      });
      set({ currentBeadIndex: prevIndex, isCompleted: false });
    }
  },

  selectMystery: (mystery: MysteryKey) => {
    if (!(mystery in MYSTERIES)) return;
    const { currentBeadIndex, isCompleted, cameraMode, stopMotion } = get();
    const nextSteps = buildPrayerSteps(mystery);
    const clampedIndex = Math.max(0, Math.min(nextSteps.length - 1, currentBeadIndex));

    savePersistedState({
      currentMystery: mystery,
      currentBeadIndex: clampedIndex,
      isCompleted,
      cameraMode,
      stopMotion
    });
    set({
      currentMystery: mystery,
      steps: nextSteps,
      currentBeadIndex: clampedIndex
    });
  },

  resetRosary: () => {
    const { currentMystery, cameraMode, stopMotion } = get();
    savePersistedState({
      currentMystery,
      currentBeadIndex: 0,
      isCompleted: false,
      cameraMode,
      stopMotion
    });
    set({ currentBeadIndex: 0, isCompleted: false });
  },

  goToBead: (index: number) => {
    const { steps, currentMystery, cameraMode, stopMotion } = get();
    const target = Math.max(0, Math.min(steps.length - 1, index));
    savePersistedState({
      currentMystery,
      currentBeadIndex: target,
      isCompleted: false,
      cameraMode,
      stopMotion
    });
    set({ currentBeadIndex: target, isCompleted: false });
  },

  goToPiece: (pieceId: string) => {
    const { steps, currentBeadIndex, goToBead } = get();
    // O Entremeio participa da entrada na coroa (etapa 6) e do encerramento (Salve Rainha, etapa 61)
    if (pieceId === 'centerpiece') {
      const lastIdx = steps.length - 1;
      const entryIdx = steps.findIndex((s) => s.pieceId === 'centerpiece');
      if (currentBeadIndex >= 50 && currentBeadIndex !== lastIdx) {
        goToBead(lastIdx);
      } else if (entryIdx !== -1) {
        goToBead(entryIdx);
      }
      return;
    }

    const idx = steps.findIndex((s) => s.pieceId === pieceId);
    if (idx !== -1) {
      goToBead(idx);
    }
  },

  toggleCameraMode: () => {
    const { cameraMode, currentMystery, currentBeadIndex, isCompleted, stopMotion } = get();
    const nextMode: CameraMode = cameraMode === 'focus' ? 'overview' : 'focus';
    savePersistedState({
      currentMystery,
      currentBeadIndex,
      isCompleted,
      cameraMode: nextMode,
      stopMotion
    });
    set({ cameraMode: nextMode });
  },

  toggleStopMotion: () => {
    const { stopMotion, currentMystery, currentBeadIndex, isCompleted, cameraMode } = get();
    const next = !stopMotion;
    savePersistedState({
      currentMystery,
      currentBeadIndex,
      isCompleted,
      cameraMode,
      stopMotion: next
    });
    set({ stopMotion: next });
  },

  toggleSound: () => {
    set((s) => ({ soundEnabled: !s.soundEnabled }));
  },

  toggleCard: () => {
    set((s) => ({ isCardCollapsed: !s.isCardCollapsed }));
  },

  setHoveredPiece: (info: HoveredPieceInfo | null) => {
    const prev = get().hoveredPiece;
    if (prev === null && info === null) return;
    set({ hoveredPiece: info });
  }
}));
