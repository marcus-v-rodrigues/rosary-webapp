import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ROSARY_LAYOUT } from '../../data/rosaryData';
import { CROSS_CENTER_Y } from '../../lib/cutoutShapes';
import { useRosaryStore } from '../../store/useRosaryStore';
import { setCanvasGestureDragging } from '../../utils/canvasGesture';
import { RosaryModel } from './RosaryModel';

gsap.registerPlugin(useGSAP);

const MIN_CAMERA_DEPTH = 2.6;
const MAX_CAMERA_DEPTH = 68.0;
const PAN_WORLD_LIMIT_X = 12.0;
const PAN_WORLD_MIN_Y = -16.0;
const PAN_WORLD_MAX_Y = 12.0;
const TAN_HALF_FOV = Math.tan(THREE.MathUtils.degToRad(20)); // fov = 40°

/**
 * Controlador interno de câmera e holofote de foco usando GSAP (`useGSAP`):
 * - Anima suavemente a transição de câmera entre cada conta, Cruz e Entremeio
 * - Adapta o enquadramento entre Desktop Widescreen e Mobile Retrato
 * - Suporta arraste (pan 1:1), zoom de pinça com ponto focal (Mobile) e roda do mouse (Web)
 * - Duplo toque (double-tap / double-click) fora do terço retorna à orientação inicial da câmera
 * - Adiciona paralaxe sutil de diorama ao mover o mouse
 */
