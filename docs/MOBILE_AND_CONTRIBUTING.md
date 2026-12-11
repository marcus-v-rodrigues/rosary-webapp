# Guia de Desenvolvimento, Customização e Deploy Mobile (Capacitor)

Este guia cobre a preparação do ambiente de desenvolvimento, o fluxo completo para empacotar o **Terço de Papel** como aplicativo nativo **Android** e **iOS** com Capacitor 7, instruções práticas de customização estética/litúrgica e diretrizes de performance para WebGL/React Three Fiber.

---

## 1. Ambiente de Desenvolvimento Local

1. Clone ou abra o diretório do projeto e instale as dependências:
   ```bash
   npm install
   ```
2. Inicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```
3. Para testar no navegador do celular na mesma rede Wi-Fi (útil para validar *touch*, *pinch-to-zoom* e layout responsivo antes de gerar o APK/IPA):
   ```bash
   npx vite --host
   ```

---

## 2. Empacotamento Mobile Nativo com Capacitor

O projeto já inclui [`capacitor.config.ts`](../capacitor.config.ts) pré-configurado e os plugins nativos `@capacitor/haptics` e `@capacitor-community/keep-awake`.

### 2.1. Adicionando as Plataformas Android e iOS

Instale os pacotes de plataforma correspondentes ao alvo desejado:

```bash
npm install @capacitor/android @capacitor/ios
```

Gere o primeiro build de produção Web (`dist/`) e inicialize os projetos nativos:

```bash
npm run build
npx cap add android
npx cap add ios
```

Sempre que alterar código em `src/`, compile e sincronize com os projetos nativos:

```bash
npm run build
npm run cap:sync
```

### 2.2. Configurações Recomendadas no Android

1. Abra o projeto nativo no Android Studio:
   ```bash
   npx cap open android
   ```
2. **Permissão de Vibração**: O plugin `@capacitor/haptics` já declara a permissão `VIBRATE` em seu manifesto, mas verifique se `android/app/src/main/AndroidManifest.xml` contém:
   ```xml
   <uses-permission android:name="android.permission.VIBRATE" />
   ```
3. **Aceleração de Hardware WebView**: Certifique-se de que `android:hardwareAccelerated="true"` está ativo na tag `<application>` (padrão do template Capacitor), garantindo 60 fps na renderização Three.js.

### 2.3. Configurações Recomendadas no iOS

1. Em um Mac com Xcode instalado, abra o workspace iOS:
   ```bash
   npx cap open ios
   ```
2. **Safe Area e Notch**: O [`index.html`](../index.html) já inclui `viewport-fit=cover` e [`src/index.css`](../src/index.css) aplica `.safe-top` e `.safe-bottom` com `env(safe-area-inset-top)` e `env(safe-area-inset-bottom)`, evitando sobreposição com a *Dynamic Island* e a barra inferior do iOS.
3. **Cor de Fundo da WebView**: Definida em [`capacitor.config.ts`](../capacitor.config.ts) como `backgroundColor: '#152336'` (azul-noturno do diorama), eliminando flashes brancos na abertura ou rotação de tela.

---

## 3. Como Customizar o Projeto

### 3.1. Alterando Cores e Texturas do Papel

- **Paleta da UI 2D**: Edite os tokens em [`tailwind.config.js`](../tailwind.config.js) (`paper`, `navy`, `ochre`, `terracotta`, `sage`, `brass`) e o gradiente de textura `.paper-card` em [`src/index.css`](../src/index.css).
- **Cores das Contas 3D**: No bloco `useMemo` de materiais em [`src/components/canvas/Bead.tsx`](../src/components/canvas/Bead.tsx), ajuste as chamadas a `factory.getCutoutMaterials(hexColor, options)`:
  - `hatched: true` adiciona traços diagonais simulando lápis de cor / giz pastel.
  - `woodGrain: true` adiciona veios verticais desenhados a lápis (usado na Cruz).
  - `emissive` + `emissiveIntensity` controla o brilho quente interno da peça ativa.

### 3.2. Ajustando o Formato ou Espaçamento do Terço

Toda a geometria do cordão e o posicionamento das 61 peças residem em `buildRosaryLayout()` dentro de [`src/data/rosaryData.ts`](../src/data/rosaryData.ts):

- **`loopControlPoints`**: Array de `THREE.Vector3` que define a silhueta em gota da coroa. Ao mover pontos de controle, tanto o tubo de barbante (`TubeGeometry`) quanto as 54 contas da coroa acompanham automaticamente a nova curva `CatmullRomCurve3`.
- **Pesos de espaçamento (`cursor`)**:
  - `1.02` entre Ave-Marias da mesma dezena (agrupadas visualmente).
  - `0.95 + 0.90` antes e `1.85` depois das contas grandes separadoras de Pai-Nosso.
- **Elevação `liftZ`**: Controla o quanto cada tipo de peça "descola" do papel de fundo quando está ativa (`0.76` na Cruz, `0.78` no Entremeio, `0.62–0.66` nas contas).

### 3.3. Adicionando Orações, Jaculatórias ou Idiomas

Em [`src/data/rosaryData.ts`](../src/data/rosaryData.ts):

1. Edite `PRAYER_TEXTS` para ajustar traduções ou incluir novas orações finais.
2. Em `buildPrayerSteps(mysteryKey)`, cada objeto `PrayerStep` aceita múltiplos parágrafos em `paragraphs: string[]` e uma nota destacada opcional em `extraNote`.
3. Se adicionar uma nova etapa que reutiliza uma peça física existente (como a Salve Rainha reutiliza `'centerpiece'`), basta apontar `pieceId` para o `id` correspondente em `ROSARY_LAYOUT.pieceById`.

---

## 4. Diretrizes de Qualidade e Performance (Boas Práticas)

Ao contribuir com novos recursos na cena 3D ou na UI, preserve os quatro invariantes de performance do projeto:

> [!IMPORTANT]
> **1. Descarte explícito de geometrias WebGL**: Toda `BufferGeometry` ou `ExtrudeGeometry` instanciada via `useMemo` deve ser descartada com `.dispose()` no cleanup de um `useEffect` ao desmontar o componente (veja o padrão `track()` em [`Bead.tsx`](../src/components/canvas/Bead.tsx) e [`DioramaBackdrop.tsx`](../src/components/canvas/DioramaBackdrop.tsx)).

1. **Nunca gere novas `CanvasTexture` a cada render**: Utilize sempre o singleton `getPaperMaterialFactory()` de [`src/lib/paperTextures.ts`](../src/lib/paperTextures.ts), que cacheia pares `[faceMat, edgeMat]` por chave determinística.
2. **Mantenha animações imperativas dentro de `useGSAP`**: Use o hook `useGSAP` (com `dependencies` e `scope`) para que tweens sejam automaticamente revertidos e limpos na desmontagem. Quando combinar tweens GSAP com oscilações contínuas em `useFrame`, anime um objeto `useRef` intermediário (`animProxy`) com GSAP e aplique a soma final ao `THREE.Group` dentro de `useFrame`.
3. **Seletores granulares no Zustand**: Nunca chame `const store = useRosaryStore()` sem seletor em componentes React; selecione apenas a fatia necessária (`useRosaryStore((s) => s.currentBeadIndex)`) para evitar re-renderizações em cascata na árvore R3F.
4. **Assets 100% Offline-First**: Não utilize presets do `<Environment preset="..." />` que baixam arquivos `.hdr` da internet em tempo de execução — mantenha `<Lightformer />` procedurais ou arquivos empacotados localmente para garantir funcionamento offline no Capacitor.

---

## 5. Checklist Antes de Abrir um Pull Request

- [ ] `npm run build` executa sem nenhum erro ou aviso de TypeScript (`strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`).
- [ ] Novas geometrias Three.js possuem `.dispose()` no `useEffect` de desmontagem.
- [ ] Testado tanto em proporção **Desktop Widescreen (16:9)** quanto **Mobile Retrato (9:19.5)** nos modos de câmera **Foco** e **Terço Inteiro**.
- [ ] Elementos interativos sobrepostos ao `<Canvas>` possuem `pointer-events-auto`, mantendo `pointer-events-none` nos containers vazios para não bloquear cliques/toques nas contas 3D.
