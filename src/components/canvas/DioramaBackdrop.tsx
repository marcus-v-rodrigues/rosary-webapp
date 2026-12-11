import React, { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getPaperMaterialFactory } from '../../lib/paperTextures';
import {
  createExtrudedPaperGeometry,
  createHandCutCircleShape,
  createLeafShape,
  createPaperPineShape,
  createRollingHillShape,
  createScallopedShape,
  createStarburstShape
} from '../../lib/cutoutShapes';

interface DioramaBackdropProps {
  stopMotion: boolean;
}

const STAR_SPECS: ReadonlyArray<[number, number, number, number]> = [
  [-7.4, 5.8, 0.18, 0.11],
  [-5.3, 6.5, 0.13, 0.10],
  [-3.1, 7.1, 0.16, 0.11],
  [2.7, 6.9, 0.14, 0.11],
  [4.4, 6.2, 0.19, 0.12],
  [8.2, 3.6, 0.14, 0.10],
  [-8.3, 2.2, 0.15, 0.10],
  [7.8, -0.6, 0.12, 0.10],
  [-6.9, -2.4, 0.13, 0.10],
  [5.8, -4.1, 0.14, 0.10]
];

const LEAF_ANGLES = [-0.55, -0.15, 0.28, 0.68];

/**
 * Cenário Diorama em camadas de papel recortado (céu noturno fibroso, colinas,
 * lua amarela hachurada a lápis de cor, estrelinhas, pinheiros e moldura de folhagens).
 */
