import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ROSARY_LAYOUT } from '../../data/rosaryData';
import { CROSS_CENTER_Y } from '../../lib/cutoutShapes';
import { useRosaryStore } from '../../store/useRosaryStore';
import { RosaryModel } from './RosaryModel';

gsap.registerPlugin(useGSAP);

/**
 * Controlador interno de câmera e holofote de foco usando GSAP (`useGSAP`):
 * - Anima suavemente a transição de câmera entre cada conta, Cruz e Entremeio
 * - Adapta o enquadramento entre Desktop Widescreen e Mobile Retrato
 * - Suporta zoom por roda do mouse (Web) e gesto de pinça com dois dedos (Mobile/Capacitor)
 * - Adiciona paralaxe sutil de diorama ao mover o mouse/toque
 */
const CameraAndLightRig: React.FC = () => {
  const { camera, size, gl } = useThree();
  const focusLampRef = useRef<THREE.PointLight>(null);

  const currentBeadIndex = useRosaryStore((s) => s.currentBeadIndex);
  const steps = useRosaryStore((s) => s.steps);
  const cameraMode = useRosaryStore((s) => s.cameraMode);
  const isCardCollapsed = useRosaryStore((s) => s.isCardCollapsed);

  const activePiece = useMemo(() => {
    const step = steps[currentBeadIndex] ?? steps[0];
    return ROSARY_LAYOUT.pieceById[step.pieceId] ?? ROSARY_LAYOUT.pieces[0];
  }, [currentBeadIndex, steps]);

  const userZoomOffset = useRef(0);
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

  // Reseta offset manual de zoom ao trocar entre Foco e Terço Inteiro
  useEffect(() => {
    userZoomOffset.current = 0;
  }, [cameraMode]);

  // Eventos de paralaxe, scroll wheel e pinch-to-zoom mobile no elemento do Canvas
  useEffect(() => {
    const dom = gl.domElement;
    let lastPinchDist: number | null = null;

    const onPointerMove = (e: PointerEvent) => {
      const rect = dom.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerNdc.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.current.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const mode = useRosaryStore.getState().cameraMode;
      const delta = Math.sign(e.deltaY) * 0.65;
      const minOffset = mode === 'focus' ? -7.0 : -24.0;
      const maxOffset = mode === 'focus' ? 14.0 : 16.0;
      userZoomOffset.current = Math.max(
        minOffset,
        Math.min(maxOffset, userZoomOffset.current + delta)
      );
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        lastPinchDist = Math.hypot(dx, dy);
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && lastPinchDist !== null) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy);
        const delta = (lastPinchDist - dist) * 0.04;
        lastPinchDist = dist;

        const mode = useRosaryStore.getState().cameraMode;
        const minOffset = mode === 'focus' ? -7.0 : -24.0;
        const maxOffset = mode === 'focus' ? 14.0 : 16.0;
        userZoomOffset.current = Math.max(
          minOffset,
          Math.min(maxOffset, userZoomOffset.current + delta)
        );
      }
    };

    const onTouchEnd = () => {
      lastPinchDist = null;
    };

    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('wheel', onWheel, { passive: false });
    dom.addEventListener('touchstart', onTouchStart, { passive: true });
    dom.addEventListener('touchmove', onTouchMove, { passive: true });
    dom.addEventListener('touchend', onTouchEnd);

    return () => {
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('touchstart', onTouchStart);
      dom.removeEventListener('touchmove', onTouchMove);
      dom.removeEventListener('touchend', onTouchEnd);
    };
  }, [gl]);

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
    const minDist = cameraMode === 'focus' ? 2.6 : 10.5;
    const zDist = Math.max(minDist, rig.current.baseDist + userZoomOffset.current);

    camera.position.set(
      rig.current.targetX + parallaxSmoothed.current.x * parallaxAmpX,
      rig.current.targetY +
        parallaxSmoothed.current.y * parallaxAmpY -
        (cameraMode === 'focus' ? 0.14 : 0),
      zDist
    );

    lookAtVec.current.set(rig.current.targetX, rig.current.targetY, rig.current.targetZ);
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
