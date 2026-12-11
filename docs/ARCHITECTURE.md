# Arquitetura do Sistema e Design Visual 2.5D

Este documento descreve a arquitetura de software, o fluxo reativo de dados, a engenharia gráfica por trás da estética **Paper Cutout (Recorte de Papel 2.5D)** e as decisões arquiteturais (ADRs) do projeto **Terço de Papel**.

---

## 1. Visão Geral da Arquitetura

A aplicação é dividida em quatro camadas desacopladas que se comunicam exclusivamente por meio de uma store reativa central (`useRosaryStore`), evitando acoplamento direto entre o DOM 2D, a cena WebGL/Three.js e as APIs nativas do dispositivo (Capacitor):

```mermaid
flowchart TD
    subgraph Dados["Camada de Dados & Geometria (src/data & src/lib)"]
        RD["rosaryData.ts (62 Etapas + Layout CatmullRomCurve3)"]
        PT["paperTextures.ts (Texturas PBR em Canvas 2D)"]
        CS["cutoutShapes.ts (Shapes Orgânicos + ExtrudeGeometry)"]
    end

    subgraph Estado["Gerenciamento de Estado (src/store)"]
        ZS["useRosaryStore.ts (Zustand + Persistência localStorage)"]
    end

    subgraph UI2D["Camada de Interface 2D (src/components/ui)"]
        RO["RosaryOverlay.tsx (Cartões de Papel + useGSAP)"]
        HT["HoverTooltip.tsx (Etiqueta Flutuante Desktop)"]
    end

    subgraph Cena3D["Camada WebGL / React Three Fiber (src/components/canvas)"]
        RS["RosaryScene.tsx (Canvas + Luzes + Environment Offline)"]
        CR["CameraAndLightRig (Câmera GSAP + Paralaxe + Pinch Zoom)"]
        RM["RosaryModel.tsx (Cordões TubeGeometry + Estado das Peças)"]
        AH["ActivePaperHalo (Resplendor Duplo Animado com GSAP)"]
        DB["DioramaBackdrop.tsx (Céu, Colinas, Lua Hachurada, Pinheiros)"]
        BD["61x Bead.tsx (React.memo + Elevação Z via useGSAP)"]
    end

    subgraph Hibrido["Camada Híbrida Web & Capacitor (src/hooks & src/utils)"]
        PF["usePrayerFeedback.ts"]
        HP["haptics.ts (Capacitor Haptics / Web Vibrate)"]
        KA["useKeepAwake.ts (Capacitor KeepAwake / WakeLock API)"]
        PS["paperSound.ts (Sintetizador Web Audio API)"]
    end

    RD --> ZS
    RD --> RM
    RD --> CR
    PT --> BD
    PT --> DB
    PT --> RM
    CS --> BD
    CS --> DB
    CS --> AH

    UI2D <-->|"Seletores Atômicos & Ações"| ZS
    ZS -->|"Assinatura Granular"| CR
    ZS -->|"Assinatura Granular"| RM
    BD -->|"getState().goToPiece / setHoveredPiece"| ZS
    ZS --> HT

    RS --> CR
    RS --> RM
    RM --> DB
    RM --> AH
    RM --> BD

    ZS --> PF
    PF --> HP
    PF --> KA
    PF --> PS
```

---

## 2. Fluxo de Dados e Ciclo de Atualização (Zero Re-renders Supérfluos)

Um requisito crítico em aplicações **React Three Fiber** é garantir que interações na interface 2D (ou eventos de hover) nunca reconstruam o `<Canvas>` nem re-renderizem malhas 3D desnecessariamente.

```mermaid
sequenceDiagram
    participant U as Usuário
    participant B as Bead.tsx (3D) / RosaryOverlay.tsx (2D)
    participant S as useRosaryStore (Zustand)
    participant M as RosaryModel.tsx
    participant C as CameraAndLightRig (GSAP)
    participant F as usePrayerFeedback

    U->>B: Clica em "Próxima" ou toca em uma conta 3D
    B->>S: nextBead() ou goToPiece(pieceId)
    S->>S: Atualiza currentBeadIndex e persiste no localStorage
    par Atualização seletiva da Cena 3D
        S-->>C: Notifica novo activePiece.id
        C->>C: useGSAP interpola targetX/Y, zoom e focusLamp
        S-->>M: Recalcula activePiece e prayedSet (useMemo)
        M->>B: Re-renderiza APENAS as 2 contas cujo visualState mudou (React.memo)
        B->>B: useGSAP eleva nova conta em Z (back.out) e recolhe a anterior
    and Atualização da UI 2D
        S-->>B: RosaryOverlay recebe novo step
        B->>B: useGSAP anima entrada dos parágrafos e pulsa badge
    and Feedback Sensorial Híbrido
        S-->>F: Detecta mudança em currentBeadIndex
        F->>F: triggerBeadHaptic(stageType) + paperSound.playStep(stageType)
    end
```

