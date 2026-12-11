import * as THREE from 'three';
import rawRosaryContent from './rosaryContent.json';

/**
 * Chave identificadora dos quatro conjuntos de Mistérios do Santo Rosário.
 */
export type MysteryKey = 'gozosos' | 'luminosos' | 'dolorosos' | 'gloriosos';

/**
 * Categoria física e litúrgica de uma peça recortada no modelo 3D.
 * - `'cross'`: Crucifixo inicial (Sinal da Cruz e Creio)
 * - `'large'`: Conta grande em formato de roseta (Pai-Nosso)
 * - `'small'`: Conta pequena circular recortada à mão (Ave-Maria)
 * - `'centerpiece'`: Medalha central mariana (Entremeio / Salve Rainha)
 */
export type PieceKind = 'cross' | 'large' | 'small' | 'centerpiece';

/**
 * Estado visual de uma conta ou peça durante a jornada de oração.
 * - `'unprayed'`: Ainda não rezada (repouso sobre o papel base)
 * - `'active'`: Etapa atual em foco (elevada em `Z` com brilho quente e halo)
 * - `'prayed'`: Etapa já concluída (cor aquecida + selo de estrela nas Ave-Marias)
 */
export type BeadVisualState = 'unprayed' | 'active' | 'prayed';

/**
 * Referência bíblica estruturada de um mistério (livro, capítulo e versículos).
 */
export interface BiblicalReference {
  book: string;
  chapter: number;
  verse: string;
}

/**
 * Passagem bíblica completa com texto e referências canônicas.
 */
export interface BiblicalPassage {
  text: string;
  references: BiblicalReference[];
}

/**
 * Etapa de oração dentro de cada dezena conforme `rosaryContent.json`.
 */
export interface DecadePrayerStepSpec {
  id: 'our_father' | 'hail_mary' | 'glory_be' | 'fatima_prayer';
  title: string;
  repetitions: number;
  text: string;
}

/**
 * Bloco individual de oração com título litúrgico e texto completo.
 */
export interface TitledPrayerBlock {
  title: string;
  text: string;
}

/**
 * Representa um mistério individual contemplado em uma das cinco dezenas,
 * com passagem bíblica, contexto histórico, meditação contemplativa e graça a pedir.
 */
export interface MysteryItem {
  /** Identificador único do mistério no JSON (ex.: `"gozosos-1"`). */
  id: string;
  /** Número ordinal do mistério dentro do grupo (`1` a `5`). */
  number: number;
  /** Título curto original do mistério (ex.: `"A Anunciação do anjo a Maria"`). */
  shortTitle: string;
  /** Título completo formatado (ex.: `"1º Mistério Gozoso — A Anunciação do anjo a Maria"`). */
  title: string;
  /** Passagem bíblica completa e lista de referências. */
  biblicalPassage: BiblicalPassage;
  /** Referências bíblicas formatadas para leitura (ex.: `"Lucas 1, 26-38"`). */
  referenceLabel: string;
  /** O que aconteceu na cena evangélica/histórica. */
  whatHappened: string;
  /** Meditação espiritual ("O que contemplar"). */
  contemplation: string;
  /** Fruto espiritual / graça a pedir na dezena. */
  grace: string;
  /** Ordem de orações da dezena associada ao mistério. */
  decadePrayerSteps: DecadePrayerStepSpec[];
}

/**
 * Agrupamento completo dos cinco mistérios de um ciclo litúrgico.
 */
export interface MysterySet {
  /** Identificador único do conjunto de mistérios. */
  key: MysteryKey;
  /** Nome de exibição em português (ex.: `"Mistérios Gozosos"`). */
  name: string;
  /** Dias da semana tradicionais por extenso (ex.: `"Segunda-feira e Sábado"`). */
  days: string;
  /** Abreviação compacta dos dias para o seletor de UI (ex.: `"Seg • Sáb"`). */
  shortDays: string;
  /** Tupla ordenada do 1º ao 5º mistério. */
  list: [MysteryItem, MysteryItem, MysteryItem, MysteryItem, MysteryItem];
}

