import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ROSARY_LAYOUT, type BeadVisualState, type RosaryPieceSpec } from '../../data/rosaryData';
import { getPaperMaterialFactory } from '../../lib/paperTextures';
import {
  CROSS_CENTER_Y,
  createExtrudedPaperGeometry,
  createScallopedShape,
  createStarburstShape
} from '../../lib/cutoutShapes';
import { useRosaryStore } from '../../store/useRosaryStore';
import { Bead } from './Bead';
import { DioramaBackdrop } from './DioramaBackdrop';

gsap.registerPlugin(useGSAP);

interface ActivePaperHaloProps {
  activePiece: RosaryPieceSpec;
  stopMotion: boolean;
}

/**
 * Halo de resplendor em dupla camada de papel recortado que desliza e desabrocha
 * atrás da peça ativa com GSAP, girando em sentidos opostos na cadência Stop-Motion.
 */
const ActivePaperHalo: React.FC<ActivePaperHaloProps> = ({ activePiece, stopMotion }) => {
  const groupRef = useRef<THREE.Group>(null);
  const outerStarRef = useRef<THREE.Mesh>(null);
  const innerStarRef = useRef<THREE.Mesh>(null);

  const factory = useMemo(() => getPaperMaterialFactory(), []);

  const { outerGeom, innerGeom, backMats, frontMats } = useMemo(() => {
    return {
      outerGeom: createExtrudedPaperGeometry(
        createStarburstShape(0.68, 0.48, 16, 801),
        0.026,
        0.003
      ),
      innerGeom: createExtrudedPaperGeometry(
        createScallopedShape(0.49, 12, 0.12, 802),
        0.024,
        0.003
      ),
      backMats: factory.getCutoutMaterials('#e8b84b', {
        hatched: true,
        seed: 801,
        repeat: 0.35,
        emissive: '#8a5812',
        emissiveIntensity: 0.24
      }),
      frontMats: factory.getCutoutMaterials('#f7df96', {
        hatched: true,
        seed: 802,
        repeat: 0.4,
        emissive: '#9c7220',
        emissiveIntensity: 0.18
      })
    };
  }, [factory]);

  useEffect(() => {
    return () => {
      outerGeom.dispose();
      innerGeom.dispose();
    };
  }, [outerGeom, innerGeom]);

  const initialYOff = activePiece.kind === 'cross' ? CROSS_CENTER_Y : 0;
  const proxy = useRef({
    x: activePiece.x,
    y: activePiece.y + initialYOff,
    z: activePiece.baseZ + activePiece.liftZ - 0.14,
    scale: 0.01
  });

  useGSAP(
    () => {
      const yOffset = activePiece.kind === 'cross' ? CROSS_CENTER_Y : 0;
      let desiredScale = 1.0;
      if (activePiece.kind === 'small') desiredScale = 0.74;
      else if (activePiece.kind === 'large') desiredScale = 0.98;
      else if (activePiece.kind === 'centerpiece') desiredScale = 1.46;
      else if (activePiece.kind === 'cross') desiredScale = 1.72;

      gsap.to(proxy.current, {
        x: activePiece.x,
        y: activePiece.y + yOffset,
        z: activePiece.baseZ + activePiece.liftZ - 0.14,
        duration: 0.55,
        ease: 'power3.out',
        overwrite: 'auto'
      });

      gsap.fromTo(
        proxy.current,
        { scale: desiredScale * 0.32 },
        {
          scale: desiredScale,
          duration: 0.62,
          ease: 'back.out(1.85)'
        }
      );
    },
    { dependencies: [activePiece.id] }
  );

  useFrame(({ clock }) => {
    const g = groupRef.current;
    if (!g) return;

    const raw = clock.getElapsedTime();
    const animTime = stopMotion ? Math.floor(raw * 11) / 11 : raw;
    const breathe = 1 + Math.sin(animTime * 2.8) * 0.05;

    g.position.set(proxy.current.x, proxy.current.y, proxy.current.z);
    g.scale.setScalar(proxy.current.scale * breathe);

    if (outerStarRef.current) {
      outerStarRef.current.rotation.z = animTime * 0.26;
    }
    if (innerStarRef.current) {
      innerStarRef.current.rotation.z = -animTime * 0.38;
    }
  });

  return (
    <group ref={groupRef}>
      <mesh ref={outerStarRef} geometry={outerGeom} material={backMats} castShadow receiveShadow />
      <mesh
        ref={innerStarRef}
        geometry={innerGeom}
        material={frontMats}
        position={[0, 0, 0.028]}
        castShadow
        receiveShadow
      />
    </group>
  );
};

