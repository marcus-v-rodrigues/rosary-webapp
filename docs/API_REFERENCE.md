# Referência de API (API Reference)

Documentação completa de todos os módulos públicos, tipos TypeScript, store Zustand, geradores gráficos procedurais, utilitários híbridos e componentes React / React Three Fiber do projeto.

---

## Sumário

1. [Dados Litúrgicos e Layout (`src/data/rosaryData.ts`)](#1-dados-litúrgicos-e-layout-srcdatarosarydatats)
2. [Store Global Zustand (`src/store/useRosaryStore.ts`)](#2-store-global-zustand-srcstoreuserosarystorets)
3. [Fábrica de Materiais PBR de Papel (`src/lib/paperTextures.ts`)](#3-fábrica-de-materiais-pbr-de-papel-srclibpapertexturests)
4. [Construtores de Geometria Cutout (`src/lib/cutoutShapes.ts`)](#4-construtores-de-geometria-cutout-srclibcutoutshapests)
5. [Utilitários Híbridos e Hooks (`src/utils/*` & `src/hooks/*`)](#5-utilitários-híbridos-e-hooks-srcutils--srchooks)
6. [Componentes 3D Canvas (`src/components/canvas/*`)](#6-componentes-3d-canvas-srccomponentscanvas)
7. [Componentes de Interface 2D (`src/components/ui/*`)](#7-componentes-de-interface-2d-srccomponentsui)

---

## 1. Dados Litúrgicos e Layout (`src/data/rosaryData.ts`)

### Tipos Principais

| Tipo / Interface | Definição / Campos Principais | Descrição |
|------------------|-------------------------------|-----------|
| `MysteryKey` | `'gozosos' \| 'luminosos' \| 'dolorosos' \| 'gloriosos'` | Identificador dos quatro conjuntos de Mistérios do Rosário. |
| `PieceKind` | `'cross' \| 'large' \| 'small' \| 'centerpiece'` | Categoria física e visual de cada peça recortada do terço. |
| `BeadVisualState` | `'unprayed' \| 'active' \| 'prayed'` | Estado visual de renderização de uma peça na cena 3D. |
| `MysteryItem` | `{ title: string; meditation: string }` | Título e texto meditativo de um mistério individual (1º ao 5º). |
| `MysterySet` | `{ key, name, days, shortDays, list }` | Metadados e tupla de 5 mistérios de um conjunto litúrgico. |
| `PrayerStep` | `{ stepIndex, pieceId, stageType, badge, sectionLabel, title, subtitle, paragraphs, extraNote, decade, beadInDecade }` | Representa uma das 62 etapas sequenciais da oração e seu vínculo com o modelo 3D (`pieceId`). |
| `RosaryPieceSpec` | `{ id, kind, label, x, y, angle, baseZ, liftZ, focusZoom, focusOffsetY, seed, decade?, beadInDecade? }` | Coordenadas espaciais 2.5D, parâmetros de foco de câmera e semente procedural de uma peça física. |
| `RosaryLayoutData` | `{ pieces, pieceById, loopCurve, pendantCurve, centerpiecePos }` | Estrutura completa do layout espacial das 61 peças e curvas `CatmullRomCurve3` dos cordões. |

### Constantes Exportadas

- **`MYSTERIES`**: `Record<MysteryKey, MysterySet>` — Catálogo completo dos 20 mistérios em português com dias tradicionais.
- **`MYSTERY_ORDER`**: `MysteryKey[]` — Ordem canônica de exibição no seletor (`['gozosos', 'luminosos', 'dolorosos', 'gloriosos']`).
- **`PRAYER_TEXTS`**: Objeto imutável (`as const`) com os textos litúrgicos (`sinalDaCruz`, `creio`, `paiNosso`, `aveMaria`, `gloria`, `fatima`, `agradecimento`, `salveRainha`).
- **`ROSARY_LAYOUT`**: `RosaryLayoutData` — Instância singleton pré-calculada do layout geométrico do terço.

### Funções

#### `getDefaultMysteryKey(date?: Date): MysteryKey`

Seleciona automaticamente o conjunto de Mistérios correspondente ao dia da semana da data informada.

| Parâmetro | Tipo | Obrigatório | Padrão | Descrição |
|-----------|------|-------------|--------|-----------|
| `date` | `Date` | Não | `new Date()` | Data de referência para leitura de `date.getDay()`. |

- **Retorno**: `MysteryKey` (`'gozosos'` Seg/Sáb, `'dolorosos'` Ter/Sex, `'luminosos'` Qui, `'gloriosos'` Qua/Dom).

```ts
import { getDefaultMysteryKey } from '../data/rosaryData';

const hoje = getDefaultMysteryKey(); // ex.: 'dolorosos' em uma sexta-feira
```

---

#### `buildPrayerSteps(mysteryKey?: MysteryKey): PrayerStep[]`

Constrói o array ordenado com as **62 etapas** da oração do Terço para o conjunto de Mistérios escolhido.

| Parâmetro | Tipo | Obrigatório | Padrão | Descrição |
|-----------|------|-------------|--------|-----------|
| `mysteryKey` | `MysteryKey` | Não | `'gozosos'` | Conjunto de Mistérios usado para popular títulos e meditações das 5 dezenas. |

- **Retorno**: `PrayerStep[]` (comprimento fixo de `62` etapas, índices `0` a `61`).

---

#### `buildRosaryLayout(): RosaryLayoutData`

Calcula as coordenadas `(x, y, baseZ)`, ângulos tangenciais e curvas `THREE.CatmullRomCurve3` da coroa e do pendente para todas as **61 peças físicas**.

- **Retorno**: `RosaryLayoutData`.

---

## 2. Store Global Zustand (`src/store/useRosaryStore.ts`)

### Estado (`RosaryStoreState`)

| Propriedade | Tipo | Padrão Inicial | Persistido? | Descrição |
|-------------|------|----------------|-------------|-----------|
| `currentBeadIndex` | `number` | `0` | Sim | Índice da etapa atual da oração (`0` a `61`). |
| `currentMystery` | `MysteryKey` | `getDefaultMysteryKey()` | Sim | Conjunto de Mistérios ativo. |
| `isCompleted` | `boolean` | `false` | Sim | `true` quando o usuário conclui a última etapa (Salve Rainha). |
| `steps` | `PrayerStep[]` | `buildPrayerSteps(...)` | Derivado | Lista das 62 etapas correspondente a `currentMystery`. |
| `cameraMode` | `'focus' \| 'overview'` | `'focus'` | Sim | `'focus'` acompanha de perto a conta ativa; `'overview'` enquadra o terço inteiro. |
| `stopMotion` | `boolean` | `true` | Sim | Quando `true`, quantiza micro-oscilações 3D em `~11 fps`. |
| `soundEnabled` | `boolean` | `false` | Não | Ativa/desativa o sintetizador de áudio de papel (inicia `false` por política de autoplay). |
| `isCardCollapsed` | `boolean` | `false` | Não | Controla se o cartão de texto da oração está recolhido. |
| `hoveredPiece` | `HoveredPieceInfo \| null` | `null` | Não | Dados e coordenadas de tela `(clientX, clientY)` da peça sob o cursor. |

### Ações

| Método | Assinatura | Comportamento |
|--------|------------|---------------|
| `nextBead` | `() => void` | Avança `currentBeadIndex + 1`. Na etapa `61`, o 1º acionamento define `isCompleted = true` e o seguinte reinicia em `0`. |
| `prevBead` | `() => void` | Se `isCompleted` for `true`, retorna para a etapa `61` ativa; caso contrário, decrementa `currentBeadIndex` até `0`. |
| `selectMystery` | `(mystery: MysteryKey) => void` | Troca o conjunto de Mistérios, reconstrói `steps` preservando o índice atual e salva no `localStorage`. |
| `resetRosary` | `() => void` | Volta para a Cruz (`currentBeadIndex: 0`, `isCompleted: false`). |
| `goToBead` | `(index: number) => void` | Salta diretamente para qualquer índice `0..61` (com *clamp* seguro). |
| `goToPiece` | `(pieceId: string) => void` | Localiza a etapa associada ao `pieceId` 3D clicado (resolvendo o Entremeio entre entrada `6` e encerramento `61`). |
| `toggleCameraMode` | `() => void` | Alterna entre `'focus'` e `'overview'`. |
| `toggleStopMotion` | `() => void` | Alterna entre cadência artesanal `11 fps` e fluida `60 fps`. |
| `toggleSound` | `() => void` | Liga ou desliga os efeitos sonoros procedurais. |
| `toggleCard` | `() => void` | Recolhe ou exibe o painel de oração com animação GSAP. |
| `setHoveredPiece` | `(info: HoveredPieceInfo \| null) => void` | Atualiza ou limpa o estado da *tooltip* 2D ao passar o cursor nas peças 3D. |

---

## 3. Fábrica de Materiais PBR de Papel (`src/lib/paperTextures.ts`)

### `mulberry32(seed: number): () => number`

Gerador pseudo-aleatório determinístico de 32 bits que retorna números em `[0, 1)`. Garante que uma conta com mesma `seed` tenha exatamente o mesmo recorte e textura entre sessões.

### `getPaperMaterialFactory(): PaperMaterialFactory`

Inicializa (na primeira chamada) e retorna o singleton `PaperMaterialFactory` contendo texturas base compartilhadas (`bumpMap` e `roughnessMap`) e cache de materiais:

| Membro | Tipo | Descrição |
|--------|------|-----------|
| `getCutoutMaterials(hexColor, options?)` | `(hex: string, opts?: CutoutMaterialOptions) => [MeshStandardMaterial, MeshStandardMaterial]` | Retorna a tupla `[faceMaterial, edgeMaterial]` para `ExtrudeGeometry`. |
| `getBackdropMaterial(hexColor, repeatX?, repeatY?)` | `(hex: string, rx?: number, ry?: number) => MeshStandardMaterial` | Material difuso + relevo para planos amplos de fundo. |
| `brassMaterial` | `THREE.MeshStandardMaterial` | Material metálico dourado envelhecido (`roughness: 0.32`, `metalness: 0.84`) para rebites. |
| `twineMaterial` | `THREE.MeshStandardMaterial` | Material trançado com repetição `28×1` para os tubos de barbante. |
| `inriBoxMaterials` | `THREE.MeshStandardMaterial[]` | Array de 6 materiais para `BoxGeometry`, estampando `"INRI"` na face frontal (`+Z`). |

**Opções de `CutoutMaterialOptions`:**

| Opção | Tipo | Padrão | Descrição |
|-------|------|--------|-----------|
| `hatched` | `boolean` | `false` | Desenha hachuras diagonais estilo lápis de cor / pastel. |
| `woodGrain` | `boolean` | `false` | Desenha veios orgânicos longitudinais (usado na Cruz). |
| `repeat` | `number` | `0.28` | Escala de repetição UV da textura de papel. |
| `bumpScale` | `number` | `0.032` | Intensidade do relevo tátil das fibras. |
| `roughness` | `number` | `0.92` | Rugosidade PBR (acabamento fosco de papel cartão). |
| `emissive` | `string` | `'#000000'` | Cor emissiva para destaque luminoso na peça ativa. |
| `emissiveIntensity` | `number` | `0` | Intensidade do brilho emissivo. |
| `seed` | `number` | `101` | Semente determinística para distribuição de fibras e manchas. |

---

## 4. Construtores de Geometria Cutout (`src/lib/cutoutShapes.ts`)

| Função | Assinatura | Retorno | Uso Principal |
|--------|------------|---------|---------------|
| `createHandCutCircleShape` | `(radius, segments?, seed?, wobble?, aspectY?)` | `THREE.Shape` | Contas Ave-Maria, miolos internos e lua recortada. |
| `createScallopedShape` | `(outerRadius, petals?, depthRatio?, seed?, aspectY?)` | `THREE.Shape` | Rosetas das contas Pai-Nosso, moldura do Entremeio e arbustos. |
| `createStarburstShape` | `(outerRadius, innerRadius, points?, seed?)` | `THREE.Shape` | Halo ativo, estrelas do céu e selo das Ave-Marias rezadas. |
| `createMarianMShape` | `()` | `THREE.Shape` | Monograma `"M"` colado no centro do Entremeio. |
| `createCrossShape` | `(halfW, halfH, topLen, bottomLen, armLen, flare?)` | `THREE.Shape` | Cruz principal e filete dourado interno. |
| `createRollingHillShape` | `(xMin, xMax, yBottom, yTop, seed, amp?)` | `THREE.Shape` | Colinas em camadas do diorama noturno. |
| `createPaperPineShape` | `(scale?, seed?)` | `THREE.Shape` | Pinheiros recortados nas bordas do cenário. |
| `createLeafShape` | `(len)` | `THREE.Shape` | Folhas dos ramos laterais de oliveira. |
| `createExtrudedPaperGeometry` | `(shape, depth?, bevel?)` | `THREE.ExtrudeGeometry` | Extruda qualquer `THREE.Shape` como papel cartão chanfrado. |
| `createBrassBradGeometry` | `(radius?)` | `THREE.BufferGeometry` | Calota esférica achatada dos rebites "bailarina" de latão. |

---

## 5. Utilitários Híbridos e Hooks (`src/utils/*` & `src/hooks/*`)

### `triggerBeadHaptic(kind: PieceKind | 'complete'): Promise<void>`
- **Arquivo**: [`src/utils/haptics.ts`](../src/utils/haptics.ts)
- Aciona `@capacitor/haptics` em plataformas nativas (`ImpactStyle.Light` para `small`, `Medium` para `large`/`centerpiece`, `Heavy` para `cross` e `NotificationType.Success` para `'complete'`) ou `navigator.vibrate` na Web. Nunca lança erro não tratado.

### `useKeepAwake(enabled?: boolean): void`
- **Arquivo**: [`src/utils/useKeepAwake.ts`](../src/utils/useKeepAwake.ts)
- Mantém a tela acesa enquanto `enabled` for `true` (`KeepAwake.keepAwake()` no Capacitor nativo ou `navigator.wakeLock.request('screen')` na Web), readquirindo o bloqueio automaticamente quando o aplicativo retorna ao primeiro plano (`visibilitychange`) e liberando-o na desmontagem.

### `paperSound.playStep(stageType?: PieceKind): void`
- **Arquivo**: [`src/utils/paperSound.ts`](../src/utils/paperSound.ts)
- Sintetiza em tempo real via *Web Audio API* um ruído curto filtrado em *bandpass* (`1450 Hz`, simulando atrito de papel cartão) seguido de um harmônico triangular afinado por peça (`523.25 Hz` Dó5 em `small`, `392.0 Hz` Sol4 em `large`, `440.0 Hz` Lá4 em `centerpiece`, `329.63 Hz` Mi4 em `cross`).

### `usePrayerFeedback(): void`
- **Arquivo**: [`src/hooks/usePrayerFeedback.ts`](../src/hooks/usePrayerFeedback.ts)
- Hook montado uma única vez em `App.tsx` que observa `currentBeadIndex`, `isCompleted` e `soundEnabled` para coordenar `useKeepAwake`, `triggerBeadHaptic` e `paperSound.playStep`.

---

## 6. Componentes 3D Canvas (`src/components/canvas/*`)

### `<RosaryScene />`
- **Arquivo**: [`src/components/canvas/RosaryScene.tsx`](../src/components/canvas/RosaryScene.tsx)
- **Props**: Nenhuma.
- Configura o `<Canvas>` com sombras suaves, mapeamento tonal `ACESFilmicToneMapping`, iluminação de três pontos + holofote móvel (`CameraAndLightRig`), `<Environment>` offline e `<RosaryModel />`.

### `<RosaryModel />`
- **Arquivo**: [`src/components/canvas/RosaryModel.tsx`](../src/components/canvas/RosaryModel.tsx)
- **Props**: Nenhuma (lê `useRosaryStore`).
- Renderiza `<DioramaBackdrop />`, os cordões `TubeGeometry`, o `<ActivePaperHalo />` e mapeia `ROSARY_LAYOUT.pieces` em 61 instâncias de `<Bead />`.

### `<Bead />`
- **Arquivo**: [`src/components/canvas/Bead.tsx`](../src/components/canvas/Bead.tsx)
- **Memoizado**: `React.memo`.
- **Props (`BeadProps`)**:

| Prop | Tipo | Obrigatório | Descrição |
|------|------|-------------|-----------|
| `piece` | `RosaryPieceSpec` | Sim | Especificação geométrica e posicional da peça. |
| `visualState` | `BeadVisualState` | Sim | `'unprayed'`, `'active'` ou `'prayed'`. |
| `stopMotion` | `boolean` | Sim | Ativa quantização temporal de `~11 fps` na oscilação da peça ativa. |

### `<DioramaBackdrop />`
- **Arquivo**: [`src/components/canvas/DioramaBackdrop.tsx`](../src/components/canvas/DioramaBackdrop.tsx)
- **Props**: `{ stopMotion: boolean }`.
- Constrói e anima suavemente a lua hachurada e as 10 estrelas sobre o cenário florestal noturno de papel recortado.

---

## 7. Componentes de Interface 2D (`src/components/ui/*`)

### `<RosaryOverlay />`
- **Arquivo**: [`src/components/ui/RosaryOverlay.tsx`](../src/components/ui/RosaryOverlay.tsx)
- **Props**: Nenhuma.
- Renderiza o cabeçalho com seletor de Mistérios e barra de progresso, os chips de controle (Foco/Geral, Stop-Motion/Fluido, Som, Ocultar Oração), o cartão de oração com fita kraft, a tira clicável das 10 Ave-Marias da dezena atual e gerencia atalhos globais de teclado (`Espaço`, `←`, `→`, `V`, `M`, `H`).

### `<HoverTooltip />`
- **Arquivo**: [`src/components/ui/HoverTooltip.tsx`](../src/components/ui/HoverTooltip.tsx)
- **Props**: Nenhuma.
- Exibe etiqueta de papel posicionada junto ao cursor em telas `md+` quando `hoveredPiece` não é nulo na store.
