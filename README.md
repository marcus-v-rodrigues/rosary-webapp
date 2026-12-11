# Terço de Papel — Animação Interativa 3D em Estilo Cutout

Aplicação interativa 3D do **Santo Terço** construída com **React 18, TypeScript, React Three Fiber (Three.js), GSAP, Zustand e Tailwind CSS**, desenhada na estética artesanal de **papel recortado e colado (Paper Cutout / Diorama 2.5D)** e preparada para distribuição tanto na **Web** quanto como aplicativo nativo **Android e iOS via Capacitor**.

![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=0b1929)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?logo=typescript&logoColor=white)
![Three.js / R3F](https://img.shields.io/badge/Three.js_%2F_R3F-0.170_%2F_8.17-000000?logo=threedotjs&logoColor=white)
![GSAP](https://img.shields.io/badge/GSAP-3.12-88CE02?logo=greensock&logoColor=0b1929)
![Capacitor](https://img.shields.io/badge/Capacitor-7.0-119EFF?logo=capacitor&logoColor=white)

---

## Por que este projeto existe?

Guias digitais do Terço costumam ser listas estáticas de texto onde é fácil perder em qual Ave-Maria ou dezena você está. O **Terço de Papel** une orientação litúrgica completa (62 etapas) a uma representação visual tátil inspirada em **teatros de papel e animações stop-motion artesanais**: cada conta, a Cruz e o Entremeio parecem recortados à tesoura em papel cartão fibroso, presos por pequenos rebites de latão, saltando fisicamente no eixo `Z` e projetando sombras suaves quando estão em foco na oração.

## Funcionalidades Principais

- **Estética Paper Cutout 100% Procedural (Zero Assets Externos)**:
  - Geometrias extrudadas (`THREE.ExtrudeGeometry`) com contornos orgânicos e par de materiais `[faceMaterial, edgeMaterial]` que simula o miolo claro do papel cartão nas bordas cortadas.
  - Texturas PBR geradas em `<canvas>` (`bumpMap` de polpa/fibras, `roughnessMap` fosco, hachuras estilo lápis de cor, veios amadeirados a lápis na Cruz, barbante trançado e placa `"INRI"`).
  - Rebites metálicos ("bailarinas" de latão) com reflexos offline via `<Environment>` + `<Lightformer>`.
- **Animações 3D e 2D com GSAP (`useGSAP`)**:
  - Transição suave de câmera e holofote acompanhando a peça ativa (Cruz → Pendente → Entremeio → 5 Dezenas → Salve Rainha).
  - Elevação dramática em `Z` (`back.out`) da peça atual, descolando sua sombra sobre o diorama de fundo enquanto um halo duplo de papel recortado desabrocha atrás dela, com micro-oscilações fluidas (60 fps).
- **Liturgia Completa e Contextualizada**:
  - Seleção automática dos **Mistérios do dia da semana** (Gozosos, Luminosos, Dolorosos ou Gloriosos), com opção de troca manual a qualquer momento.
  - Navegação livre: avance sequencialmente, clique diretamente em qualquer conta/cruz/entremeio em 3D ou use a tira interativa das 10 contas da dezena atual.
- **Experiência Híbrida Web & Mobile (Capacitor)**:
  - **Feedback Tátil (`@capacitor/haptics`)**: intensidades distintas para Ave-Marias, Pai-Nossos, Cruz e conclusão do Terço, com fallback seguro para `navigator.vibrate` na Web.
  - **Tela Sempre Ativa (`@capacitor-community/keep-awake`)**: impede que a tela apague durante a meditação, com fallback para a *Screen Wake Lock API* no navegador.
  - **Áudio Tátil Procedural**: sintetizador em *Web Audio API* que combina o sussurro de papel cartão com uma nota acústica suave para cada tipo de peça.
  - **Persistência Automática**: salva o progresso e preferências em `localStorage` para retomar a oração de onde parou.

---

## Início Rápido (Quick Start)

### Pré-requisitos

- **Node.js** `>= 18.18` (recomendado LTS 20+ ou superior)
- **npm** `>= 9.0`
- Navegador com suporte a **WebGL 2**
- *(Opcional, apenas para build mobile nativo)*: **JDK 21** + **Android SDK 35** / **Android Studio** (Android) e/ou **Xcode 15+** (iOS no macOS)

### Instalação

```bash
# 1. Instale as dependências do projeto
npm install

# 2. Inicie o servidor de desenvolvimento Vite com Hot Module Replacement (HMR)
npm run dev
```

Abra o endereço exibido no terminal (por padrão `http://localhost:5173`).

### Build de Produção e Pré-visualização

```bash
# Executa checagem estrita de tipos (tsc -b) e gera o bundle otimizado em ./dist
npm run build

# Serve localmente o bundle de produção para validação
npm run preview
```

### Gerando o APK (Android)

O projeto já possui a pasta nativa [`android/`](./android/) configurada com Capacitor 7 (**JDK 21** e **Android SDK 35**). Para gerar o APK instalável pelo terminal:

```bash
# 1. Gere o bundle Web atualizado e sincronize com o projeto Android
npm run build
npm run cap:sync

# 2. Compile o APK de Debug via Gradle Wrapper (use gradlew.bat no Windows)
cd android
./gradlew assembleDebug
```

O arquivo instalável será gerado em:
`android/app/build/outputs/apk/debug/app-debug.apk`

> Para instalar direto em um celular conectado via USB (`adb install -r android/app/build/outputs/apk/debug/app-debug.apk`) ou gerar um **APK de Release assinado** (via CLI ou Android Studio), consulte o passo a passo completo em **[`docs/MOBILE_AND_CONTRIBUTING.md`](./docs/MOBILE_AND_CONTRIBUTING.md#22-como-gerar-o-apk-android)**.

---

## Controles e Interação

| Ação | Mouse / Touch (Web & Mobile) | Atalho de Teclado |
|------|------------------------------|-------------------|
| **Avançar etapa** | Botão `Próxima →` | `Espaço` ou `→` |
| **Voltar etapa** | Botão `← Anterior` | `←` |
| **Saltar para uma peça** | Clique / Toque direto na conta, Cruz ou Entremeio 3D | — |
| **Saltar dentro da dezena** | Clique / Toque nas 10 mini-contas do cartão de oração | — |
| **Alternar Câmera (Foco / Geral)** | Opção `Enquadramento` (`Foco` / `Terço Inteiro`) | `V` |
| **Mostrar / Ocultar cartão** | Chip `Ocultar Oração` / `Mostrar Oração` | `H` |
| **Arrastar câmera (Pan)** | Arrastar a tela com 1 ou 2 dedos (Mobile) ou com o mouse | — |
| **Zoom da câmera** | Gesto de pinça (*pinch*) com 2 dedos ou roda do mouse (*scroll*) | — |
| **Resetar posição da câmera** | Duplo toque (*double-tap*) ou duplo clique fora do terço | — |
| **Paralaxe do diorama** | Mover cursor sobre o cenário (Desktop) | — |

---

## Documentação Técnica Detalhada

Para manter este README objetivo, a documentação profunda de engenharia está organizada na pasta [`docs/`](./docs/):

- **[Arquitetura e Design Visual 2.5D (`docs/ARCHITECTURE.md`)](./docs/ARCHITECTURE.md)** — Diagramas Mermaid de componentes e fluxo de dados, anatomia das camadas `Z` do efeito Paper Cutout, mapeamento entre as 62 etapas litúrgicas e 61 peças geométricas, e decisões de arquitetura (ADRs).
- **[Referência Completa de API (`docs/API_REFERENCE.md`)](./docs/API_REFERENCE.md)** — Assinaturas, tabelas de propriedades, tipos TypeScript, ações da store Zustand, geradores procedurais de texturas/shapes e contratos dos componentes React / R3F com exemplos de uso.
- **[Guia Mobile (Capacitor) e Contribuição (`docs/MOBILE_AND_CONTRIBUTING.md`)](./docs/MOBILE_AND_CONTRIBUTING.md)** — Passo a passo de empacotamento Android/iOS, configuração de permissões nativas, guia de customização visual/litúrgica e boas práticas de performance WebGL.

---

## Uso Básico e Exemplos Rápidos

### Consumindo o estado da oração sem re-renderizações desnecessárias

Sempre utilize **seletores atômicos** ao ler `useRosaryStore` dentro de componentes React ou R3F:

```tsx
import { useRosaryStore } from './store/useRosaryStore';

export function ProgressoCompacto() {
  // Re-renderiza apenas quando currentBeadIndex ou steps mudam
  const currentBeadIndex = useRosaryStore((s) => s.currentBeadIndex);
  const totalSteps = useRosaryStore((s) => s.steps.length);
  const nextBead = useRosaryStore((s) => s.nextBead);

  return (
    <button onClick={nextBead}>
      Etapa {currentBeadIndex + 1} de {totalSteps}
    </button>
  );
}
```

### Disparando ações imperativas em eventos 3D (Three.js / R3F)

Dentro de *handlers* de malhas 3D (`onClick`, `onPointerOver`), acesse `useRosaryStore.getState()` diretamente para evitar recriar closures a cada mudança de estado:

```tsx
import type { ThreeEvent } from '@react-three/fiber';
import { useRosaryStore } from './store/useRosaryStore';

function handleMeshClick(e: ThreeEvent<MouseEvent>, pieceId: string) {
  e.stopPropagation();
  useRosaryStore.getState().goToPiece(pieceId);
}
```

---

## Configuração

| Arquivo / Chave | Finalidade |
|-----------------|-----------|
| [`capacitor.config.ts`](./capacitor.config.ts) | Define `appId` (`com.santo.terco.cutout`), `appName` (`Terço de Papel`), `webDir` (`dist`) e `backgroundColor` (`#152336`). |
| [`tailwind.config.js`](./tailwind.config.js) | Tokens de cor da paleta artesanal (`paper`, `ink`, `navy`, `ochre`, `terracotta`, `sage`, `brass`), fontes (`Cormorant Garamond` e `Nunito`) e sombras `cutout`. |
| [`vite.config.ts`](./vite.config.ts) | Configuração de build Vite + plugin React. |
| `localStorage['terco-de-papel-state-v2']` | Armazena JSON com `{ currentMystery, currentBeadIndex, isCompleted, cameraMode, soundEnabled }`. |

---

## Solução de Problemas (Troubleshooting)

- **O som não toca ao carregar a página sem interação**: Por política de *autoplay* dos navegadores modernos, o `AudioContext` é iniciado/retomado automaticamente no primeiro gesto do usuário (como avançar ou clicar em uma conta). O som vem **ligado por padrão** e pode ser desativado a qualquer momento no menu `Opções`.
- **A vibração não ocorre no iPhone via Safari Web**: O iOS Safari não implementa `navigator.vibrate`. Quando empacotado via **Capacitor iOS**, o utilitário [`triggerBeadHaptic`](./src/utils/haptics.ts) detecta `Capacitor.isNativePlatform()` automaticamente e aciona o *Taptic Engine* nativo via `@capacitor/haptics`.
- **Queda de FPS em celulares antigos**: O `<Canvas>` limita automaticamente a densidade de pixels a `dpr={[1, 2]}` e reutiliza texturas PBR cacheadas via singleton em [`paperTextures.ts`](./src/lib/paperTextures.ts). Caso necessário para GPUs muito restritas, reduza a resolução do mapa de sombra em [`RosaryScene.tsx`](./src/components/canvas/RosaryScene.tsx) de `2048` para `1024`.

---

## Scripts Disponíveis

| Script | Comando | Descrição |
|--------|---------|-----------|
| `npm run dev` | `vite` | Inicia ambiente de desenvolvimento com HMR. |
| `npm run build` | `tsc -b && vite build` | Valida tipos TypeScript e gera build otimizado em `dist/`. |
| `npm run preview` | `vite preview` | Inicia servidor HTTP estático servindo a pasta `dist/`. |
| `npm run cap:sync` | `cap sync` | Copia `dist/` para os projetos nativos Android/iOS e sincroniza plugins Capacitor. |

---

## Licença

Uso pessoal e educacional. Sinta-se livre para adaptar as orações, cores e materiais para projetos devocionais e estudos de computação gráfica na Web.
