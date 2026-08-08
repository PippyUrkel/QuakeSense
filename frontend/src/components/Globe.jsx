import React, { useMemo, useRef, Suspense } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame, useLoader } from '@react-three/fiber'
import { OrbitControls, Stars } from '@react-three/drei'

/* Convert lat/lon (degrees) to a point on a sphere of the given radius. */
function latLonToVector3(lat, lon, radius) {
  const phi = (90 - lat) * (Math.PI / 180)
  const theta = (lon + 180) * (Math.PI / 180)
  return [
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  ]
}

/* Same severity scale as App.jsx's getMagnitudeColor, kept in sync so the
   globe, the map, and the scatter plot all read the same way. */
const getMagnitudeColor = (mag) => {
  if (mag >= 7) return '#7f1d14'
  if (mag >= 6) return '#c44921'
  if (mag >= 4) return '#e0a531'
  if (mag >= 2) return '#b47556'
  return '#7b8b92'
}

/* Textured Earth using only the three assets we actually have:
     /textures/earth/map.jpg     — satellite diffuse (color)
     /textures/earth/clouds.png  — true-alpha cloud layer (converted from a
                                    grayscale jpg — alpha channel IS the cloud mask)
     /textures/earth/plates.png  — thin amber tectonic boundary lines (converted
                                    from a filled choropleth plate map via edge detection)
   No bump or roughness maps — those textures weren't available, so the base
   sphere relies on the diffuse map's own shading plus lighting for depth. */
function TexturedEarth() {
  const base = import.meta.env.BASE_URL // '/QuakeSense/' in production, '/' in dev
  const [diffuse, clouds, plates] = useLoader(THREE.TextureLoader, [
    `${base}textures/earth/map.jpg`,
    `${base}textures/earth/clouds.png`,
    `${base}textures/earth/plates.png`,
  ])

  const cloudsRef = useRef()
  const platesRef = useRef()

  useFrame((_, delta) => {
    if (cloudsRef.current) cloudsRef.current.rotation.y += delta * 0.028
    if (platesRef.current) platesRef.current.rotation.y += delta * 0.021
  })

  return (
    <>
      {/* Base sphere: diffuse color only, no bump/roughness maps available */}
      <mesh>
        <sphereGeometry args={[1, 96, 96]} />
        <meshStandardMaterial map={diffuse} roughness={0.9} metalness={0} />
      </mesh>

      {/* Tectonic plate boundary overlay — thin amber lines, additive so they
          glow softly against both ocean and land rather than sitting as a flat decal */}
      <mesh ref={platesRef} scale={1.004}>
        <sphereGeometry args={[1, 64, 64]} />
        <meshBasicMaterial
          map={plates}
          transparent
          opacity={0.85}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Cloud shell — true alpha now, so this behaves like a normal transparent
          layer (no additive-blending workaround needed) */}
      <mesh ref={cloudsRef} scale={1.014}>
        <sphereGeometry args={[1, 64, 64]} />
        <meshStandardMaterial map={clouds} transparent depthWrite={false} roughness={1} />
      </mesh>
    </>
  )
}

/* Fallback while textures are loading — keeps the globe from popping in empty. */
function EarthFallback() {
  return (
    <mesh>
      <sphereGeometry args={[1, 64, 64]} />
      <meshStandardMaterial color="#26333b" roughness={0.8} metalness={0.15} />
    </mesh>
  )
}

function GlobeMesh({ earthquakes }) {
  const markers = useMemo(
    () =>
      (earthquakes || []).map((eq) => {
        const [lon, lat] = eq.geometry.coordinates
        const mag = eq.properties.mag || 1
        return { pos: latLonToVector3(lat, lon, 1.035), mag }
      }),
    [earthquakes]
  )

  return (
    <group rotation={[0, 0, 0.41]}>
      <Suspense fallback={<EarthFallback />}>
        <TexturedEarth />
      </Suspense>

      {/* Warm rim light catching the limb */}
      <mesh scale={1.008}>
        <sphereGeometry args={[1, 64, 64]} />
        <meshBasicMaterial color="#e0a531" transparent opacity={0.06} side={THREE.BackSide} />
      </mesh>

      {/* Atmosphere glow — two layers for a soft falloff, tied to the app's amber/rust palette */}
      <mesh scale={1.18}>
        <sphereGeometry args={[1, 48, 48]} />
        <meshBasicMaterial
          color="#e0a531"
          transparent
          opacity={0.12}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <mesh scale={1.32}>
        <sphereGeometry args={[1, 48, 48]} />
        <meshBasicMaterial
          color="#c44921"
          transparent
          opacity={0.05}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Earthquake markers — small clay-colored dots with a faint rim, not glowing balls */}
      {markers.map((m, i) => {
        const color = getMagnitudeColor(m.mag)
        const size = 0.011 + Math.min(m.mag, 8) * 0.0042
        return (
          <group key={i} position={m.pos}>
            <mesh>
              <sphereGeometry args={[size, 10, 10]} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={0.22}
                roughness={0.6}
                metalness={0.05}
              />
            </mesh>
            {/* thin rim so markers read against both light and dark terrain */}
            <mesh scale={1.5}>
              <sphereGeometry args={[size, 10, 10]} />
              <meshBasicMaterial color={color} transparent opacity={0.18} side={THREE.BackSide} />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}

export default function Globe({ earthquakes }) {
  return (
    <Canvas camera={{ position: [0, 0, 3], fov: 38 }} dpr={[1, 2]} gl={{ antialias: true, alpha: true }}>
      <fog attach="fog" args={['#161016', 2.6, 5.5]} />
      <hemisphereLight skyColor="#fff1d6" groundColor="#221913" intensity={0.5} />
      <ambientLight intensity={0.25} />
      <directionalLight position={[3, 2, 4]} intensity={1.2} color="#f0c26a" />
      <directionalLight position={[-3, -1, -3]} intensity={0.35} color="#c44921" />
      <Stars radius={70} depth={35} count={2500} factor={2.2} saturation={0} fade speed={0.35} />
      <Suspense fallback={null}>
        <GlobeMesh earthquakes={earthquakes} />
      </Suspense>
      <OrbitControls
        enableZoom={false}
        enablePan={false}
        autoRotate
        autoRotateSpeed={1.1}
        minPolarAngle={Math.PI / 2 - 0.6}
        maxPolarAngle={Math.PI / 2 + 0.6}
      />
    </Canvas>
  )
}

/*
TEXTURES (place under public/textures/earth/) — all three provided in this response:
  map.jpg     — your Blue-Marble-style diffuse, used as-is
  clouds.png  — converted from your grayscale clouds.jpg: RGB=white, alpha=luminance,
                so it's now a real transparent PNG instead of a black-background jpg
  plates.png  — converted from your filled-region plates.png via edge detection:
                thin amber (#e0a531) lines on a transparent background, instead of
                solid pastel plate fills
No bump or roughness maps are used since none were available — the base sphere is
diffuse-only, lit by the hemisphere + two directional lights.
*/