/**
 * Descreve uma das 62 etapas sequenciais da oração e seu vínculo com o modelo 3D.
 */
export interface PrayerStep {
  /** Índice sequencial baseado em zero (`0` a `61`). */
  stepIndex: number;
  /** ID da peça física correspondente em {@link ROSARY_LAYOUT} (ex.: `'cross'`, `'decade-1-bead-1'`). */
  pieceId: string;
  /** Tipo físico da peça em foco para estilização de badges, áudio e vibração. */
  stageType: PieceKind;
  /** Rótulo curto exibido no selo colorido do cartão (ex.: `'1ª Dezena • 3/10'`). */
  badge: string;
  /** Seção litúrgica atual (ex.: `'Abertura'`, `'Introdução'`, `'1ª Dezena'`, `'Encerramento'`). */
  sectionLabel: string;
  /** Título principal da etapa exibida no cartão. */
  title: string;
  /** Subtítulo opcional indicando o mistério ou intenção oferecida. */
  subtitle: string | null;
  /** Blocos de oração estruturados com título e texto completo. */
  prayers: TitledPrayerBlock[];
  /** Parágrafos complementares de introdução/orientação da etapa. */
  paragraphs: string[];
  /** Nota complementar no rodapé do texto. */
  extraNote: string | null;
  /** Dados completos do mistério contemplado na dezena atual, ou `null` fora das dezenas. */
  mystery: MysteryItem | null;
  /** Indica se esta etapa é o anúncio principal do mistério (exibe a contemplação completa em destaque). */
  isMysteryAnnouncement: boolean;
  /** Número da dezena ativa (`1` a `5`), ou `null` fora das dezenas. */
  decade: number | null;
  /** Posição dentro da dezena (`0` no anúncio/Pai-Nosso, `1..10` nas Ave-Marias), ou `null`. */
  beadInDecade: number | null;
}

/**
 * Especificação geométrica e espacial 2.5D de uma peça física no plano do diorama.
 */
export interface RosaryPieceSpec {
  /** Identificador único da peça física (`61` peças no total). */
  id: string;
  /** Categoria geométrica que define qual montagem de camadas de papel será renderizada. */
  kind: PieceKind;
  /** Descrição amigável exibida na etiqueta de hover (*tooltip*) no desktop. */
  label: string;
  /** Posição horizontal no plano `XY` do mundo 3D. */
  x: number;
  /** Posição vertical no plano `XY` do mundo 3D. */
  y: number;
  /** Ângulo tangencial (em radianos) ao longo da curva do cordão. */
  angle: number;
  /** Altura `Z` base da peça em estado de repouso sobre o papel de fundo. */
  baseZ: number;
  /** Elevação adicional no eixo `Z` aplicada via GSAP quando a peça está ativa (`'active'`). */
  liftZ: number;
  /** Distância ideal da câmera no eixo `Z` durante o modo `'focus'`. */
  focusZoom: number;
  /** Ajuste vertical fino do ponto focal da câmera para peças alongadas como a Cruz. */
  focusOffsetY: number;
  /** Semente determinística usada para variações de recorte e textura de papel. */
  seed: number;
  /** Dezena à qual a conta pertence (`1..5`), quando aplicável. */
  decade?: number;
  /** Índice `1..10` da Ave-Maria na dezena, quando aplicável. */
  beadInDecade?: number | null;
}

/**
 * Resultado completo do cálculo procedural de layout do terço.
 */
export interface RosaryLayoutData {
  /** Lista ordenada de todas as 61 peças físicas do terço. */
  pieces: RosaryPieceSpec[];
  /** Dicionário indexado por `piece.id` para busca em `O(1)` no loop de renderização. */
  pieceById: Record<string, RosaryPieceSpec>;
  /** Curva spline `CatmullRomCurve3` da coroa das 5 dezenas. */
  loopCurve: THREE.CatmullRomCurve3;
  /** Curva spline `CatmullRomCurve3` do cordão pendente entre a Cruz e o Entremeio. */
  pendantCurve: THREE.CatmullRomCurve3;
  /** Coordenada central do Entremeio no plano `XY`. */
  centerpiecePos: { x: number; y: number };
}

