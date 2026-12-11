import * as THREE from 'three';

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
 * Representa um mistério individual contemplado em uma das cinco dezenas.
 */
export interface MysteryItem {
  /** Título completo do mistério (ex.: `"1º Mistério Gozoso — A Anunciação do Anjo a Maria"`). */
  title: string;
  /** Breve frase meditativa apresentada antes do Pai-Nosso da dezena. */
  meditation: string;
}

/**
 * Agrupamento completo dos cinco mistérios de um ciclo litúrgico.
 */
export interface MysterySet {
  /** Identificador único do conjunto de mistérios. */
  key: MysteryKey;
  /** Nome de exibição em português (ex.: `"Mistérios Gozosos"`). */
  name: string;
  /** Dias da semana tradicionais por extenso (ex.: `"Segundas e Sábados"`). */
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
  /** Título principal da oração exibida no cartão. */
  title: string;
  /** Subtítulo opcional indicando o mistério ou intenção oferecida. */
  subtitle: string | null;
  /** Parágrafos completos do texto da oração. */
  paragraphs: string[];
  /** Nota complementar no rodapé do texto (ex.: Glória ao Pai e Jaculatória de Fátima na 10ª conta). */
  extraNote: string | null;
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

export const MYSTERIES: Record<MysteryKey, MysterySet> = {
  gozosos: {
    key: 'gozosos',
    name: 'Mistérios Gozosos',
    days: 'Segundas e Sábados',
    shortDays: 'Seg • Sáb',
    list: [
      {
        title: '1º Mistério Gozoso — A Anunciação do Anjo a Maria',
        meditation: 'Contemplamos o "Sim" humilde de Maria ao anúncio do Arcanjo Gabriel.'
      },
      {
        title: '2º Mistério Gozoso — A Visitação de Maria a Santa Isabel',
        meditation: 'Contemplamos a caridade pronta de Maria que leva Jesus até Isabel.'
      },
      {
        title: '3º Mistério Gozoso — O Nascimento de Jesus em Belém',
        meditation: 'Contemplamos o Menino Deus nascido na simplicidade da manjedoura.'
      },
      {
        title: '4º Mistério Gozoso — A Apresentação de Jesus no Templo',
        meditation: 'Contemplamos a oferta de Jesus ao Pai e a profecia de Simeão.'
      },
      {
        title: '5º Mistério Gozoso — A Perda e o Encontro de Jesus no Templo',
        meditation: 'Contemplamos a alegria de Maria e José ao reencontrar Jesus entre os doutores.'
      }
    ]
  },
  luminosos: {
    key: 'luminosos',
    name: 'Mistérios Luminosos',
    days: 'Quintas-feiras',
    shortDays: 'Qui',
    list: [
      {
        title: '1º Mistério Luminoso — O Batismo de Jesus no Rio Jordão',
        meditation: 'Contemplamos o Espírito Santo que desce sobre Jesus e a voz do Pai.'
      },
      {
        title: '2º Mistério Luminoso — A Autorrevelação nas Bodas de Caná',
        meditation: 'Contemplamos o primeiro milagre de Jesus atendendo à intercessão de Maria.'
      },
      {
        title: '3º Mistério Luminoso — O Anúncio do Reino de Deus',
        meditation: 'Contemplamos o convite à conversão e à misericórdia do Evangelho.'
      },
      {
        title: '4º Mistério Luminoso — A Transfiguração no Monte Tabor',
        meditation: 'Contemplamos a glória divina de Cristo revelada aos discípulos.'
      },
      {
        title: '5º Mistério Luminoso — A Instituição da Eucaristia',
        meditation: 'Contemplamos Jesus que se entrega como Pão da Vida na Última Ceia.'
      }
    ]
  },
  dolorosos: {
    key: 'dolorosos',
    name: 'Mistérios Dolorosos',
    days: 'Terças e Sextas-feiras',
    shortDays: 'Ter • Sex',
    list: [
      {
        title: '1º Mistério Doloroso — A Agonia de Jesus no Horto',
        meditation: 'Contemplamos a entrega confiante de Jesus à vontade do Pai no Getsêmani.'
      },
      {
        title: '2º Mistério Doloroso — A Flagelação de Jesus',
        meditation: 'Contemplamos a paciência silenciosa de Cristo em Seu sofrimento.'
      },
      {
        title: '3º Mistério Doloroso — A Coroação de Espinhos',
        meditation: 'Contemplamos o Rei humilde que acolhe a dor por amor à humanidade.'
      },
      {
        title: '4º Mistério Doloroso — Jesus Carrega a Cruz ao Calvário',
        meditation: 'Contemplamos Jesus caminhando firme sob o peso da Cruz e o encontro com Maria.'
      },
      {
        title: '5º Mistério Doloroso — A Crucificação e Morte de Jesus',
        meditation: 'Contemplamos a entrega suprema de amor na Cruz para a nossa salvação.'
      }
    ]
  },
  gloriosos: {
    key: 'gloriosos',
    name: 'Mistérios Gloriosos',
    days: 'Quartas-feiras e Domingos',
    shortDays: 'Qua • Dom',
    list: [
      {
        title: '1º Mistério Glorioso — A Ressurreição de Jesus',
        meditation: 'Contemplamos a vitória da Vida sobre a morte na manhã de Páscoa.'
      },
      {
        title: '2º Mistério Glorioso — A Ascensão de Jesus ao Céu',
        meditation: 'Contemplamos Cristo subindo ao Pai e prometendo permanecer conosco.'
      },
      {
        title: '3º Mistério Glorioso — A Vinda do Espírito Santo em Pentecostes',
        meditation: 'Contemplamos o fogo do Espírito descendo sobre Maria e os Apóstolos.'
      },
      {
        title: '4º Mistério Glorioso — A Assunção de Nossa Senhora ao Céu',
        meditation: 'Contemplamos Maria elevada em corpo e alma à glória celeste.'
      },
      {
        title: '5º Mistério Glorioso — A Coroação de Maria como Rainha',
        meditation: 'Contemplamos Maria coroada Rainha do Céu e da Terra, nossa Mãe e intercessora.'
      }
    ]
  }
};

export const MYSTERY_ORDER: MysteryKey[] = ['gozosos', 'luminosos', 'dolorosos', 'gloriosos'];

export const PRAYER_TEXTS = {
  sinalDaCruz: 'Em nome do Pai, do Filho e do Espírito Santo. Amém.',
  creio:
    'Creio em Deus Pai Todo-Poderoso, Criador do céu e da terra; e em Jesus Cristo, seu único Filho, nosso Senhor, que foi concebido pelo poder do Espírito Santo; nasceu da Virgem Maria; padeceu sob Pôncio Pilatos, foi crucificado, morto e sepultado; desceu à mansão dos mortos; ressuscitou ao terceiro dia; subiu aos céus; está sentado à direita de Deus Pai Todo-Poderoso, donde há de vir a julgar os vivos e os mortos. Creio no Espírito Santo, na Santa Igreja Católica, na comunhão dos santos, na remissão dos pecados, na ressurreição da carne, na vida eterna. Amém.',
  paiNosso:
    'Pai nosso que estais nos céus, santificado seja o vosso nome; venha a nós o vosso reino; seja feita a vossa vontade, assim na terra como no céu. O pão nosso de cada dia nos dai hoje; perdoai-nos as nossas ofensas, assim como nós perdoamos a quem nos tem ofendido; e não nos deixeis cair em tentação, mas livrai-nos do mal. Amém.',
  aveMaria:
    'Ave Maria, cheia de graça, o Senhor é convosco; bendita sois vós entre as mulheres, e bendito é o fruto do vosso ventre, Jesus. Santa Maria, Mãe de Deus, rogai por nós pecadores, agora e na hora da nossa morte. Amém.',
  gloria:
    'Glória ao Pai, ao Filho e ao Espírito Santo. Como era no princípio, agora e sempre. Amém.',
  fatima:
    'Ó meu Jesus, perdoai-nos, livrai-nos do fogo do inferno; levai as almas todas para o céu e socorrei principalmente as que mais precisarem.',
  agradecimento:
    'Infinitas graças vos damos, Soberana Rainha, pelos benefícios que todos os dias recebemos de vossas mãos liberais. Dignai-vos, agora e para sempre, tomar-nos debaixo de vosso poderoso amparo, e para mais vos obrigar vos saudamos com uma Salve Rainha:',
  salveRainha:
    'Salve, Rainha, Mãe de misericórdia, vida, doçura e esperança nossa, salve! A vós bradamos, os degredados filhos de Eva; a vós suspiramos, gemendo e chorando neste vale de lágrimas. Eia, pois, advogada nossa, esses vossos olhos misericordiosos a nós volvei; e depois deste desterro mostrai-nos Jesus, bendito fruto do vosso ventre, ó clemente, ó piedosa, ó doce sempre Virgem Maria. Rogai por nós, Santa Mãe de Deus, para que sejamos dignos das promessas de Cristo. Amém.'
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

  // 0. Cruz — Sinal da Cruz e Creio
  steps.push({
    stepIndex: 0,
    pieceId: 'cross',
    stageType: 'cross',
    badge: 'Cruz',
    sectionLabel: 'Abertura',
    title: 'Sinal da Cruz & Creio',
    subtitle: 'Oferecimento do Santo Terço',
    paragraphs: [PRAYER_TEXTS.sinalDaCruz, PRAYER_TEXTS.creio],
    extraNote: 'Segure a Cruz com devoção ao iniciar o Santo Terço.',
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
    title: 'Pai Nosso',
    subtitle: 'Pelas intenções do Santo Padre e da Igreja',
    paragraphs: [PRAYER_TEXTS.paiNosso],
    extraNote: null,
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
    steps.push({
      stepIndex: 2 + idx,
      pieceId: `pendant-small-${v.num}`,
      stageType: 'small',
      badge: `Conta ${v.num} de 3`,
      sectionLabel: 'Introdução',
      title: `${v.num}ª Ave-Maria`,
      subtitle: `Oferecida ${v.virtue}`,
      paragraphs: [PRAYER_TEXTS.aveMaria],
      extraNote: v.num === 3 ? `Glória: ${PRAYER_TEXTS.gloria}` : null,
      decade: null,
      beadInDecade: null
    });
  });

  // 5. Segunda conta grande do pendente — Anúncio do 1º Mistério & Pai-Nosso
  const firstMystery = mysterySet.list[0];
  steps.push({
    stepIndex: 5,
    pieceId: 'pendant-large-2',
    stageType: 'large',
    badge: '1º Mistério • Pai Nosso',
    sectionLabel: '1ª Dezena',
    title: 'Anúncio do 1º Mistério & Pai Nosso',
    subtitle: firstMystery.title,
    paragraphs: [firstMystery.meditation, PRAYER_TEXTS.paiNosso],
    extraNote: null,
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
    paragraphs: [
      'O entremeio une o pendente inicial à coroa das cinco dezenas, lembrando-nos que caminhamos com Maria rumo a Cristo.',
      firstMystery.meditation
    ],
    extraNote: 'A seguir, iniciamos as 10 Ave-Marias da 1ª Dezena.',
    decade: 1,
    beadInDecade: 0
  });

  // 7..60. As 5 Dezenas na Coroa
  for (let d = 1; d <= 5; d++) {
    const mystery = mysterySet.list[d - 1];

    if (d > 1) {
      steps.push({
        stepIndex: steps.length,
        pieceId: `loop-large-${d}`,
        stageType: 'large',
        badge: `${d}º Mistério • Pai Nosso`,
        sectionLabel: `${d}ª Dezena`,
        title: `Anúncio do ${d}º Mistério & Pai Nosso`,
        subtitle: mystery.title,
        paragraphs: [mystery.meditation, PRAYER_TEXTS.paiNosso],
        extraNote: null,
        decade: d,
        beadInDecade: 0
      });
    }

    for (let b = 1; b <= 10; b++) {
      const isLastOfDecade = b === 10;
      steps.push({
        stepIndex: steps.length,
        pieceId: `decade-${d}-bead-${b}`,
        stageType: 'small',
        badge: `${d}ª Dezena • ${b}/10`,
        sectionLabel: `${d}ª Dezena`,
        title: `${b}ª Ave-Maria`,
        subtitle: mystery.title,
        paragraphs: [PRAYER_TEXTS.aveMaria],
        extraNote: isLastOfDecade
          ? `Glória & Jaculatória: ${PRAYER_TEXTS.gloria} ${PRAYER_TEXTS.fatima}`
          : null,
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
    badge: 'Entremeio • Salve Rainha',
    sectionLabel: 'Encerramento',
    title: 'Agradecimentos & Salve Rainha',
    subtitle: `${mysterySet.name} contemplados`,
    paragraphs: [PRAYER_TEXTS.agradecimento, PRAYER_TEXTS.salveRainha],
    extraNote: `Encerramento: ${PRAYER_TEXTS.sinalDaCruz}`,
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
    focusZoom: 5.2,
    focusOffsetY: 0.16,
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
    new THREE.Vector3(0, -5.54, 0),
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
