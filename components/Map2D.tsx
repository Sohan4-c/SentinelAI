'use client';

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { GoogleMap, useJsApiLoader, Circle } from '@react-google-maps/api';
import { regionManager } from '@/lib/geo/RegionManager';

const containerStyle = {
  width: '100%',
  height: '100%',
  borderRadius: '1.5rem'
};

const defaultCenter = {
  lat: 12.9716,
  lng: 77.5946
};

const darkMapStyle = [
  { elementType: 'geometry', stylers: [{ color: '#242f3e' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#242f3e' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#746855' }] },
  {
    featureType: 'administrative.locality',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#d59563' }]
  },
  {
    featureType: 'poi',
    elementType: 'labels',
    stylers: [{ visibility: 'off' }]
  },
  {
    featureType: 'road',
    elementType: 'geometry',
    stylers: [{ color: '#38414e' }]
  },
  {
    featureType: 'road',
    elementType: 'geometry.stroke',
    stylers: [{ color: '#212a37' }]
  },
  {
    featureType: 'road',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#9ca5b3' }]
  },
  {
    featureType: 'water',
    elementType: 'geometry',
    stylers: [{ color: '#17263c' }]
  },
  {
    featureType: 'water',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#515c6d' }]
  },
  {
    featureType: 'water',
    elementType: 'labels.text.stroke',
    stylers: [{ color: '#17263c' }]
  },
  {
    featureType: 'transit',
    stylers: [{ visibility: 'off' }]
  }
];

// ─── 3D Pulse Renderer ────────────────────────────────────────────────────
// Uses @googlemaps/three to draw neon pulses directly on the 2D map
function initThreeOverlay(
  map: google.maps.Map,
  anchorCoords: { lat: number; lng: number },
  memories: any[]
) {
  // Dynamic import to avoid SSR issues
  const THREE = require('three');
  const { ThreeJSOverlayView, latLngToVector3Relative } = require('@googlemaps/three');

  const anchor = { lat: anchorCoords.lat, lng: anchorCoords.lng, altitude: 0 };
  const overlay = new ThreeJSOverlayView({
    map,
    anchor,
    animationMode: 'always',
    addDefaultLighting: true,
  });

  renderPulses(overlay.scene, anchor, memories, THREE, latLngToVector3Relative);
  overlay.requestRedraw();

  return overlay;
}

/**
 * renderPulses — Takes Hindsight memories and draws glowing 3D pulses
 * on the map using the Z-axis to represent time.
 * 
 * X/Y: Lat/Lng transformed via latLngToVector3Relative
 * Z-Axis (Time): altitude = (currentTime - memoryTime) * 0.1
 * Style: MeshStandardMaterial with emissive: 0xff4500 for red 'infection' glow
 */
function renderPulses(
  scene: any,
  anchor: google.maps.LatLngAltitudeLiteral,
  memories: any[],
  THREE: any,
  latLngToVector3Relative: any
) {
  // Clear previous pulses
  while (scene.children.length > 0) {
    const child = scene.children[0];
    if (child.geometry) child.geometry.dispose();
    if (child.material) child.material.dispose();
    scene.remove(child);
  }

  if (!memories || memories.length === 0) return;

  const now = Date.now();

  memories.forEach((memory: any, i: number) => {
    // Distribute pulses in a ~500m radius cluster around the anchor
    const offsetLat = (Math.random() - 0.5) * 0.008;
    const offsetLng = (Math.random() - 0.5) * 0.008;

    // Z-Axis (Time): altitude = (currentTime - memoryTime) * 0.1
    const memoryTime = memory.created_at || now;
    const timeDeltaSeconds = (now - memoryTime) / 1000;
    const altitude = timeDeltaSeconds * 0.1; // Higher = further back in time

    const pulsePos = {
      lat: anchor.lat + offsetLat,
      lng: anchor.lng + offsetLng,
      altitude: altitude,
    };

    // ─── Primary Infection Sphere ──────────────────────────────────
    const sphereGeo = new THREE.SphereGeometry(20, 24, 24);
    const sphereMat = new THREE.MeshStandardMaterial({
      color: 0xff4500,
      emissive: 0xff4500,
      emissiveIntensity: 1.8,
      transparent: true,
      opacity: 0.85,
      roughness: 0.3,
      metalness: 0.1,
    });
    const sphereMesh = new THREE.Mesh(sphereGeo, sphereMat);

    const worldPos = latLngToVector3Relative(pulsePos, anchor);
    sphereMesh.position.copy(worldPos);
    scene.add(sphereMesh);

    // ─── Outer Glow Halo ───────────────────────────────────────────
    const glowGeo = new THREE.SphereGeometry(35, 16, 16);
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0xff4500,
      transparent: true,
      opacity: 0.12,
    });
    const glowMesh = new THREE.Mesh(glowGeo, glowMat);
    glowMesh.position.copy(worldPos);
    scene.add(glowMesh);

    // ─── Vertical Stem (connecting to ground) ──────────────────────
    if (altitude > 5) {
      const stemGeo = new THREE.CylinderGeometry(2, 2, altitude, 6);
      const stemMat = new THREE.MeshBasicMaterial({
        color: 0xff4500,
        transparent: true,
        opacity: 0.25,
      });
      const stemMesh = new THREE.Mesh(stemGeo, stemMat);
      const groundPos = latLngToVector3Relative(
        { lat: pulsePos.lat, lng: pulsePos.lng, altitude: altitude / 2 },
        anchor
      );
      stemMesh.position.copy(groundPos);
      scene.add(stemMesh);
    }
  });
}

// ─── Main Component ───────────────────────────────────────────────────────
export function Map2D({ center }: { center?: { lat: number, lng: number } }) {
  const { isLoaded, loadError } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || ''
  });

  const [mapInstance, setMapInstance] = useState<google.maps.Map | null>(null);
  const [currentCenter, setCurrentCenter] = useState(center || defaultCenter);
  const [isPanning, setIsPanning] = useState(false);
  const [memories, setMemories] = useState<any[]>([]);
  const overlayRef = useRef<any>(null);

  useEffect(() => {
    if (center) {
      setCurrentCenter(center);
    }
  }, [center]);

  // Listen for global memory updates (from RegionManager or search bar)
  useEffect(() => {
    const onRegionUpdate = (e: any) => {
      const { memories: mems, coords } = e.detail;
      if (mems) setMemories(mems);
      if (coords) setCurrentCenter(coords);
    };
    window.addEventListener('hindsight-region-update', onRegionUpdate);
    return () => window.removeEventListener('hindsight-region-update', onRegionUpdate);
  }, []);

  // Initialize or update 3D overlay when map or memories change
  useEffect(() => {
    if (!mapInstance || memories.length === 0) return;

    // Clean up previous overlay
    if (overlayRef.current) {
      try { overlayRef.current.setMap(null); } catch {}
    }

    try {
      overlayRef.current = initThreeOverlay(mapInstance, currentCenter, memories);
    } catch (err) {
      console.warn('[Map2D] ThreeJS overlay init error:', err);
    }

    return () => {
      if (overlayRef.current) {
        try { overlayRef.current.setMap(null); } catch {}
      }
    };
  }, [mapInstance, memories, currentCenter]);

  const onIdle = useCallback(async () => {
    if (mapInstance && !isPanning) {
      const centerPos = mapInstance.getCenter();
      if (!centerPos) return;
      const lat = centerPos.lat();
      const lng = centerPos.lng();

      setCurrentCenter({ lat, lng });

      const city = await regionManager.getCityFromCoordinates(lat, lng);
      if (city) {
        try {
          const res = await fetch(`/api/hindsight/recall?city=${encodeURIComponent(city)}`);
          const data = await res.json();
          const items = data.items || [];
          setMemories(items);
          window.dispatchEvent(new CustomEvent('hindsight-region-update', { 
            detail: { city, memories: items, coords: { lat, lng } } 
          }));
        } catch(err) {
          console.error(err);
        }
      }
    }
  }, [mapInstance, isPanning]);

  if (loadError) {
    return <div className="text-red-500 flex items-center justify-center h-full">Map failed to load. Check API Key.</div>;
  }

  return isLoaded ? (
    <div className="w-full h-full min-h-[500px] relative rounded-3xl overflow-hidden border border-white/10 shadow-[0_0_40px_rgba(37,99,235,0.15)]">
      <GoogleMap
        mapContainerStyle={containerStyle}
        center={currentCenter}
        zoom={13}
        onLoad={(map) => {
          setMapInstance(map);
          // Enable WebGL overlay support
          (map as any).setTilt?.(45);
        }}
        onDragStart={() => setIsPanning(true)}
        onDragEnd={() => setIsPanning(false)}
        onIdle={onIdle}
        options={{
          styles: darkMapStyle,
          disableDefaultUI: true,
          zoomControl: true,
          mapId: '', // Required for WebGL features on some setups
        }}
      >
        <Circle
          center={currentCenter}
          radius={2000}
          options={{
            strokeColor: '#00ffff',
            strokeOpacity: 0.6,
            strokeWeight: 2,
            fillColor: '#00ffff',
            fillOpacity: 0.08,
          }}
        />
      </GoogleMap>

      {/* Overlay HUD */}
      <div className="absolute bottom-4 left-4 bg-black/70 backdrop-blur-md border border-white/10 rounded-xl px-4 py-2 pointer-events-none">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full bg-cyan-400 animate-pulse" />
            <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest">
              {memories.length} Active Pulses
            </span>
          </div>
          <div className="w-px h-4 bg-white/10" />
          <span className="text-[10px] font-mono text-gray-500 uppercase tracking-widest">
            {currentCenter.lat.toFixed(4)}°N, {currentCenter.lng.toFixed(4)}°E
          </span>
        </div>
      </div>
    </div>
  ) : (
    <div className="w-full h-full min-h-[500px] flex items-center justify-center bg-black/50 border border-white/10 rounded-3xl shadow-[0_0_40px_rgba(37,99,235,0.1)]">
      <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
    </div>
  );
}