type RawMysteryGroup = 'Gozosos' | 'Dolorosos' | 'Gloriosos' | 'Luminosos';

interface RawRosaryContentJson {
  title: string;
  description: string;
  week_guide: Array<{
    days: string[];
    group: RawMysteryGroup;
  }>;
  decade_prayer: {
    steps: DecadePrayerStepSpec[];
  };
  closing: {
    title: string;
    text: string;
  };
  mysteries: Array<{
    id: string;
    group: RawMysteryGroup;
    days: string[];
    number: number;
    title: string;
    biblical_passage: BiblicalPassage;
    what_happened: string;
    contemplation: string;
    grace: string;
    decade_prayer: {
      steps: DecadePrayerStepSpec[];
    };
  }>;
}

const ROSARY_CONTENT = rawRosaryContent as RawRosaryContentJson;

function capitalizeFirst(value: string): string {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/**
 * Formata uma lista de referências bíblicas no padrão litúrgico em português
 * (ex.: `"Lucas 2, 1-7 • Lucas 2, 14"`).
 */
export function formatBiblicalReferences(references: BiblicalReference[]): string {
  return references.map((ref) => `${ref.book} ${ref.chapter}, ${ref.verse}`).join(' • ');
}

function formatWeekDaysLabel(days: string[]): string {
  return days.map((d) => capitalizeFirst(d)).join(' e ');
}

const GROUP_META: Record<
  MysteryKey,
  { rawGroup: RawMysteryGroup; name: string; singular: string; shortDays: string }
> = {
  gozosos: {
    rawGroup: 'Gozosos',
    name: 'Mistérios Gozosos',
    singular: 'Mistério Gozoso',
    shortDays: 'Seg • Sáb'
  },
  luminosos: {
    rawGroup: 'Luminosos',
    name: 'Mistérios Luminosos',
    singular: 'Mistério Luminoso',
    shortDays: 'Qui'
  },
  dolorosos: {
    rawGroup: 'Dolorosos',
    name: 'Mistérios Dolorosos',
    singular: 'Mistério Doloroso',
    shortDays: 'Ter • Sex'
  },
  gloriosos: {
    rawGroup: 'Gloriosos',
    name: 'Mistérios Gloriosos',
    singular: 'Mistério Glorioso',
    shortDays: 'Qua • Dom'
  }
};

function buildMysterySet(key: MysteryKey): MysterySet {
  const meta = GROUP_META[key];
  const weekEntry = ROSARY_CONTENT.week_guide.find((w) => w.group === meta.rawGroup);
  const rawItems = ROSARY_CONTENT.mysteries
    .filter((m) => m.group === meta.rawGroup)
    .sort((a, b) => a.number - b.number);

  const items = rawItems.map((m): MysteryItem => ({
    id: m.id,
    number: m.number,
    shortTitle: m.title,
    title: `${m.number}º ${meta.singular} — ${m.title}`,
    biblicalPassage: m.biblical_passage,
    referenceLabel: formatBiblicalReferences(m.biblical_passage.references),
    whatHappened: m.what_happened,
    contemplation: m.contemplation,
    grace: capitalizeFirst(m.grace),
    decadePrayerSteps: m.decade_prayer?.steps ?? ROSARY_CONTENT.decade_prayer.steps
  }));

  if (items.length !== 5) {
    throw new Error(`Grupo ${meta.rawGroup} deve conter exatamente 5 mistérios.`);
  }

  return {
    key,
    name: meta.name,
    days: weekEntry ? formatWeekDaysLabel(weekEntry.days) : '',
    shortDays: meta.shortDays,
    list: items as [MysteryItem, MysteryItem, MysteryItem, MysteryItem, MysteryItem]
  };
}

export const MYSTERIES: Record<MysteryKey, MysterySet> = {
  gozosos: buildMysterySet('gozosos'),
  luminosos: buildMysterySet('luminosos'),
  dolorosos: buildMysterySet('dolorosos'),
  gloriosos: buildMysterySet('gloriosos')
};

export const MYSTERY_ORDER: MysteryKey[] = ['gozosos', 'dolorosos', 'gloriosos', 'luminosos'];

function findDecadePrayer(
  steps: DecadePrayerStepSpec[],
  id: DecadePrayerStepSpec['id']
): DecadePrayerStepSpec {
  const found =
    steps.find((s) => s.id === id) ??
    ROSARY_CONTENT.decade_prayer.steps.find((s) => s.id === id);
  if (!found) {
    throw new Error(`Oração '${id}' não encontrada em rosaryContent.json.`);
  }
  return found;
}

const DEFAULT_OUR_FATHER = findDecadePrayer(ROSARY_CONTENT.decade_prayer.steps, 'our_father');
const DEFAULT_HAIL_MARY = findDecadePrayer(ROSARY_CONTENT.decade_prayer.steps, 'hail_mary');
const DEFAULT_GLORY_BE = findDecadePrayer(ROSARY_CONTENT.decade_prayer.steps, 'glory_be');
const DEFAULT_FATIMA = findDecadePrayer(ROSARY_CONTENT.decade_prayer.steps, 'fatima_prayer');

export const PRAYER_TEXTS = {
  sinalDaCruz: 'Em nome do Pai, do Filho e do Espírito Santo. Amém.',
  oferecimento:
    'Divino Jesus, nós Vos oferecemos este terço que vamos rezar, meditando nos mistérios da nossa Redenção. Concedei-nos, por intercessão da Virgem Maria, Mãe de Deus e nossa Mãe, as virtudes que nos são necessárias para bem rezá-lo e a graça de ganharmos as indulgências desta santa devoção.',
  creio:
    'Creio em Deus Pai Todo-Poderoso, Criador do céu e da terra; e em Jesus Cristo, seu único Filho, nosso Senhor, que foi concebido pelo poder do Espírito Santo; nasceu da Virgem Maria; padeceu sob Pôncio Pilatos, foi crucificado, morto e sepultado; desceu à mansão dos mortos; ressuscitou ao terceiro dia; subiu aos céus; está sentado à direita de Deus Pai Todo-Poderoso, donde há de vir a julgar os vivos e os mortos. Creio no Espírito Santo, na Santa Igreja Católica, na comunhão dos santos, na remissão dos pecados, na ressurreição da carne, na vida eterna. Amém.',
  paiNosso: DEFAULT_OUR_FATHER.text,
  aveMaria: DEFAULT_HAIL_MARY.text,
  gloria: DEFAULT_GLORY_BE.text,
  fatima: DEFAULT_FATIMA.text,
  agradecimento:
    'Infinitas graças vos damos, Soberana Rainha, pelos benefícios que todos os dias recebemos de vossas mãos liberais. Dignai-vos, agora e para sempre, tomar-nos debaixo de vosso poderoso amparo, e para mais vos obrigar vos saudamos com uma Salve Rainha:',
  salveRainha: ROSARY_CONTENT.closing.text
} as const;

/**
 * Seleciona automaticamente o conjunto de Mistérios tradicional com base no dia da semana.
 *
 * @remarks
 * Segue a distribuição litúrgica tradicional estabelecida por São João Paulo II (*Rosarium Virginis Mariae*):
 * - **Segundas e Sábados**: Mistérios Gozosos (`'gozosos'`)
 * - **Terças e Sextas-feiras**: Mistérios Dolorosos (`'dolorosos'`)
 * - **Quintas-feiras**: Mistérios Luminosos (`'luminosos'`)
 * - **Quartas-feiras e Domingos**: Mistérios Gloriosos (`'gloriosos'`)
 *
 * @param date - Data de referência (padrão: `new Date()`).
 * @returns Chave tipada {@link MysteryKey} correspondente ao dia da semana.
 *
 * @example
 * ```ts
 * const mystery = getDefaultMysteryKey(new Date('2026-12-11T10:00:00')); // Sexta -> 'dolorosos'
 * ```
 */
export function getDefaultMysteryKey(date: Date = new Date()): MysteryKey {
  const day = date.getDay(); // 0=Dom, 1=Seg, 2=Ter, 3=Qua, 4=Qui, 5=Sex, 6=Sáb
  switch (day) {
    case 1:
    case 6:
      return 'gozosos';
    case 2:
    case 5:
      return 'dolorosos';
    case 4:
      return 'luminosos';
    case 0:
    case 3:
    default:
      return 'gloriosos';
  }
}

/**
 * Constrói a sequência completa das **62 etapas litúrgicas** do Santo Terço,
 * vinculando cada oração ao `pieceId` da peça física correspondente no modelo 3D cutout.
 *
 * @remarks
 * O Entremeio (`pieceId: 'centerpiece'`) aparece duas vezes na jornada:
 * na etapa `6` (transição do pendente para a coroa) e na etapa `61` (Salve Rainha e encerramento).
 *
 * @param mysteryKey - Conjunto de Mistérios a contemplar nas 5 dezenas (padrão: `'gozosos'`).
 * @returns Array ordenado de 62 objetos {@link PrayerStep}.
 *
 * @example
 * ```ts
 * const steps = buildPrayerSteps('luminosos');
 * console.log(steps[0].title); // "Sinal da Cruz & Creio"
 * console.log(steps.length);   // 62
 * ```
 */
export function buildPrayerSteps(mysteryKey: MysteryKey = 'gozosos'): PrayerStep[] {
  const mysterySet = MYSTERIES[mysteryKey] ?? MYSTERIES.gozosos;
  const steps: PrayerStep[] = [];

  // 0. Cruz — Sinal da Cruz, Oferecimento e Creio
  steps.push({
    stepIndex: 0,
    pieceId: 'cross',
    stageType: 'cross',
    badge: 'Cruz',
    sectionLabel: 'Abertura',
    title: 'Sinal da Cruz & Creio',
    subtitle: 'Oferecimento do Santo Terço',
    prayers: [
      { title: 'Sinal da Cruz', text: PRAYER_TEXTS.sinalDaCruz },
      { title: 'Oferecimento do Terço', text: PRAYER_TEXTS.oferecimento },
      { title: 'Creio (Símbolo dos Apóstolos)', text: PRAYER_TEXTS.creio }
    ],
    paragraphs: [],
    extraNote: 'Segure a Cruz com devoção ao iniciar o Santo Terço.',
    mystery: null,
    isMysteryAnnouncement: false,
    decade: null,
    beadInDecade: null
  });

  // 1. Primeira conta grande do pendente — Pai-Nosso inicial
  steps.push({
    stepIndex: 1,
    pieceId: 'pendant-large-1',
    stageType: 'large',
    badge: 'Conta Grande',
    sectionLabel: 'Introdução',
    title: DEFAULT_OUR_FATHER.title,
    subtitle: 'Pelas intenções do Santo Padre e da Igreja',
    prayers: [{ title: DEFAULT_OUR_FATHER.title, text: DEFAULT_OUR_FATHER.text }],
    paragraphs: [],
    extraNote: null,
    mystery: null,
    isMysteryAnnouncement: false,
    decade: null,
    beadInDecade: null
  });

  // 2..4. Três Ave-Marias pelas virtudes teologais (Fé, Esperança e Caridade) + Glória
  const virtues = [
    { num: 1, virtue: 'pelo aumento da Fé' },
    { num: 2, virtue: 'pelo aumento da Esperança' },
    { num: 3, virtue: 'pelo aumento da Caridade' }
  ] as const;

  virtues.forEach((v, idx) => {
    const introPrayers: TitledPrayerBlock[] = [
      { title: DEFAULT_HAIL_MARY.title, text: DEFAULT_HAIL_MARY.text }
    ];
    if (v.num === 3) {
      introPrayers.push({ title: DEFAULT_GLORY_BE.title, text: DEFAULT_GLORY_BE.text });
    }

    steps.push({
      stepIndex: 2 + idx,
      pieceId: `pendant-small-${v.num}`,
      stageType: 'small',
      badge: `Conta ${v.num} de 3`,
      sectionLabel: 'Introdução',
      title: `${v.num}ª ${DEFAULT_HAIL_MARY.title}`,
      subtitle: `Oferecida ${v.virtue}`,
      prayers: introPrayers,
      paragraphs: [],
      extraNote: null,
      mystery: null,
      isMysteryAnnouncement: false,
      decade: null,
      beadInDecade: null
    });
  });

  // 5. Segunda conta grande do pendente — Anúncio do 1º Mistério & Pai-Nosso
  const firstMystery = mysterySet.list[0];
  const firstOurFather = findDecadePrayer(firstMystery.decadePrayerSteps, 'our_father');
  steps.push({
    stepIndex: 5,
    pieceId: 'pendant-large-2',
    stageType: 'large',
    badge: `1º Mistério • ${firstOurFather.title}`,
    sectionLabel: '1ª Dezena',
    title: firstMystery.shortTitle,
    subtitle: `1º ${GROUP_META[mysterySet.key].singular} (${firstMystery.referenceLabel})`,
    prayers: [{ title: firstOurFather.title, text: firstOurFather.text }],
    paragraphs: [],
    extraNote: null,
    mystery: firstMystery,
    isMysteryAnnouncement: true,
    decade: 1,
    beadInDecade: 0
  });

  // 6. Entremeio — Entrada na Coroa do Terço
  steps.push({
    stepIndex: 6,
    pieceId: 'centerpiece',
    stageType: 'centerpiece',
    badge: 'Entremeio',
    sectionLabel: 'Entrada na Coroa',
    title: 'Medalha do Entremeio',
    subtitle: firstMystery.title,
    prayers: [],
    paragraphs: [
      'O entremeio une o pendente inicial à coroa das cinco dezenas, lembrando-nos que caminhamos com Maria rumo a Cristo.'
    ],
    extraNote: 'A seguir, rezamos as 10 Ave-Marias contemplando o 1º Mistério.',
    mystery: firstMystery,
    isMysteryAnnouncement: false,
    decade: 1,
    beadInDecade: 0
  });

  // 7..60. As 5 Dezenas na Coroa
  for (let d = 1; d <= 5; d++) {
    const mystery = mysterySet.list[d - 1];
    const ourFather = findDecadePrayer(mystery.decadePrayerSteps, 'our_father');
    const hailMary = findDecadePrayer(mystery.decadePrayerSteps, 'hail_mary');
    const gloryBe = findDecadePrayer(mystery.decadePrayerSteps, 'glory_be');
    const fatimaPrayer = findDecadePrayer(mystery.decadePrayerSteps, 'fatima_prayer');

    if (d > 1) {
      steps.push({
        stepIndex: steps.length,
        pieceId: `loop-large-${d}`,
        stageType: 'large',
        badge: `${d}º Mistério • ${ourFather.title}`,
        sectionLabel: `${d}ª Dezena`,
        title: mystery.shortTitle,
        subtitle: `${d}º ${GROUP_META[mysterySet.key].singular} (${mystery.referenceLabel})`,
        prayers: [{ title: ourFather.title, text: ourFather.text }],
        paragraphs: [],
        extraNote: null,
        mystery,
        isMysteryAnnouncement: true,
        decade: d,
        beadInDecade: 0
      });
    }

    for (let b = 1; b <= 10; b++) {
      const isLastOfDecade = b === 10;
      const beadPrayers: TitledPrayerBlock[] = [{ title: hailMary.title, text: hailMary.text }];

      if (isLastOfDecade) {
        beadPrayers.push(
          { title: gloryBe.title, text: gloryBe.text },
          { title: fatimaPrayer.title, text: fatimaPrayer.text }
        );
      }

      steps.push({
        stepIndex: steps.length,
        pieceId: `decade-${d}-bead-${b}`,
        stageType: 'small',
        badge: `${d}ª Dezena • ${b}/10`,
        sectionLabel: `${d}ª Dezena`,
        title: `${b}ª ${hailMary.title}`,
        subtitle: mystery.title,
        prayers: beadPrayers,
        paragraphs: [],
        extraNote: null,
        mystery,
        isMysteryAnnouncement: false,
        decade: d,
        beadInDecade: b
      });
    }
  }

  // 61. Retorno ao Entremeio — Agradecimentos & Salve Rainha
  steps.push({
    stepIndex: steps.length,
    pieceId: 'centerpiece',
    stageType: 'centerpiece',
    badge: `Entremeio • ${ROSARY_CONTENT.closing.title}`,
    sectionLabel: 'Encerramento',
    title: `Agradecimentos & ${ROSARY_CONTENT.closing.title}`,
    subtitle: `${mysterySet.name} contemplados`,
    prayers: [
      { title: 'Agradecimento', text: PRAYER_TEXTS.agradecimento },
      { title: ROSARY_CONTENT.closing.title, text: ROSARY_CONTENT.closing.text }
    ],
    paragraphs: [],
    extraNote: `Encerramento: ${PRAYER_TEXTS.sinalDaCruz}`,
    mystery: null,
    isMysteryAnnouncement: false,
    decade: null,
    beadInDecade: null
  });

  return steps;
}

/**
 * Calcula o layout espacial 2.5D (plano `XY` com camadas estratificadas de papel em `Z`)
 * para todas as **61 peças físicas** do terço usando splines `THREE.CatmullRomCurve3`.
 *
 * @remarks
 * As 54 contas da coroa recebem pesos não uniformes ao longo de `loopCurve` para agrupar
 * visualmente cada dezena de 10 Ave-Marias e deixar folgas naturais antes/depois das contas Pai-Nosso,
 * além de um micro-deslocamento normal determinístico que simula colagem feita à mão.
 *
 * @returns Objeto {@link RosaryLayoutData} contendo as peças, índice `pieceById` e curvas dos cordões.
 */
export function buildRosaryLayout(): RosaryLayoutData {
  const pieces: RosaryPieceSpec[] = [];

  // 1. Cruz na base do pendente
  pieces.push({
    id: 'cross',
    kind: 'cross',
    label: 'Cruz • Sinal da Cruz e Creio',
    x: 0,
    y: -6.38,
    angle: 0,
    baseZ: 0.42,
    liftZ: 0.76,
    focusZoom: 5.3,
    focusOffsetY: 0.04,
    seed: 11
  });

  // 2. Contas do pendente (subindo da Cruz até o Entremeio)
  const pendantSpecs: Array<{
    id: string;
    kind: 'large' | 'small';
    y: number;
    label: string;
    seed: number;
  }> = [
    { id: 'pendant-large-1', kind: 'large', y: -4.74, label: 'Pai Nosso (Introdução)', seed: 21 },
    { id: 'pendant-small-1', kind: 'small', y: -4.10, label: '1ª Ave-Maria (Fé)', seed: 31 },
    { id: 'pendant-small-2', kind: 'small', y: -3.62, label: '2ª Ave-Maria (Esperança)', seed: 32 },
    { id: 'pendant-small-3', kind: 'small', y: -3.14, label: '3ª Ave-Maria (Caridade)', seed: 33 },
    { id: 'pendant-large-2', kind: 'large', y: -2.48, label: 'Pai Nosso • 1º Mistério', seed: 41 }
  ];

  pendantSpecs.forEach((spec, idx) => {
    const craftOffset = Math.sin(idx * 2.1 + 0.5) * 0.032;
    pieces.push({
      id: spec.id,
      kind: spec.kind,
      label: spec.label,
      x: craftOffset,
      y: spec.y,
      angle: craftOffset * 0.4,
      baseZ: spec.kind === 'large' ? 0.40 : 0.36,
      liftZ: 0.66,
      focusZoom: 4.3,
      focusOffsetY: 0,
      seed: spec.seed
    });
  });

  // 3. Entremeio (Medalha Central)
  const centerpiecePos = { x: 0, y: -1.42 };
  pieces.push({
    id: 'centerpiece',
    kind: 'centerpiece',
    label: 'Entremeio • Medalha Central',
    x: centerpiecePos.x,
    y: centerpiecePos.y,
    angle: 0,
    baseZ: 0.44,
    liftZ: 0.78,
    focusZoom: 4.5,
    focusOffsetY: 0,
    seed: 55
  });

  // 4. Coroa em gota suave saindo dos rebites laterais do Entremeio
  const loopControlPoints = [
    new THREE.Vector3(0.36, -1.18, 0),
    new THREE.Vector3(1.58, -0.74, 0),
    new THREE.Vector3(3.18, 0.18, 0),
    new THREE.Vector3(4.14, 1.68, 0),
    new THREE.Vector3(4.12, 3.48, 0),
    new THREE.Vector3(3.04, 4.94, 0),
    new THREE.Vector3(1.48, 5.64, 0),
    new THREE.Vector3(0.0, 5.84, 0),
    new THREE.Vector3(-1.48, 5.64, 0),
    new THREE.Vector3(-3.04, 4.94, 0),
    new THREE.Vector3(-4.12, 3.48, 0),
    new THREE.Vector3(-4.14, 1.68, 0),
    new THREE.Vector3(-3.18, 0.18, 0),
    new THREE.Vector3(-1.58, -0.74, 0),
    new THREE.Vector3(-0.36, -1.18, 0)
  ];

  const loopCurve = new THREE.CatmullRomCurve3(loopControlPoints, false, 'centripetal', 0.5);

  interface LoopItemDraft {
    id: string;
    kind: 'large' | 'small';
    decade: number;
    beadInDecade?: number;
    label: string;
    weight: number;
    seed: number;
  }

  const loopItems: LoopItemDraft[] = [];
  let cursor = 1.9;

  for (let d = 1; d <= 5; d++) {
    if (d > 1) {
      cursor += 0.9;
      loopItems.push({
        id: `loop-large-${d}`,
        kind: 'large',
        decade: d,
        label: `Pai Nosso • ${d}º Mistério`,
        weight: cursor,
        seed: 100 + d * 13
      });
      cursor += 1.85;
    }

    for (let b = 1; b <= 10; b++) {
      loopItems.push({
        id: `decade-${d}-bead-${b}`,
        kind: 'small',
        decade: d,
        beadInDecade: b,
        label: `${d}ª Dezena • ${b}ª Ave-Maria`,
        weight: cursor,
        seed: 200 + d * 31 + b * 7
      });
      if (b < 10) {
        cursor += 1.02;
      } else if (d < 5) {
        cursor += 0.95;
      }
    }
  }

  const totalWeight = cursor + 1.9;

  loopItems.forEach((item) => {
    const u = item.weight / totalWeight;
    const pt = loopCurve.getPointAt(u);
    const tangent = loopCurve.getTangentAt(u);
    const angle = Math.atan2(tangent.y, tangent.x);

    const normalX = -tangent.y;
    const normalY = tangent.x;
    const jitter = Math.sin(item.seed * 1.73) * 0.022;

    pieces.push({
      id: item.id,
      kind: item.kind,
      decade: item.decade,
      beadInDecade: item.beadInDecade ?? null,
      label: item.label,
      x: pt.x + normalX * jitter,
      y: pt.y + normalY * jitter,
      angle,
      baseZ: item.kind === 'large' ? 0.40 : 0.36,
      liftZ: 0.62,
      focusZoom: item.kind === 'large' ? 4.4 : 4.2,
      focusOffsetY: 0,
      seed: item.seed
    });
  });

  const pendantCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -5.52, 0),
    new THREE.Vector3(0.02, -4.15, 0),
    new THREE.Vector3(-0.02, -2.88, 0),
    new THREE.Vector3(0, -1.93, 0)
  ]);

  const pieceById: Record<string, RosaryPieceSpec> = {};
  pieces.forEach((p) => {
    pieceById[p.id] = p;
  });

  return {
    pieces,
    pieceById,
    loopCurve,
    pendantCurve,
    centerpiecePos
  };
}

/** Instância singleton imutável do layout geométrico do terço */
export const ROSARY_LAYOUT = buildRosaryLayout();