export const DioramaBackdrop: React.FC<DioramaBackdropProps> = memo(({ stopMotion }) => {
  const moonRef = useRef<THREE.Mesh>(null);
  const starRefs = useRef<Array<THREE.Mesh | null>>([]);

  const factory = useMemo(() => getPaperMaterialFactory(), []);

  const assets = useMemo(() => {
    const disposable: THREE.BufferGeometry[] = [];
    const track = <T extends THREE.BufferGeometry>(g: T): T => {
      disposable.push(g);
      return g;
    };

    const bgMat = factory.getBackdropMaterial('#1b2e47', 4.2, 3.0);
    const hillBackMats = factory.getCutoutMaterials('#213954', { seed: 601, repeat: 0.16 });
    const hillFrontMats = factory.getCutoutMaterials('#475f48', { seed: 602, repeat: 0.18 });
    const moonMats = factory.getCutoutMaterials('#f0c857', {
      hatched: true,
      seed: 610,
      repeat: 0.36,
      emissive: '#755210',
      emissiveIntensity: 0.14
    });
    const starMats = factory.getCutoutMaterials('#f3dfb0', { seed: 620, repeat: 0.5 });

    const pineFarMats = factory.getCutoutMaterials('#294957', { seed: 630, repeat: 0.22 });
    const pineMidMats = factory.getCutoutMaterials('#3b5d56', { seed: 631, repeat: 0.22 });
    const bushNearMats = factory.getCutoutMaterials('#5c7651', { seed: 632, repeat: 0.22 });
    const darkBushMats = factory.getCutoutMaterials('#31493c', { seed: 633, repeat: 0.22 });
    const oliveMats = factory.getCutoutMaterials('#6a825c', { seed: 720, repeat: 0.3 });

    const bgGeom = track(new THREE.PlaneGeometry(38, 28));
    const hillBackGeom = track(
      createExtrudedPaperGeometry(createRollingHillShape(-19, 19, -12, -5.2, 601), 0.04, 0.004)
    );
    const hillFrontGeom = track(
      createExtrudedPaperGeometry(
        createRollingHillShape(-19, 19, -13, -7.8, 602, 0.65),
        0.045,
        0.005
      )
    );
    const moonGeom = track(
      createExtrudedPaperGeometry(createHandCutCircleShape(1.22, 38, 610, 0.025), 0.045, 0.004)
    );

    const starGeoms = STAR_SPECS.map(([x, y, r, z], idx) => ({
      x,
      y,
      z,
      rotZ: idx * 0.5,
      geom: track(
        createExtrudedPaperGeometry(createStarburstShape(r, r * 0.42, 5, 620 + idx), 0.028, 0.0025)
      )
    }));

    const treeConfigs = [
      { x: -8.6, y: -7.8, scale: 1.55, z: 0.11, mats: pineFarMats, seed: 701 },
      { x: -10.5, y: -7.2, scale: 2.05, z: 0.18, mats: pineMidMats, seed: 702 },
      { x: -6.9, y: -8.1, scale: 1.15, z: 0.13, mats: pineFarMats, seed: 703 },
      { x: 8.8, y: -7.6, scale: 1.65, z: 0.11, mats: pineFarMats, seed: 704 },
      { x: 10.6, y: -7.0, scale: 2.15, z: 0.18, mats: pineMidMats, seed: 705 },
      { x: 7.2, y: -8.2, scale: 1.05, z: 0.13, mats: pineFarMats, seed: 706 }
    ].map((cfg) => ({
      ...cfg,
      geom: track(
        createExtrudedPaperGeometry(createPaperPineShape(cfg.scale, cfg.seed), 0.044, 0.004)
      )
    }));

    const bushConfigs = [
      { x: -9.8, y: -7.5, rx: 3.1, ry: 2.1, z: 0.24, mats: darkBushMats, seed: 711 },
      { x: -6.4, y: -8.4, rx: 2.6, ry: 1.5, z: 0.20, mats: bushNearMats, seed: 712 },
      { x: 9.8, y: -7.4, rx: 3.2, ry: 2.0, z: 0.24, mats: darkBushMats, seed: 713 },
      { x: 6.6, y: -8.4, rx: 2.5, ry: 1.5, z: 0.20, mats: bushNearMats, seed: 714 },
      { x: -10.2, y: 7.4, rx: 3.5, ry: 2.2, z: 0.22, mats: bushNearMats, seed: 715 },
      { x: 10.4, y: 7.6, rx: 3.4, ry: 2.1, z: 0.22, mats: darkBushMats, seed: 716 }
    ].map((cfg) => ({
      ...cfg,
      geom: track(
        createExtrudedPaperGeometry(
          createScallopedShape(cfg.rx, 9, 0.18, cfg.seed, cfg.ry / cfg.rx),
          0.048,
          0.005
        )
      )
    }));

    const leafGeoms = LEAF_ANGLES.map((ang, idx) => {
      const len = 1.05 + (idx % 2) * 0.25;
      return {
        ang,
        pos: [idx * 0.12, idx * 0.32 - 0.5, idx * 0.018] as [number, number, number],
        geom: track(createExtrudedPaperGeometry(createLeafShape(len), 0.032, 0.003))
      };
    });

    return {
      disposable,
      bgGeom,
      bgMat,
      hillBackGeom,
      hillBackMats,
      hillFrontGeom,
      hillFrontMats,
      moonGeom,
      moonMats,
      starGeoms,
      starMats,
      treeConfigs,
      bushConfigs,
      leafGeoms,
      oliveMats
    };
  }, [factory]);

  useEffect(() => {
    return () => {
      assets.disposable.forEach((g) => g.dispose());
    };
  }, [assets]);

  useFrame(({ clock }) => {
    const raw = clock.getElapsedTime();
    const animTime = stopMotion ? Math.floor(raw * 11) / 11 : raw;

    if (moonRef.current) {
      moonRef.current.rotation.z = Math.sin(animTime * 0.4) * 0.03;
    }

    starRefs.current.forEach((star, i) => {
      if (!star) return;
      const s = 1 + Math.sin(animTime * 1.6 + i * 1.3) * 0.08;
      star.scale.setScalar(s);
    });
  });

  return (
    <group name="diorama-backdrop">
      <mesh geometry={assets.bgGeom} material={assets.bgMat} position={[0, -0.4, 0]} receiveShadow />

      <mesh
        geometry={assets.hillBackGeom}
        material={assets.hillBackMats}
        position={[0, 0, 0.04]}
        castShadow
        receiveShadow
      />
      <mesh
        geometry={assets.hillFrontGeom}
        material={assets.hillFrontMats}
        position={[0, 0, 0.10]}
        castShadow
        receiveShadow
      />

      <mesh
        ref={moonRef}
        geometry={assets.moonGeom}
        material={assets.moonMats}
        position={[6.4, 5.15, 0.16]}
        castShadow
        receiveShadow
      />

      {assets.starGeoms.map((st, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            starRefs.current[idx] = el;
          }}
          geometry={st.geom}
          material={assets.starMats}
          position={[st.x, st.y, st.z]}
          rotation={[0, 0, st.rotZ]}
          castShadow
          receiveShadow
        />
      ))}

      {assets.treeConfigs.map((tree) => (
        <mesh
          key={tree.seed}
          geometry={tree.geom}
          material={tree.mats}
          position={[tree.x, tree.y, tree.z]}
          castShadow
          receiveShadow
        />
      ))}

      {assets.bushConfigs.map((bush) => (
        <mesh
          key={bush.seed}
          geometry={bush.geom}
          material={bush.mats}
          position={[bush.x, bush.y, bush.z]}
          castShadow
          receiveShadow
        />
      ))}

      {/* Ramos de oliveira recortados emoldurando as laterais do terço */}
      <group position={[-7.6, 1.4, 0.16]} rotation={[0, 0, -0.25]}>
        {assets.leafGeoms.map((lf, idx) => (
          <mesh
            key={idx}
            geometry={lf.geom}
            material={assets.oliveMats}
            position={lf.pos}
            rotation={[0, 0, lf.ang]}
            castShadow
            receiveShadow
          />
        ))}
      </group>

      <group position={[7.7, 0.8, 0.16]} rotation={[0, 0, 0.22]} scale={[-1, 1, 1]}>
        {assets.leafGeoms.map((lf, idx) => (
          <mesh
            key={idx}
            geometry={lf.geom}
            material={assets.oliveMats}
            position={lf.pos}
            rotation={[0, 0, lf.ang]}
            castShadow
            receiveShadow
          />
        ))}
      </group>
    </group>
  );
});

DioramaBackdrop.displayName = 'DioramaBackdrop';