/**
 * Modelo completo do Terço 3D em estilo Paper Cutout:
 * - Diorama em camadas de fundo
 * - Cordões de algodão trançado gerados proceduralmente via `CatmullRomCurve3`
 * - Halo duplo de papel recortado atrás da peça ativa
 * - 61 peças interativas (`Bead`) sincronizadas via Zustand
 */
export const RosaryModel: React.FC = () => {
  const currentBeadIndex = useRosaryStore((s) => s.currentBeadIndex);
  const isCompleted = useRosaryStore((s) => s.isCompleted);
  const steps = useRosaryStore((s) => s.steps);
  const stopMotion = useRosaryStore((s) => s.stopMotion);

  const factory = useMemo(() => getPaperMaterialFactory(), []);

  // Cordões trançados gerados por CatmullRomCurve3 (coroa + pendente)
  const cordGeometries = useMemo(() => {
    const loopGeom = new THREE.TubeGeometry(ROSARY_LAYOUT.loopCurve, 180, 0.044, 8, false);
    const pendantGeom = new THREE.TubeGeometry(ROSARY_LAYOUT.pendantCurve, 48, 0.044, 8, false);
    return { loopGeom, pendantGeom };
  }, []);

  useEffect(() => {
    return () => {
      cordGeometries.loopGeom.dispose();
      cordGeometries.pendantGeom.dispose();
    };
  }, [cordGeometries]);

  const { activePiece, prayedSet } = useMemo(() => {
    const currentStep = steps[currentBeadIndex] ?? steps[0];
    const prayed = new Set<string>();

    const limit = isCompleted ? steps.length : currentBeadIndex;
    for (let i = 0; i < limit; i++) {
      prayed.add(steps[i].pieceId);
    }

    const piece = ROSARY_LAYOUT.pieceById[currentStep.pieceId] ?? ROSARY_LAYOUT.pieces[0];
    return { activePiece: piece, prayedSet: prayed };
  }, [currentBeadIndex, isCompleted, steps]);

  return (
    <group name="rosary-world">
      <DioramaBackdrop stopMotion={stopMotion} />

      {/* Cordão trançado de barbante artesanal */}
      <group name="rosary-cords">
        <mesh
          geometry={cordGeometries.loopGeom}
          material={factory.twineMaterial}
          position={[0, 0, 0.28]}
          castShadow
          receiveShadow
        />
        <mesh
          geometry={cordGeometries.pendantGeom}
          material={factory.twineMaterial}
          position={[0, 0, 0.28]}
          castShadow
          receiveShadow
        />
      </group>

      {/* Halo de papel recortado que acompanha a conta/etapa atual */}
      <ActivePaperHalo activePiece={activePiece} stopMotion={stopMotion} />

      {/* Peças recortadas do Terço (Cruz, Entremeio, 6 Pai-Nossos, 53 Ave-Marias) */}
      <group name="rosary-pieces">
        {ROSARY_LAYOUT.pieces.map((piece) => {
          let visualState: BeadVisualState = 'unprayed';
          if (!isCompleted && piece.id === activePiece.id) {
            visualState = 'active';
          } else if (prayedSet.has(piece.id)) {
            visualState = 'prayed';
          }

          return (
            <Bead
              key={piece.id}
              piece={piece}
              visualState={visualState}
              stopMotion={stopMotion}
            />
          );
        })}
      </group>
    </group>
  );
};