const CameraAndLightRig: React.FC = () => {
  const { camera, scene, size, gl } = useThree();
  const focusLampRef = useRef<THREE.PointLight>(null);

  const currentBeadIndex = useRosaryStore((s) => s.currentBeadIndex);
  const steps = useRosaryStore((s) => s.steps);
  const cameraMode = useRosaryStore((s) => s.cameraMode);
  const isCardCollapsed = useRosaryStore((s) => s.isCardCollapsed);

  const activePiece = useMemo(() => {
    const step = steps[currentBeadIndex] ?? steps[0];
    return ROSARY_LAYOUT.pieceById[step.pieceId] ?? ROSARY_LAYOUT.pieces[0];
  }, [currentBeadIndex, steps]);

  const userView = useRef({
    panX: 0,
    panY: 0,
    zoomRatio: 1
  });
  const pointerNdc = useRef(new THREE.Vector2(0, 0));
  const parallaxSmoothed = useRef(new THREE.Vector2(0, 0));
  const lookAtVec = useRef(new THREE.Vector3(0, -6.1, 0.5));

  const rig = useRef({
    targetX: activePiece.x,
    targetY: activePiece.y,
    targetZ: 0.55,
    baseDist: activePiece.focusZoom,
    lampX: activePiece.x - 0.5,
    lampY: activePiece.y + 0.55,
    lampZ: activePiece.baseZ + 2.4
  });

  // Reseta pan e zoom manuais suavemente ao alternar entre Foco e Terço Inteiro
  useEffect(() => {
    gsap.to(userView.current, {
      panX: 0,
      panY: 0,
      zoomRatio: 1,
      duration: 0.6,
      ease: 'power3.out',
      overwrite: 'auto'
    });
  }, [cameraMode]);

  // Gestos de arraste (pan), pinça (zoom), double-tap fora do terço (reset), wheel e paralaxe
  useEffect(() => {
    const dom = gl.domElement;
    const tapRaycaster = new THREE.Raycaster();
    const tapNdc = new THREE.Vector2();

    let lastPinchDist: number | null = null;
    let lastPinchMid: { x: number; y: number } | null = null;
    let lastSingleTouch: { x: number; y: number } | null = null;
    let touchStartInfo: { x: number; y: number; time: number } | null = null;
    let hadMultiTouch = false;
    let touchMovedPx = 0;
    let lastBgTap: { x: number; y: number; time: number } | null = null;
    let lastTouchEndTime = -1000;

    let isMouseDown = false;
    let lastMousePos: { x: number; y: number } | null = null;
    let mouseMovedPx = 0;

    const getBaseDepth = () => Math.max(1, rig.current.baseDist - rig.current.targetZ);

    const getCurrentDepth = () =>
      THREE.MathUtils.clamp(
        getBaseDepth() * userView.current.zoomRatio,
        MIN_CAMERA_DEPTH,
        MAX_CAMERA_DEPTH
      );

    const clampUserPan = () => {
      const minPanX = -PAN_WORLD_LIMIT_X - rig.current.targetX;
      const maxPanX = PAN_WORLD_LIMIT_X - rig.current.targetX;
      const minPanY = PAN_WORLD_MIN_Y - rig.current.targetY;
      const maxPanY = PAN_WORLD_MAX_Y - rig.current.targetY;

      userView.current.panX = THREE.MathUtils.clamp(userView.current.panX, minPanX, maxPanX);
      userView.current.panY = THREE.MathUtils.clamp(userView.current.panY, minPanY, maxPanY);
    };

    const resetCameraView = () => {
      gsap.to(userView.current, {
        panX: 0,
        panY: 0,
        zoomRatio: 1,
        duration: 0.55,
        ease: 'power3.out',
        overwrite: 'auto'
      });
      pointerNdc.current.set(0, 0);
    };

    const isPointOnRosary = (clientX: number, clientY: number): boolean => {
      const rect = dom.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return false;
      const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
      tapNdc.set(ndcX, ndcY);
      tapRaycaster.setFromCamera(tapNdc, camera);
      const rosaryAssembly = scene.getObjectByName('rosary-assembly');
      if (!rosaryAssembly) return false;
      return tapRaycaster.intersectObject(rosaryAssembly, true).length > 0;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      isMouseDown = true;
      lastMousePos = { x: e.clientX, y: e.clientY };
      mouseMovedPx = 0;
      setCanvasGestureDragging(false);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const rect = dom.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      if (isMouseDown && lastMousePos !== null) {
        const dx = e.clientX - lastMousePos.x;
        const dy = e.clientY - lastMousePos.y;
        mouseMovedPx += Math.hypot(dx, dy);

        if (mouseMovedPx > 4) {
          gsap.killTweensOf(userView.current);
          setCanvasGestureDragging(true);
          const unitsPerPx = (2 * getCurrentDepth() * TAN_HALF_FOV) / rect.height;
          userView.current.panX -= dx * unitsPerPx;
          userView.current.panY += dy * unitsPerPx;
          clampUserPan();
        }
        lastMousePos = { x: e.clientX, y: e.clientY };
        return;
      }

      pointerNdc.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.current.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      isMouseDown = false;
      lastMousePos = null;
      setCanvasGestureDragging(false);
    };

    const onDblClick = (e: MouseEvent) => {
      if (performance.now() - lastTouchEndTime < 500) return;
      if (!isPointOnRosary(e.clientX, e.clientY)) {
        resetCameraView();
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      gsap.killTweensOf(userView.current);
      const baseDepth = getBaseDepth();
      const oldDepth = getCurrentDepth();
      const factor = e.deltaY > 0 ? 1.12 : 1 / 1.12;
      const newDepth = THREE.MathUtils.clamp(oldDepth * factor, MIN_CAMERA_DEPTH, MAX_CAMERA_DEPTH);
      userView.current.zoomRatio = newDepth / baseDepth;
      clampUserPan();
    };

    const onTouchStart = (e: TouchEvent) => {
      gsap.killTweensOf(userView.current);

      if (e.touches.length === 1) {
        const t = e.touches[0];
        lastSingleTouch = { x: t.clientX, y: t.clientY };
        touchStartInfo = { x: t.clientX, y: t.clientY, time: performance.now() };
        hadMultiTouch = false;
        touchMovedPx = 0;
        lastPinchDist = null;
        lastPinchMid = null;
        setCanvasGestureDragging(false);
      } else if (e.touches.length >= 2) {
        hadMultiTouch = true;
        touchMovedPx = 999;
        lastSingleTouch = null;
        setCanvasGestureDragging(true);

        const t0 = e.touches[0];
        const t1 = e.touches[1];
        lastPinchDist = Math.hypot(t0.clientX - t1.clientX, t0.clientY - t1.clientY);
        lastPinchMid = {
          x: (t0.clientX + t1.clientX) * 0.5,
          y: (t0.clientY + t1.clientY) * 0.5
        };
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      const rect = dom.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      if (e.touches.length === 1 && lastSingleTouch !== null) {
        const t = e.touches[0];
        const dx = t.clientX - lastSingleTouch.x;
        const dy = t.clientY - lastSingleTouch.y;
        touchMovedPx += Math.hypot(dx, dy);

        if (touchMovedPx > 3) {
          setCanvasGestureDragging(true);
          const unitsPerPx = (2 * getCurrentDepth() * TAN_HALF_FOV) / rect.height;
          userView.current.panX -= dx * unitsPerPx;
          userView.current.panY += dy * unitsPerPx;
          clampUserPan();
        }

        lastSingleTouch = { x: t.clientX, y: t.clientY };
      } else if (e.touches.length >= 2 && lastPinchDist !== null && lastPinchMid !== null) {
        setCanvasGestureDragging(true);
        const t0 = e.touches[0];
        const t1 = e.touches[1];
        const dist = Math.hypot(t0.clientX - t1.clientX, t0.clientY - t1.clientY);
        const midX = (t0.clientX + t1.clientX) * 0.5;
        const midY = (t0.clientY + t1.clientY) * 0.5;

        const baseDepth = getBaseDepth();
        const oldDepth = getCurrentDepth();
        const oldUnitsPerPx = (2 * oldDepth * TAN_HALF_FOV) / rect.height;

        // 1. Arraste simultâneo do ponto médio entre os dois dedos
        const dxMid = midX - lastPinchMid.x;
        const dyMid = midY - lastPinchMid.y;
        userView.current.panX -= dxMid * oldUnitsPerPx;
        userView.current.panY += dyMid * oldUnitsPerPx;

        // 2. Zoom de pinça proporcional ancorado no ponto médio dos dois dedos
        if (dist > 4 && lastPinchDist > 4) {
          const scale = lastPinchDist / dist;
          const newDepth = THREE.MathUtils.clamp(
            oldDepth * scale,
            MIN_CAMERA_DEPTH,
            MAX_CAMERA_DEPTH
          );
          userView.current.zoomRatio = newDepth / baseDepth;

          const newUnitsPerPx = (2 * newDepth * TAN_HALF_FOV) / rect.height;
          const relMidX = midX - (rect.left + rect.width * 0.5);
          const relMidY = midY - (rect.top + rect.height * 0.5);

          userView.current.panX += relMidX * (oldUnitsPerPx - newUnitsPerPx);
          userView.current.panY += -relMidY * (oldUnitsPerPx - newUnitsPerPx);
        }

        clampUserPan();
        lastPinchDist = dist;
        lastPinchMid = { x: midX, y: midY };
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      const now = performance.now();
      lastTouchEndTime = now;

      if (e.touches.length === 1) {
        // Transição suave de 2 dedos para 1 dedo sem salto de câmera
        lastPinchDist = null;
        lastPinchMid = null;
        lastSingleTouch = {
          x: e.touches[0].clientX,
          y: e.touches[0].clientY
        };
        return;
      }

      if (e.touches.length === 0) {
        lastPinchDist = null;
        lastPinchMid = null;
        lastSingleTouch = null;
        setCanvasGestureDragging(false);

        const isCleanSingleTap =
          !hadMultiTouch &&
          touchMovedPx <= 12 &&
          touchStartInfo !== null &&
          now - touchStartInfo.time <= 320;

        if (isCleanSingleTap && touchStartInfo !== null) {
          const changed = e.changedTouches[0];
          const tapX = changed ? changed.clientX : touchStartInfo.x;
          const tapY = changed ? changed.clientY : touchStartInfo.y;

          if (isPointOnRosary(tapX, tapY)) {
            // Toque sobre uma conta/cruz/cordão do terço não conta para o double-tap de reset
            lastBgTap = null;
          } else if (
            lastBgTap !== null &&
            now - lastBgTap.time <= 340 &&
            Math.hypot(tapX - lastBgTap.x, tapY - lastBgTap.y) <= 44
          ) {
            resetCameraView();
            lastBgTap = null;
          } else {
            lastBgTap = { x: tapX, y: tapY, time: now };
          }
        } else {
          lastBgTap = null;
        }

        touchStartInfo = null;
      }
    };

    const onTouchCancel = () => {
      lastPinchDist = null;
      lastPinchMid = null;
      lastSingleTouch = null;
      touchStartInfo = null;
      lastBgTap = null;
      setCanvasGestureDragging(false);
    };

    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('dblclick', onDblClick);
    dom.addEventListener('wheel', onWheel, { passive: false });
    dom.addEventListener('touchstart', onTouchStart, { passive: true });
    dom.addEventListener('touchmove', onTouchMove, { passive: true });
    dom.addEventListener('touchend', onTouchEnd);
    dom.addEventListener('touchcancel', onTouchCancel);

    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('dblclick', onDblClick);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('touchstart', onTouchStart);
      dom.removeEventListener('touchmove', onTouchMove);
      dom.removeEventListener('touchend', onTouchEnd);
      dom.removeEventListener('touchcancel', onTouchCancel);
      setCanvasGestureDragging(false);
    };
  }, [camera, gl, scene]);

  // Animação suave de câmera e luz de palco via GSAP sempre que a conta ativa ou viewport mudam
  useGSAP(
    () => {
      const isDesktop = size.width > 768;
      const aspect = size.width / Math.max(1, size.height);
      const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(20)); // fov = 40°
      const yCrossOffset = activePiece.kind === 'cross' ? CROSS_CENTER_Y : 0;

      // Holofote quente acompanha sempre a peça ativa
      gsap.to(rig.current, {
        lampX: activePiece.x - 0.5,
        lampY: activePiece.y + yCrossOffset + 0.55,
        lampZ: activePiece.baseZ + activePiece.liftZ + 1.85,
        duration: 0.75,
        ease: 'power2.out',
        overwrite: 'auto'
      });

      if (cameraMode === 'focus') {
        const targetZ = 0.55;

        if (isDesktop) {
          const desktopShiftX = !isCardCollapsed ? 0.58 : 0;
          gsap.to(rig.current, {
            targetX: activePiece.x + desktopShiftX,
            targetY: activePiece.y + activePiece.focusOffsetY,
            targetZ,
            baseDist: activePiece.focusZoom,
            duration: 0.92,
            ease: 'power3.out'
          });
        } else {
          // Mobile: o cartão ocupa ~50-55% inferiores da tela. Afastamos a câmera para
          // exibir um trecho amplo do terço (dezena/pendente) centralizado na metade superior livre.
          const pieceScale = activePiece.focusZoom / 4.2;
          const availHeightFrac = isCardCollapsed ? 0.78 : 0.35;
          const screenOffsetFrac = isCardCollapsed ? -0.03 : 0.205;

          const focusSpanX = (isCardCollapsed ? 5.0 : 5.5) * pieceScale;
          const focusSpanY = (isCardCollapsed ? 5.6 : 4.3) * pieceScale;

          const distForWidth = focusSpanX / (2 * tanHalfFov * aspect);
          const distForHeight = focusSpanY / (2 * tanHalfFov * availHeightFrac);
          const dist = Math.max(distForWidth, distForHeight);
          const visibleHeight = 2 * dist * tanHalfFov;

          // Puxa levemente o eixo X rumo ao centro do terço para aproveitar melhor a largura da tela
          const mobileTargetX = activePiece.x * 0.7;
          const mobileTargetY =
            activePiece.y + activePiece.focusOffsetY - screenOffsetFrac * visibleHeight;

          gsap.to(rig.current, {
            targetX: mobileTargetX,
            targetY: mobileTargetY,
            targetZ,
            baseDist: dist + targetZ,
            duration: 0.92,
            ease: 'power3.out'
          });
        }
      } else {
        const targetZ = 0.35;

        if (isDesktop) {
          const baseDist = aspect < 1.2 ? 22.0 : 19.6;
          const desktopShiftX = !isCardCollapsed ? 1.15 : 0;

          gsap.to(rig.current, {
            targetX: desktopShiftX,
            targetY: -0.5,
            targetZ,
            baseDist,
            duration: 1.05,
            ease: 'power3.inOut'
          });
        } else {
          // Mobile ("Terço Inteiro"): enquadra desde a ponta inferior da Cruz (y ≈ -7.45)
          // até o topo da coroa (y ≈ +6.15) inteiramente dentro da janela livre acima do cartão.
          const rosaryCenterY = -0.65;
          const rosarySpanX = 10.8;
          const rosarySpanY = 15.4;

          const availHeightFrac = isCardCollapsed ? 0.78 : 0.35;
          const screenOffsetFrac = isCardCollapsed ? -0.04 : 0.21;

          const distForWidth = rosarySpanX / (2 * tanHalfFov * aspect);
          const distForHeight = rosarySpanY / (2 * tanHalfFov * availHeightFrac);
          const dist = Math.max(distForWidth, distForHeight);
          const visibleHeight = 2 * dist * tanHalfFov;

          gsap.to(rig.current, {
            targetX: 0,
            targetY: rosaryCenterY - screenOffsetFrac * visibleHeight,
            targetZ,
            baseDist: dist + targetZ,
            duration: 1.05,
            ease: 'power3.inOut'
          });
        }
      }
    },
    {
      dependencies: [
        activePiece.id,
        cameraMode,
        isCardCollapsed,
        size.width,
        size.height
      ]
    }
  );

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    parallaxSmoothed.current.lerp(pointerNdc.current, 1 - Math.exp(-dt * 4.5));

    const parallaxAmpX = cameraMode === 'focus' ? 0.34 : 0.82;
    const parallaxAmpY = cameraMode === 'focus' ? 0.26 : 0.62;

    const baseDepth = Math.max(1, rig.current.baseDist - rig.current.targetZ);
    const depth = THREE.MathUtils.clamp(
      baseDepth * userView.current.zoomRatio,
      MIN_CAMERA_DEPTH,
      MAX_CAMERA_DEPTH
    );
    const zDist = rig.current.targetZ + depth;

    const viewX = rig.current.targetX + userView.current.panX;
    const viewY = rig.current.targetY + userView.current.panY;

    camera.position.set(
      viewX + parallaxSmoothed.current.x * parallaxAmpX,
      viewY + parallaxSmoothed.current.y * parallaxAmpY - (cameraMode === 'focus' ? 0.14 : 0),
      zDist
    );

    lookAtVec.current.set(viewX, viewY, rig.current.targetZ);
    camera.lookAt(lookAtVec.current);

    if (focusLampRef.current) {
      focusLampRef.current.position.set(
        rig.current.lampX,
        rig.current.lampY,
        rig.current.lampZ
      );
    }
  });

  return (
    <pointLight
      ref={focusLampRef}
      color="#ffe09e"
      intensity={2.4}
      distance={9}
      decay={1.4}
      position={[0, -6.0, 2.5]}
    />
  );
};