---

## 3. Anatomia Visual do Efeito "Paper Cutout" (2.5D)

O efeito de **colagem artesanal de papel recortado** não utiliza shaders proprietários pesados nem texturas externas: ele nasce da combinação de **estratificação física no eixo `Z`**, **espessura de borda bicolor** e **iluminação rasante**.

### 3.1. Estratificação de Camadas no Eixo `Z`

Todas as peças vivem paralelamente ao plano `XY`, empilhadas em cotas `Z` reais para que cada folha projete sombra sobre as camadas inferiores:

| Camada | Cota `Z` (Unidades Three.js) | Elementos |
|--------|------------------------------|-----------|
| **Fundo do Diorama** | `0.00` | Folha base de papel cartão azul-noturno (`#1b2e47`) recebendo sombras |
| **Colinas Distantes & Próximas** | `0.04` – `0.10` | Recortes ondulados em azul-petróleo e verde-musgo |
| **Céu & Moldura Vegetal** | `0.10` – `0.24` | Estrelas, pinheiros laterais, lua amarela hachurada (`0.16`), ramos e arbustos |
| **Cordão de Barbante** | `0.28` | `TubeGeometry` do pendente e da coroa com textura trançada |
| **Peças em Repouso (`unprayed`)** | `0.36` – `0.44` | Ave-Marias (`0.36`), Pai-Nossos (`0.40`), Cruz (`0.42`), Entremeio (`0.44`) |
| **Peças Já Rezadas (`prayed`)** | `baseZ + 0.06` | Leve relevo permanente + selo de estrela colado (`+0.07` local) |
| **Peça em Hover (Mouse)** | `baseZ + 0.26` | Resposta tátil imediata sob o ponteiro (`scale: 1.12`) |
| **Halo da Peça Ativa** | `activeZ - 0.14` | Resplendor duplo giratório posicionado imediatamente atrás da peça em foco |
| **Peça Ativa (`active`)** | `baseZ + liftZ` (`0.98` – `1.22`) | Salto dramático acima do tabuleiro, afastando a sombra projetada |

### 3.2. Borda Fibrosa Bicolor (`ExtrudeGeometry`)

No Three.js, `THREE.ExtrudeGeometry` gera automaticamente dois grupos de faces:
- **Grupo `0` (Tampas frontal e traseira)**: Recebe `faceMaterial` — textura difusa gerada em `<canvas>` com manchas de polpa, microfibras curvas, ruído fino e hachuras opcionais de lápis de cor, somada a `bumpMap` e `roughnessMap`.
- **Grupo `1` (Laterais extrudadas e chanfro/bevel)**: Recebe `edgeMaterial` — cor interpolada em `56%` rumo ao creme claro (`#f4ecdc`) com `bumpScale` ampliado em `1.4x`, reproduzindo exatamente o miolo claro visível quando cortamos papel colorido espesso com tesoura.

### 3.3. Iluminação Rasante (*Raking Light*)

Em [`RosaryScene.tsx`](../src/components/canvas/RosaryScene.tsx), a luz direcional principal (`#fff4dc`, intensidade `2.1`) fica posicionada em `[-7.5, 9.2, 13.5]` (superior-esquerda). Quando uma conta salta de `z = 0.36` para `z = 0.98`, sua sombra suave (`PCFSoftShadowMap`, `2048×2048`, `radius = 2.6`) desloca-se visivelmente para baixo e para a direita sobre o papel de fundo, comunicando altura tridimensional mesmo com formas frontais 2D.

---

## 4. Topologia Litúrgica (62 Etapas) vs. Topologia Física (61 Peças)

O Santo Terço possui **61 peças físicas**, mas o roteiro completo de oração percorre **62 etapas** porque o **Entremeio (`centerpiece`)** é visitado duas vezes:

