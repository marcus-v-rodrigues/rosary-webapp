import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useCursor } from '@react-three/drei';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { BeadVisualState, RosaryPieceSpec } from '../../data/rosaryData';
import { getPaperMaterialFactory } from '../../lib/paperTextures';
import {
  createBrassBradGeometry,
  createCrossShape,
  createExtrudedPaperGeometry,
  createHandCutCircleShape,
  createMarianMShape,
  createScallopedShape,
  createStarburstShape
} from '../../lib/cutoutShapes';
import { useRosaryStore } from '../../store/useRosaryStore';

gsap.registerPlugin(useGSAP);

/**
 * Propriedades do componente {@link Bead}.
 */
export interface BeadProps {
  /** Especificação posicional, cota `Z` e semente procedural da peça. */
  piece: RosaryPieceSpec;
  /** Estado litúrgico atual da peça (`'unprayed'`, `'active'` ou `'prayed'`). */
  visualState: BeadVisualState;
  /** Quando `true`, quantiza a animação de flutuação em `~11 fps` (estilo Stop-Motion). */
  stopMotion: boolean;
}

const CENTERPIECE_PIN_COORDS: ReadonlyArray<[number, number, number]> = [
  [-0.36, 0.24, 0.064],
  [0.36, 0.24, 0.064],
  [0, -0.51, 0.064]
];

/**
 * Componente individual em React Three Fiber para cada conta / peça recortada em papel
 * (Ave-Maria, Pai-Nosso, Entremeio e Cruz).
 *
 * Reage aos estados `unprayed`, `active` e `prayed` alterando textura/cor de papel,
 * brilho emissivo quente, selo de estrela recortada e elevação dramática em Z via GSAP.
 */
