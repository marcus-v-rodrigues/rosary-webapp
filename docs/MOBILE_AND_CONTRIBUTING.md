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

O projeto já inclui [`capacitor.config.ts`](../capacitor.config.ts), a plataforma Android inicializada em [`android/`](../android/) e os plugins nativos `@capacitor/haptics` e `@capacitor-community/keep-awake`.

### 2.1. Pré-requisitos para Build Android

- **Java JDK 21** (`JavaVersion.VERSION_21` exigido pelo Capacitor 7 — verifique com `java -version`).
- **Android SDK** com **API 35** (`compileSdkVersion = 35`, `minSdkVersion = 23`), **Android SDK Build-Tools 35+** e variável de ambiente `ANDROID_HOME` configurada (ou caminho `sdk.dir=...` definido em `android/local.properties`).
- *(Opcional)* **Android Studio Ladybug (2024.2+)** ou superior — já inclui o JDK 21 embutido (`jbr`) e gerencia o Android SDK automaticamente.

> [!NOTE]
> A pasta `android/` já faz parte do repositório. Você **não** precisa rodar `npx cap add android` (use apenas se quiser recriar o projeto Android do zero ou `npm install @capacitor/ios && npx cap add ios` para adicionar iOS em um Mac).

Sempre que alterar código em `src/`, gere o bundle Web e sincronize os assets e plugins com o projeto nativo:

```bash
npm run build
npm run cap:sync
```

---

### 2.2. Como Gerar o APK (Android)

#### Opção A: Gerar APK de Debug via Terminal (mais rápido para testar no celular)

O APK de *debug* já vem assinado automaticamente com a chave de depuração do Android SDK e pode ser instalado diretamente em qualquer celular Android:

```bash
# 1. Na raiz do projeto, compile o app Web e sincronize com o Android
npm run build
npm run cap:sync

# 2. Entre na pasta android e execute o Gradle Wrapper
cd android
./gradlew assembleDebug
```

*(No Windows PowerShell/CMD, substitua `./gradlew` por `.\gradlew.bat`.)*

- **Local do APK gerado**:
  ```text
  android/app/build/outputs/apk/debug/app-debug.apk
  ```
- **Instalar via USB com `adb`** (com *Depuração USB* ativada no aparelho):
  ```bash
  adb install -r app/build/outputs/apk/debug/app-debug.apk
  ```

  Ou envie o arquivo `app-debug.apk` para o celular e abra-o pelo gerenciador de arquivos (permitindo a instalação de fontes desconhecidas quando solicitado).

---

#### Opção B: Gerar APK de Release Assinado (para distribuição)

Um APK de *release* (`assembleRelease`) precisa ser assinado com uma chave própria (*keystore*) para que o Android permita sua instalação.

##### Via Android Studio (Interface Gráfica)

1. Sincronize e abra o projeto no Android Studio:
   ```bash
   npm run build
   npm run cap:sync
   npx cap open android
   ```
2. Aguarde a conclusão do *Gradle Sync*.
3. No menu superior, acesse **Build → Generate Signed Bundle / APK...**.
4. Selecione **APK** e clique em **Next**.
5. Clique em **Create new...** (para criar sua `.jks` na primeira vez) ou **Choose existing...** para selecionar uma keystore já existente, preencha senhas e *alias*, e avance (**Next**).
6. Selecione a variante **release** e clique em **Create**.
7. O APK assinado final estará em:
   ```text
   android/app/release/app-release.apk
   ```

   *(Para gerar apenas o APK de debug pelo Android Studio, use **Build → Build Bundle(s) / APK(s) → Build APK(s)**.)*

##### Via Terminal (Linha de Comando)

1. **Crie uma keystore** (necessário apenas uma única vez; guarde o arquivo `.jks` e a senha em local seguro e fora do Git):
   ```bash
   keytool -genkeypair -v \
     -keystore terco-release-key.jks \
     -keyalg RSA \
     -keysize 2048 \
     -validity 10000 \
     -alias terco
   ```
2. **Compile o APK de release**:
   ```bash
   npm run build
   npm run cap:sync
   cd android
   ./gradlew assembleRelease
   ```

   Isso gera o pacote não assinado em `android/app/build/outputs/apk/release/app-release-unsigned.apk`.
3. **Alinhe e assine o APK** usando as ferramentas do `ANDROID_HOME/build-tools/<versão>/`:
   ```bash
   # Alinhamento de bytes (zipalign)
   $ANDROID_HOME/build-tools/35.0.0/zipalign -v -p 4 \
     app/build/outputs/apk/release/app-release-unsigned.apk \
     app/build/outputs/apk/release/app-release-aligned.apk

   # Assinatura criptográfica v2/v3 (apksigner)
   $ANDROID_HOME/build-tools/35.0.0/apksigner sign \
     --ks ../terco-release-key.jks \
     --ks-key-alias terco \
     --out app/build/outputs/apk/release/terco-de-papel.apk \
     app/build/outputs/apk/release/app-release-aligned.apk
   ```

   O arquivo final pronto para distribuição será `android/app/build/outputs/apk/release/terco-de-papel.apk`.

---

### 2.3. Verificações Nativas no Android

1. **Permissão de Vibração**: O plugin `@capacitor/haptics` já declara a permissão `VIBRATE` em seu manifesto, mas caso customize o manifesto verifique se `android/app/src/main/AndroidManifest.xml` mantém:
   ```xml
   <uses-permission android:name="android.permission.VIBRATE" />
   ```
2. **Aceleração de Hardware WebView**: Mantenha `android:hardwareAccelerated="true"` ativo na tag `<application>` (padrão do projeto Capacitor), garantindo 60 fps na renderização Three.js.
3. **Erro de versão do Java (`Unsupported class file major version` ou `invalid source release: 21`)**: Se o seu terminal estiver apontando para Java 17 ou inferior, aponte `JAVA_HOME` para o JDK 21 (por exemplo, o JBR do próprio Android Studio: `export JAVA_HOME="/caminho/para/android-studio/jbr"` no Linux).

### 2.4. Configurações Recomendadas no iOS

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