/**
 * Cena principal React Three Fiber (`<Canvas>`):
 * - Iluminação rasante lateral-superior (`PCFSoftShadowMap`) para sombras em camadas de papel recortado
 * - `<Environment>` procedural offline-first (100% compatível com Capacitor Android/iOS sem rede)
 * - Controle de câmera suave com GSAP focado na etapa ativa da oração
 */
export const RosaryScene: React.FC = () => {
  return (
    <div
      className="fixed inset-0 w-full h-full touch-none"
      aria-label="Animação interativa 3D do Santo Terço em estilo recorte de papel"
    >
      <Canvas
        shadows="soft"
        dpr={[1, 2]}
        camera={{ fov: 40, near: 0.1, far: 120, position: [0.4, -5.8, 7.5] }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08
        }}
        onPointerMissed={() => {
          useRosaryStore.getState().setHoveredPiece(null);
        }}
      >
        <color attach="background" args={['#152336']} />

        {/* Luz hemisférica de contraste: céu azul-noturno vs rebote quente do papel creme */}
        <hemisphereLight args={['#c8dcff', '#7d6245', 0.85]} />

        {/* Luz direcional rasante superior-esquerda: cria as sombras projetadas de papel colado */}
        <directionalLight
          color="#fff4dc"
          intensity={2.1}
          position={[-7.5, 9.2, 13.5]}
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-left={-13.5}
          shadow-camera-right={13.5}
          shadow-camera-top={11.5}
          shadow-camera-bottom={-11.5}
          shadow-camera-near={2}
          shadow-camera-far={32}
          shadow-bias={-0.00035}
          shadow-normalBias={0.014}
          shadow-radius={2.6}
        />

        {/* Luz de preenchimento morna oposta para preservar textura nas áreas de sombra */}
        <directionalLight color="#f2c894" intensity={0.48} position={[8.0, -5.5, 9.0]} />

        {/* Environment procedural (Drei) para reflexos realistas nos rebites de latão — 100% offline */}
        <Environment resolution={64} environmentIntensity={0.35}>
          <Lightformer
            form="circle"
            intensity={2.2}
            color="#fff3d1"
            scale={8}
            position={[-6, 8, 10]}
          />
          <Lightformer
            form="ring"
            intensity={1.1}
            color="#9ec0ff"
            scale={10}
            position={[6, -4, 8]}
          />
        </Environment>

        <CameraAndLightRig />
        <RosaryModel />
      </Canvas>
    </div>
  );
};