export const Bead: React.FC<BeadProps> = memo(({ piece, visualState, stopMotion }) => {
  const groupRef = useRef<THREE.Group>(null);
  const starRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  useCursor(hovered, 'pointer', 'grab');

  const factory = useMemo(() => getPaperMaterialFactory(), []);

  // Rotação base artesanal das contas pequenas
  const baseRotZ = useMemo(
    () => (piece.kind === 'small' ? ((piece.seed % 7) - 3) * 0.08 : 0),
    [piece.kind, piece.seed]
  );

  // Proxy numérico animado exclusivamente pelo GSAP e lido no useFrame
  const animProxy = useRef({
    z: piece.baseZ,
    scale: 1,
    activeMix: visualState === 'active' ? 1 : 0,
    starScale: visualState === 'unprayed' ? 0.001 : 1
  });

  // Geometrias procedurais recortadas à mão específicas desta peça
  const geometries = useMemo(() => {
    const disposable: THREE.BufferGeometry[] = [];
    const track = <T extends THREE.BufferGeometry>(g: T): T => {
      disposable.push(g);
      return g;
    };

    if (piece.kind === 'small') {
      const radius = 0.195;
      return {
        kind: 'small' as const,
        disposable,
        base: track(
          createExtrudedPaperGeometry(
            createHandCutCircleShape(radius, 26, piece.seed, 0.055),
            0.044,
            0.004
          )
        ),
        highlight: track(
          createExtrudedPaperGeometry(
            createHandCutCircleShape(radius * 0.46, 18, piece.seed + 7, 0.06),
            0.022,
            0.003
          )
        ),
        star: track(
          createExtrudedPaperGeometry(
            createStarburstShape(0.088, 0.042, 6, piece.seed + 31),
            0.020,
            0.0025
          )
        )
      };
    }

    if (piece.kind === 'large') {
      const radius = 0.295;
      return {
        kind: 'large' as const,
        disposable,
        outer: track(
          createExtrudedPaperGeometry(
            createScallopedShape(radius, 8, 0.16, piece.seed),
            0.050,
            0.005
          )
        ),
        inner: track(
          createExtrudedPaperGeometry(
            createHandCutCircleShape(radius * 0.58, 24, piece.seed + 3, 0.045),
            0.032,
            0.0035
          )
        ),
        brad: track(createBrassBradGeometry(0.062))
      };
    }

    if (piece.kind === 'centerpiece') {
      return {
        kind: 'centerpiece' as const,
        disposable,
        frame: track(
          createExtrudedPaperGeometry(
            createScallopedShape(0.54, 12, 0.11, 55, 1.18),
            0.054,
            0.005
          )
        ),
        blue: track(
          createExtrudedPaperGeometry(
            createHandCutCircleShape(0.41, 30, 56, 0.032, 1.18),
            0.038,
            0.004
          )
        ),
        cream: track(
          createExtrudedPaperGeometry(
            createHandCutCircleShape(0.28, 26, 57, 0.035, 1.15),
            0.026,
            0.003
          )
        ),
        marianM: track(createExtrudedPaperGeometry(createMarianMShape(), 0.024, 0.0025)),
        crownStar: track(
          createExtrudedPaperGeometry(createStarburstShape(0.068, 0.032, 6, 558), 0.020, 0.002)
        ),
        brad: track(createBrassBradGeometry(0.056))
      };
    }

    // Cruz em 5 camadas coladas + placa INRI + 2 rebites de latão
    return {
      kind: 'cross' as const,
      disposable,
      glow: track(
        createExtrudedPaperGeometry(createStarburstShape(0.46, 0.29, 12, 112), 0.030, 0.003)
      ),
      outerCross: track(
        createExtrudedPaperGeometry(
          createCrossShape(0.22, 0.22, 0.94, 0.96, 0.68, 0.025),
          0.058,
          0.005
        )
      ),
      innerCross: track(
        createExtrudedPaperGeometry(
          createCrossShape(0.095, 0.095, 0.80, 0.82, 0.56, 0.012),
          0.032,
          0.0035
        )
      ),
      inri: track(new THREE.BoxGeometry(0.32, 0.145, 0.028)),
      centerBrad: track(createBrassBradGeometry(0.075)),
      topBrad: track(createBrassBradGeometry(0.054))
    };
  }, [piece.kind, piece.seed]);

  useEffect(() => {
    return () => {
      geometries.disposable.forEach((g) => g.dispose());
    };
  }, [geometries]);

  // Materiais PBR cacheados para os 3 estados visuais
  const materials = useMemo(() => {
    const sheetVariant = piece.seed % 2;

    if (piece.kind === 'small') {
      return {
        kind: 'small' as const,
        unprayed: factory.getCutoutMaterials('#e6dcc6', {
          seed: 1000 + sheetVariant,
          repeat: 0.45
        }),
        prayed: factory.getCutoutMaterials('#e3ae48', {
          hatched: true,
          seed: 1010 + sheetVariant,
          repeat: 0.45
        }),
        active: factory.getCutoutMaterials('#f3c45a', {
          hatched: true,
          seed: 1020,
          repeat: 0.45,
          emissive: '#945b12',
          emissiveIntensity: 0.22
        }),
        highlight: factory.getCutoutMaterials('#f6efdf', { seed: 1030, repeat: 0.55 }),
        star: factory.getCutoutMaterials('#c25d38', { seed: 1040, repeat: 0.6 })
      };
    }

    if (piece.kind === 'large') {
      return {
        kind: 'large' as const,
        outerUnprayed: factory.getCutoutMaterials('#637e62', { seed: 1100, repeat: 0.4 }),
        outerPrayed: factory.getCutoutMaterials('#c4623a', { seed: 1110, repeat: 0.4 }),
        outerActive: factory.getCutoutMaterials('#d96e40', {
          seed: 1120,
          repeat: 0.4,
          emissive: '#6e2c0f',
          emissiveIntensity: 0.26
        }),
        innerUnprayed: factory.getCutoutMaterials('#efe4cc', { seed: 1130, repeat: 0.45 }),
        innerPrayed: factory.getCutoutMaterials('#f0c259', {
          hatched: true,
          seed: 1140,
          repeat: 0.45
        })
      };
    }

    if (piece.kind === 'centerpiece') {
      return {
        kind: 'centerpiece' as const,
        goldUnprayed: factory.getCutoutMaterials('#d6a84c', {
          hatched: true,
          seed: 551,
          repeat: 0.35
        }),
        goldPrayed: factory.getCutoutMaterials('#e3b44f', {
          hatched: true,
          seed: 551,
          repeat: 0.35,
          emissive: '#4d2f07',
          emissiveIntensity: 0.08
        }),
        goldActive: factory.getCutoutMaterials('#f0c35a', {
          hatched: true,
          seed: 552,
          repeat: 0.35,
          emissive: '#875411',
          emissiveIntensity: 0.26
        }),
        blue: factory.getCutoutMaterials('#2c4d73', { seed: 553, repeat: 0.36 }),
        cream: factory.getCutoutMaterials('#f2e7d0', { seed: 554, repeat: 0.42 }),
        marianM: factory.getCutoutMaterials('#b85934', { seed: 555, repeat: 0.5 })
      };
    }

    return {
      kind: 'cross' as const,
      glow: factory.getCutoutMaterials('#e6be60', { hatched: true, seed: 111, repeat: 0.35 }),
      woodUnprayed: factory.getCutoutMaterials('#8d472c', {
        woodGrain: true,
        seed: 113,
        repeat: 0.3
      }),
      woodPrayed: factory.getCutoutMaterials('#984e31', {
        woodGrain: true,
        seed: 113,
        repeat: 0.3,
        emissive: '#381506',
        emissiveIntensity: 0.08
      }),
      woodActive: factory.getCutoutMaterials('#a75534', {
        woodGrain: true,
        seed: 114,
        repeat: 0.3,
        emissive: '#5c240c',
        emissiveIntensity: 0.25
      }),
      inlay: factory.getCutoutMaterials('#e5b44d', { hatched: true, seed: 115, repeat: 0.4 })
    };
  }, [factory, piece.kind, piece.seed]);

  // Animação GSAP declarativa com cleanup automático via useGSAP
  useGSAP(
    () => {
      const isActive = visualState === 'active';
      const isPrayed = visualState === 'prayed';

      let targetZ = piece.baseZ;
      let targetScale = 1.0;

      if (isActive) {
        targetZ = piece.baseZ + piece.liftZ;
        targetScale =
          piece.kind === 'small' ? 1.32 : piece.kind === 'large' ? 1.24 : 1.18;
      } else if (hovered) {
        targetZ = piece.baseZ + 0.26;
        targetScale = 1.12;
      } else if (isPrayed) {
        targetZ = piece.baseZ + 0.06;
        targetScale = 1.03;
      }

      gsap.to(animProxy.current, {
        z: targetZ,
        scale: targetScale,
        activeMix: isActive ? 1 : 0,
        duration: isActive ? 0.62 : 0.38,
        ease: isActive ? 'back.out(2.05)' : 'power2.out',
        overwrite: 'auto'
      });

      if (piece.kind === 'small') {
        const wantStar = isActive || isPrayed;
        gsap.to(animProxy.current, {
          starScale: wantStar ? 1.0 : 0.001,
          duration: wantStar ? 0.48 : 0.25,
          ease: wantStar ? 'back.out(2.3)' : 'power2.in',
          overwrite: 'auto'
        });
      }
    },
    { dependencies: [visualState, hovered, piece.baseZ, piece.liftZ, piece.kind] }
  );

  // Micro-oscilação artesanal estilo teatro de papel (quantizada em ~11 fps no modo Stop-Motion)
  useFrame(({ clock }) => {
    const g = groupRef.current;
    if (!g) return;

    const rawElapsed = clock.getElapsedTime();
    const animTime = stopMotion ? Math.floor(rawElapsed * 11) / 11 : rawElapsed;
    const mix = animProxy.current.activeMix;

    const floatBob = mix > 0.01 ? Math.sin(animTime * 2.6) * 0.045 * mix : 0;
    g.position.z = animProxy.current.z + floatBob;
    g.scale.setScalar(animProxy.current.scale);

    if (mix > 0.01) {
      g.rotation.x = (Math.sin(animTime * 1.9) * 0.07 - 0.04) * mix;
      g.rotation.y = (Math.cos(animTime * 1.5) * 0.09 + 0.05) * mix;
      g.rotation.z = baseRotZ + Math.sin(animTime * 2.1) * 0.045 * mix;
    } else {
      g.rotation.x = 0;
      g.rotation.y = 0;
      g.rotation.z = baseRotZ;
    }

    if (starRef.current) {
      const s = animProxy.current.starScale;
      starRef.current.visible = s > 0.02;
      starRef.current.scale.setScalar(s);
      if (visualState === 'active') {
        starRef.current.rotation.z = animTime * 0.65;
      }
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    useRosaryStore.getState().goToPiece(piece.id);
  };

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(true);
    useRosaryStore.getState().setHoveredPiece({
      id: piece.id,
      label: piece.label,
      clientX: e.nativeEvent.clientX,
      clientY: e.nativeEvent.clientY
    });
  };

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (!hovered) setHovered(true);
    useRosaryStore.getState().setHoveredPiece({
      id: piece.id,
      label: piece.label,
      clientX: e.nativeEvent.clientX,
      clientY: e.nativeEvent.clientY
    });
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(false);
    const current = useRosaryStore.getState().hoveredPiece;
    if (current?.id === piece.id) {
      useRosaryStore.getState().setHoveredPiece(null);
    }
  };

  return (
    <group
      ref={groupRef}
      position={[piece.x, piece.y, piece.baseZ]}
      rotation={[0, 0, baseRotZ]}
      onClick={handleClick}
      onPointerOver={handlePointerOver}
      onPointerMove={handlePointerMove}
      onPointerOut={handlePointerOut}
    >
      {geometries.kind === 'small' && materials.kind === 'small' && (
        <>
          <mesh
            geometry={geometries.base}
            material={
              visualState === 'active'
                ? materials.active
                : visualState === 'prayed'
                  ? materials.prayed
                  : materials.unprayed
            }
            castShadow
            receiveShadow
          />
          <mesh
            geometry={geometries.highlight}
            material={materials.highlight}
            position={[-0.032, 0.036, 0.046]}
            castShadow
            receiveShadow
          />
          <mesh
            ref={starRef}
            geometry={geometries.star}
            material={materials.star}
            position={[0.012, -0.008, 0.070]}
            visible={visualState !== 'unprayed'}
            castShadow
            receiveShadow
          />
        </>
      )}

      {geometries.kind === 'large' && materials.kind === 'large' && (
        <>
          <mesh
            geometry={geometries.outer}
            material={
              visualState === 'active'
                ? materials.outerActive
                : visualState === 'prayed'
                  ? materials.outerPrayed
                  : materials.outerUnprayed
            }
            castShadow
            receiveShadow
          />
          <mesh
            geometry={geometries.inner}
            material={
              visualState === 'unprayed' ? materials.innerUnprayed : materials.innerPrayed
            }
            position={[0, 0, 0.052]}
            castShadow
            receiveShadow
          />
          <mesh
            geometry={geometries.brad}
            material={factory.brassMaterial}
            position={[0, 0, 0.088]}
            castShadow
          />
        </>
      )}

      {geometries.kind === 'centerpiece' && materials.kind === 'centerpiece' && (
        <>
          <mesh
            geometry={geometries.frame}
            material={
              visualState === 'active'
                ? materials.goldActive
                : visualState === 'prayed'
                  ? materials.goldPrayed
                  : materials.goldUnprayed
            }
            castShadow
            receiveShadow
          />
          <mesh
            geometry={geometries.blue}
            material={materials.blue}
            position={[0, 0, 0.056]}
            castShadow
            receiveShadow
          />
          <mesh
            geometry={geometries.cream}
            material={materials.cream}
            position={[0, 0, 0.096]}
            castShadow
            receiveShadow
          />
          <mesh
            geometry={geometries.marianM}
            material={materials.marianM}
            position={[0, -0.02, 0.124]}
            castShadow
            receiveShadow
          />
          <mesh
            geometry={geometries.crownStar}
            material={materials.goldActive}
            position={[0, 0.165, 0.126]}
            castShadow
            receiveShadow
          />
          {CENTERPIECE_PIN_COORDS.map((coords, idx) => (
            <mesh
              key={idx}
              geometry={geometries.brad}
              material={factory.brassMaterial}
              position={coords}
              castShadow
            />
          ))}
        </>
      )}

      {geometries.kind === 'cross' && materials.kind === 'cross' && (
        <>
          <mesh
            geometry={geometries.glow}
            material={materials.glow}
            position={[0, 0.22, -0.01]}
            castShadow
            receiveShadow
          />
          <mesh
            geometry={geometries.outerCross}
            material={
              visualState === 'active'
                ? materials.woodActive
                : visualState === 'prayed'
                  ? materials.woodPrayed
                  : materials.woodUnprayed
            }
            castShadow
            receiveShadow
          />
          <mesh
            geometry={geometries.innerCross}
            material={materials.inlay}
            position={[0, 0, 0.060]}
            castShadow
            receiveShadow
          />
          <mesh
            geometry={geometries.inri}
            material={factory.inriBoxMaterials}
            position={[0.01, 0.62, 0.105]}
            rotation={[0, 0, -0.045]}
            castShadow
            receiveShadow
          />
          <mesh
            geometry={geometries.centerBrad}
            material={factory.brassMaterial}
            position={[0, 0.22, 0.096]}
            castShadow
          />
          <mesh
            geometry={geometries.topBrad}
            material={factory.brassMaterial}
            position={[0, 0.84, 0.062]}
            castShadow
          />
        </>
      )}
    </group>
  );
});

Bead.displayName = 'Bead';
