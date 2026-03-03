'use client';

import { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { useGameStore } from '@/store/gameStore';

function CompanyBuilding({ floors, departments }: { floors: number; departments: { color: string; slug: string }[] }) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.1) * 0.05;
    }
  });

  const floorHeight = 0.6;
  const buildingWidth = 2;

  return (
    <group ref={groupRef} position={[0, 0, 0]}>
      {/* Foundation */}
      <mesh position={[0, -0.15, 0]}>
        <boxGeometry args={[buildingWidth + 0.4, 0.3, buildingWidth + 0.4]} />
        <meshStandardMaterial color="#242834" />
      </mesh>

      {/* Floors */}
      {Array.from({ length: Math.max(1, floors) }).map((_, i) => {
        const dept = departments[i % departments.length];
        const color = dept?.color || '#7C5CFC';
        return (
          <group key={i} position={[0, i * floorHeight + 0.15, 0]}>
            {/* Floor body */}
            <mesh>
              <boxGeometry args={[buildingWidth, floorHeight - 0.05, buildingWidth]} />
              <meshStandardMaterial
                color={color}
                transparent
                opacity={0.6}
                metalness={0.3}
                roughness={0.4}
              />
            </mesh>
            {/* Windows */}
            {[-0.6, -0.2, 0.2, 0.6].map((x) => (
              <mesh key={x} position={[x, 0, buildingWidth / 2 + 0.01]}>
                <planeGeometry args={[0.25, 0.3]} />
                <meshStandardMaterial
                  color="#FFB020"
                  emissive="#FFB020"
                  emissiveIntensity={0.3}
                  transparent
                  opacity={0.7}
                />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* Roof */}
      <mesh position={[0, Math.max(1, floors) * floorHeight + 0.2, 0]}>
        <boxGeometry args={[buildingWidth + 0.1, 0.1, buildingWidth + 0.1]} />
        <meshStandardMaterial color="#1A1D27" />
      </mesh>

      {/* Antenna */}
      {floors >= 5 && (
        <mesh position={[0, Math.max(1, floors) * floorHeight + 0.7, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 1, 8]} />
          <meshStandardMaterial color="#8E8EA0" />
        </mesh>
      )}
    </group>
  );
}

function BackgroundBuilding({ position, height, color }: { position: [number, number, number]; height: number; color: string }) {
  return (
    <mesh position={[position[0], height / 2 - 0.15, position[2]]}>
      <boxGeometry args={[1, height, 1]} />
      <meshStandardMaterial color={color} transparent opacity={0.3} />
    </mesh>
  );
}

function Ground() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.3, 0]}>
      <planeGeometry args={[30, 30]} />
      <meshStandardMaterial color="#0F1117" />
    </mesh>
  );
}

function Roads() {
  return (
    <group>
      {/* Horizontal road */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.29, 3]}>
        <planeGeometry args={[30, 1.5]} />
        <meshStandardMaterial color="#1A1D27" />
      </mesh>
      {/* Vertical road */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[3, -0.29, 0]}>
        <planeGeometry args={[1.5, 30]} />
        <meshStandardMaterial color="#1A1D27" />
      </mesh>
    </group>
  );
}

function Scene({ floors, departments }: { floors: number; departments: { color: string; slug: string }[] }) {
  const bgBuildings = useMemo(() => {
    const buildings: { pos: [number, number, number]; height: number; color: string }[] = [];
    const colors = ['#1A1D27', '#242834', '#1E2130', '#2A2E3F'];
    for (let i = 0; i < 30; i++) {
      const x = (Math.random() - 0.5) * 24;
      const z = (Math.random() - 0.5) * 24;
      // Don't place too close to center
      if (Math.abs(x) < 3 && Math.abs(z) < 3) continue;
      buildings.push({
        pos: [x, 0, z],
        height: 1 + Math.random() * 4,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }
    return buildings;
  }, []);

  return (
    <>
      <ambientLight intensity={0.4} />
      <directionalLight position={[5, 10, 5]} intensity={0.8} color="#E8E8ED" />
      <pointLight position={[0, 5, 0]} intensity={0.5} color="#7C5CFC" />

      <Ground />
      <Roads />
      <CompanyBuilding floors={floors} departments={departments} />

      {bgBuildings.map((b, i) => (
        <BackgroundBuilding key={i} position={b.pos} height={b.height} color={b.color} />
      ))}

      <OrbitControls
        enablePan={false}
        maxPolarAngle={Math.PI / 2.5}
        minPolarAngle={Math.PI / 6}
        minDistance={5}
        maxDistance={20}
        target={[0, 1, 0]}
      />
    </>
  );
}

export default function CityView() {
  const floors = useGameStore((s) => s.floors);
  const departments = useGameStore((s) => s.departments);

  const deptData = departments.map((d) => ({ color: d.color, slug: d.slug }));

  return (
    <div className="w-full h-full min-h-[400px]">
      <Canvas
        camera={{ position: [8, 6, 8], fov: 45 }}
        style={{ background: '#0F1117' }}
      >
        <Scene floors={floors.length} departments={deptData} />
      </Canvas>
    </div>
  );
}
