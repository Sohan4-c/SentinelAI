'use client';

import React, { useRef, useMemo, useEffect, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Sphere, MeshDistortMaterial, Float } from '@react-three/drei';
import * as THREE from 'three';

function SpaceTimePulse({ position, ageFactor, index }: { position: [number, number, number], ageFactor: number, index: number }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  
  // Height based on age - older = taller (further back in time)
  const pulseHeight = 0.1 + (ageFactor * 0.9);

  useEffect(() => {
    if (meshRef.current) meshRef.current.lookAt(0, 0, 0);
    if (glowRef.current) glowRef.current.lookAt(0, 0, 0);
  }, []);

  useFrame((state) => {
    const time = state.clock.getElapsedTime();
    if (glowRef.current && glowRef.current.material instanceof THREE.MeshBasicMaterial) {
      glowRef.current.material.opacity = (Math.sin(time * 3 + index) * 0.2 + 0.4);
    }
  });

  return (
    <group position={position}>
      {/* Core Beam */}
      <mesh ref={meshRef}>
        <boxGeometry args={[0.02, 0.02, pulseHeight]} />
        <meshBasicMaterial color="#00ffff" />
      </mesh>
      {/* Glow effect */}
      <mesh ref={glowRef}>
        <boxGeometry args={[0.05, 0.05, pulseHeight + 0.1]} />
        <meshBasicMaterial color="#00ffff" transparent opacity={0.4} />
      </mesh>
    </group>
  );
}

const CITY_COORDS: Record<string, { lat: number, lng: number }> = {
  "bangalore": { lat: 12.9716, lng: 77.5946 },
  "new york": { lat: 40.7128, lng: -74.0060 },
  "tokyo": { lat: 35.6762, lng: 139.6503 },
  "london": { lat: 51.5074, lng: -0.1278 },
  "paris": { lat: 48.8566, lng: 2.3522 },
  "sydney": { lat: -33.8688, lng: 151.2093 }
};

function getSpherical(lat: number, lng: number, radius = 2) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = (radius * Math.sin(phi) * Math.sin(theta));
  const y = (radius * Math.cos(phi));
  return { x, y, z, phi, theta };
}

function PathogenGlobe() {
  const globeRef = useRef<THREE.Group>(null);
  const gridRef = useRef<THREE.Mesh>(null);
  const [pulses, setPulses] = useState<any[]>([]);
  const [targetCity, setTargetCity] = useState<string | null>(null);
  const [dynamicCoords, setDynamicCoords] = useState<{lat: number, lng: number} | null>(null);

  useEffect(() => {
    const handleUpdate = (e: any) => {
      const { city, memories, coords } = e.detail;
      setTargetCity(city ? city.toLowerCase() : null);
      if (coords) setDynamicCoords(coords);
      setPulses(memories || []);
    };
    window.addEventListener('hindsight-region-update', handleUpdate);
    return () => window.removeEventListener('hindsight-region-update', handleUpdate);
  }, []);

  const gridGeometry = useMemo(() => new THREE.IcosahedronGeometry(2, 15), []);
  
  useFrame((state) => {
    if (globeRef.current && !targetCity && !dynamicCoords) {
      globeRef.current.rotation.y += 0.002;
    }
    
    // Zoom/Lerp camera logic
    const activeCoords = dynamicCoords || (targetCity ? CITY_COORDS[targetCity] : null);
    if (activeCoords) {
      const pos = getSpherical(activeCoords.lat, activeCoords.lng, 4.5); // 4.5 distance for zoom
      const targetPos = new THREE.Vector3(pos.x, pos.y, pos.z);
      state.camera.position.lerp(targetPos, 0.05);
      state.camera.lookAt(0, 0, 0);
    }
  });

  return (
    <group 
      ref={globeRef} 
      onClick={(e) => {
        e.stopPropagation();
        const activeCoords = dynamicCoords || (targetCity ? CITY_COORDS[targetCity] : null);
        if (activeCoords) {
          window.dispatchEvent(new CustomEvent('hindsight-view-switch', { 
            detail: { coords: activeCoords } 
          }));
        } else {
          // Default to Bangalore if clicked without a specific search
          window.dispatchEvent(new CustomEvent('hindsight-view-switch', { 
            detail: { coords: { lat: 12.9716, lng: 77.5946 } } 
          }));
        }
      }}
      onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { document.body.style.cursor = 'grab'; }}
    >
      {/* Core Sphere */}
      <Sphere args={[1.95, 64, 64]}>
        <meshStandardMaterial 
          color="#050505" 
          roughness={0.1} 
          metalness={0.8} 
          emissive="#001133"
          emissiveIntensity={0.5}
        />
      </Sphere>

      {/* Neon Grid */}
      <mesh geometry={gridGeometry} ref={gridRef}>
        <meshBasicMaterial 
          color="#2563eb" 
          wireframe 
          transparent 
          opacity={0.2} 
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Render Space-Time Pulses from Hindsight Memories */}
      {pulses.length > 0 ? pulses.map((pulse, i) => {
        let basePhi = Math.PI / 4;
        let baseTheta = Math.PI / 4;
        
        const activeCoords = dynamicCoords || (targetCity ? CITY_COORDS[targetCity] : null);
        if (activeCoords) {
          const s = getSpherical(activeCoords.lat, activeCoords.lng, 2);
          basePhi = s.phi;
          baseTheta = s.theta;
        }

        // Distribute pulses in a localized cluster
        const clusterOffset = 0.1;
        const phi = basePhi + (Math.random() - 0.5) * clusterOffset; 
        const theta = baseTheta + (Math.random() - 0.5) * clusterOffset;
        
        const x = -(2 * Math.sin(phi) * Math.cos(theta));
        const z = (2 * Math.sin(phi) * Math.sin(theta));
        const y = (2 * Math.cos(phi));
        
        const ageFactor = i / pulses.length; 

        return <SpaceTimePulse key={i} index={i} position={[x, y, z]} ageFactor={ageFactor} />;
      }) : (
        // Render Empty Hotspots when no active search
        [...Array(12)].map((_, i) => {
          const phi = Math.acos(-1 + (2 * i) / 12);
          const theta = Math.sqrt(12 * Math.PI) * phi;
          const x = 2 * Math.cos(theta) * Math.sin(phi);
          const y = 2 * Math.sin(theta) * Math.sin(phi);
          const z = 2 * Math.cos(phi);
          return (
            <mesh key={`default-${i}`} position={[x, y, z]}>
              <sphereGeometry args={[0.04, 16, 16]} />
              <meshBasicMaterial color="#f97316" />
            </mesh>
          );
        })
      )}

      {/* Atmosphere Glow */}
      <Sphere args={[2.1, 64, 64]}>
        <meshBasicMaterial 
          color="#2563eb" 
          transparent 
          opacity={0.05} 
          side={THREE.BackSide} 
        />
      </Sphere>
    </group>
  );
}

export default function Globe() {
  return (
    <div className="w-full h-full min-h-[500px] cursor-grab active:cursor-grabbing">
      <Canvas camera={{ position: [0, 0, 6], fov: 45 }}>
        <ambientLight intensity={0.2} />
        <pointLight position={[10, 10, 10]} intensity={1} color="#2563eb" />
        <pointLight position={[-10, -10, -10]} intensity={0.5} color="#f97316" />
        
        <PathogenGlobe />
        
        <OrbitControls 
          enableZoom={false} 
          enablePan={false}
          autoRotate={false}
          minPolarAngle={0}
          maxPolarAngle={Math.PI}
        />
      </Canvas>
    </div>
  );
}