| Intervalo de `stepIndex` | Quantidade | `pieceId` Físico | Etapa Litúrgica |
|--------------------------|------------|------------------|-----------------|
| `0` | 1 | `cross` | Sinal da Cruz & Creio |
| `1` | 1 | `pendant-large-1` | Pai-Nosso inicial (intenções da Igreja) |
| `2` .. `4` | 3 | `pendant-small-1..3` | 3 Ave-Marias (Fé, Esperança, Caridade) + Glória |
| `5` | 1 | `pendant-large-2` | Anúncio do 1º Mistério & Pai-Nosso |
| `6` | 1 | `centerpiece` | Entrada na Coroa (Medalha do Entremeio) |
| `7` .. `16` | 10 | `decade-1-bead-1..10` | 10 Ave-Marias da 1ª Dezena + Glória & Fátima |
| `17` .. `60` | 44 | `loop-large-2..5` + `decade-2..5-bead-1..10` | 2ª à 5ª Dezena (1 Pai-Nosso + 10 Ave-Marias cada) |
| `61` | 1 | `centerpiece` | Retorno ao Entremeio: Agradecimentos & Salve Rainha |

Ao clicar diretamente no Entremeio em 3D (`goToPiece('centerpiece')`), a store verifica inteligentemente o progresso atual: se o usuário já estiver na reta final da coroa (`currentBeadIndex >= 50`), salta para o encerramento (`61`); caso contrário, leva à entrada da coroa (`6`).

---

## 5. Registro de Decisões de Arquitetura (ADRs)

### ADR-01: Texturas e Geometrias 100% Procedurais em Runtime
- **Contexto**: Carregar dezenas de texturas PNG de papel de alta resolução e modelos `.glb` aumentaria o peso do APK/IPA e introduziria telas de carregamento longas na Web.
- **Decisão**: Gerar mapas PBR (`map`, `bumpMap`, `roughnessMap`) em `<canvas>` 2D via PRNG determinístico (`mulberry32`) e extrudar `THREE.Shape` parametrizados, cacheando os materiais em um singleton (`getPaperMaterialFactory`).
- **Consequência**: Zero requisições externas de assets 3D, pacote leve, variação orgânica única por conta (via `seed`) e funcionamento offline imediato.

### ADR-02: `<Environment>` Procedural com `<Lightformer>` em vez de Presets HDRI
- **Contexto**: Os rebites metálicos de latão (`metalness: 0.84`) precisam de um mapa de ambiente PBR para refletir brilho realista. Contudo, `<Environment preset="sunset" />` do `@react-three/drei` busca arquivos `.hdr` em CDNs externos em tempo de execução, o que falha quando o aplicativo Capacitor abre sem conexão à internet.
- **Decisão**: Compor `<Environment resolution={64}>` internamente com dois `<Lightformer>` procedurais.
- **Consequência**: Reflexos metálicos autênticos nos rebites de latão com **100% de confiabilidade offline**.

### ADR-03: Proxy Numérico Intermediário entre `useGSAP` e `useFrame`
- **Contexto**: Cada conta ativa precisa simultaneamente de (a) transições elásticas disparadas por eventos (`back.out` ao ativar/desativar via GSAP) e (b) oscilação contínua de flutuação quantizada em `11 fps` para o modo *Stop-Motion* dentro do loop `useFrame`. Mutar `group.position.z` diretamente nos dois lugares causaria disputa entre o ticker do GSAP e o loop do R3F.
- **Decisão**: O `useGSAP` interpola exclusivamente um objeto mutável `animProxy.current` (`{ z, scale, activeMix, starScale }`), enquanto o `useFrame` lê esse proxy e soma o deslocamento senoidal quantizado para escrever no `THREE.Group`.
- **Consequência**: Transições GSAP perfeitamente suaves combinadas com micro-animações *Stop-Motion* livres de *jitter* ou conflito de estado.

### ADR-04: Isolamento Híbrido Web / Nativo para Haptics e Wake Lock
- **Contexto**: As APIs nativas do Capacitor lançam exceções ou não existem em determinados navegadores desktop/mobile Web, enquanto `navigator.vibrate` não existe no iOS Safari.
- **Decisão**: Encapsular detecção de plataforma (`Capacitor.isNativePlatform()`) em utilitários dedicados ([`haptics.ts`](../src/utils/haptics.ts) e [`useKeepAwake.ts`](../src/utils/useKeepAwake.ts)) acionados por um único hook orquestrador ([`usePrayerFeedback.ts`](../src/hooks/usePrayerFeedback.ts)).
- **Consequência**: Componentes visuais permanecem agnósticos de plataforma e falhas de permissão do navegador são tratadas silenciosamente sem interromper a oração.
