import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'

type Progress = { value: number }

const beamVertex = `
  uniform float uWarp;
  uniform float uSide;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 warped = position;
    float distanceToCentre = abs(position.x + uSide * 5.5);
    float funnel = exp(-pow(distanceToCentre / 2.8, 2.0)) * uWarp;
    warped.y *= 1.0 + funnel * 2.2;
    warped.z += funnel * 2.2;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(warped, 1.0);
  }
`

const beamFragment = `
  uniform float uTime;
  uniform float uSide;
  uniform float uFade;
  uniform float uWarp;
  varying vec2 vUv;

  void main() {
    float distanceToCentre = uSide < 0.0 ? 1.0 - vUv.x : vUv.x;
    float funnel = exp(-pow(distanceToCentre * 5.1, 2.0)) * uWarp;
    float width = mix(0.016, 0.39, pow(distanceToCentre, 0.9)) + funnel * 0.32;
    float y = vUv.y - 0.5 + sin(distanceToCentre * 26.0 - uTime * 2.0) * funnel * 0.08;
    float breathing = 1.0 + 0.07 * sin(distanceToCentre * 17.0 + uTime * 3.5);
    float core = exp(-pow(y / (width * 0.16 * breathing + 0.003), 2.0) * 1.8);
    float halo = exp(-pow(y / (width * 1.05 * breathing + 0.018), 2.0) * 1.35);
    float veil = exp(-pow(y / (width * 1.72 * breathing + 0.035), 2.0) * 1.4);
    float filamentA = exp(-pow((y - sin(distanceToCentre * 20.0 + uTime * 2.6) * width * 0.45) / (width * 0.12 + 0.005), 2.0));
    float filamentB = exp(-pow((y + sin(distanceToCentre * 16.0 + uTime * 2.1 + 1.6) * width * 0.55) / (width * 0.11 + 0.005), 2.0));
    float flicker = 0.93 + 0.07 * sin(distanceToCentre * 22.0 + uTime * 7.0);
    float strength = (core * 0.72 + halo * 0.43 + veil * 0.17 + (filamentA + filamentB) * 0.24) * flicker * uFade;
    vec3 blue = vec3(0.012, 0.24, 0.75);
    vec3 cyan = vec3(0.12, 0.75, 1.0);
    vec3 color = mix(blue, cyan, clamp(core + filamentA * 0.16, 0.0, 1.0));
    gl_FragColor = vec4(color * strength * 1.9, clamp(strength, 0.0, 1.0));
  }
`

function Beam({ side, progress, reducedMotion }: { side: -1 | 1; progress: Progress; reducedMotion: boolean }) {
  const material = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: beamVertex,
    fragmentShader: beamFragment,
    uniforms: {
      uTime: { value: 0 },
      uSide: { value: side },
      uFade: { value: 1 },
      uWarp: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  }), [side])

  useFrame(({ clock }) => {
    material.uniforms.uTime.value = reducedMotion ? 0 : clock.elapsedTime
    material.uniforms.uWarp.value = THREE.MathUtils.smoothstep(progress.value, 0.08, 0.72)
    material.uniforms.uFade.value = 1 - THREE.MathUtils.smoothstep(progress.value, 0.65, 0.94)
  })

  return (
    <mesh position={[side * 5.5, 0, 0]} material={material}>
      <planeGeometry args={[11, 3.8, 96, 24]} />
    </mesh>
  )
}

function BeamParticles({ side, progress, reducedMotion }: { side: -1 | 1; progress: Progress; reducedMotion: boolean }) {
  const count = 180
  const points = useRef<THREE.Points>(null)
  const seeds = useMemo(() => Array.from({ length: count }, (_, i) => ({
    distance: ((i * 0.61803398875) % 1) * 10.8 + 0.15,
    offset: Math.sin(i * 78.233) * 0.35,
    speed: 0.42 + ((i * 0.271828) % 1) * 0.6,
    z: ((i * 0.141421) % 1) * 0.7,
  })), [])
  const positions = useMemo(() => new Float32Array(count * 3), [])

  useFrame(({ clock }) => {
    const t = reducedMotion ? 0 : clock.elapsedTime
    for (let i = 0; i < count; i++) {
      const seed = seeds[i]
      const distance = ((seed.distance - t * seed.speed + 110) % 10.8) + 0.15
      const warp = THREE.MathUtils.smoothstep(progress.value, 0.08, 0.72)
      const funnel = Math.exp(-((distance / 2.8) ** 2)) * warp
      positions[i * 3] = side * distance
      positions[i * 3 + 1] = seed.offset * (0.08 + distance / 10.8) * (1 + funnel * 2.2)
      positions[i * 3 + 2] = seed.z + funnel * 2.2
    }
    const geometry = points.current?.geometry
    if (geometry) {
      geometry.attributes.position.needsUpdate = true
      const material = points.current!.material as THREE.PointsMaterial
      material.opacity = 0.8 * (1 - THREE.MathUtils.smoothstep(progress.value, 0.65, 0.94))
    }
  })

  return (
    <points ref={points}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#47b8ff" size={0.055} sizeAttenuation transparent opacity={0.8} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  )
}

function Proton({ x, progress, reducedMotion }: { x: number; progress: Progress; reducedMotion: boolean }) {
  const group = useRef<THREE.Group>(null)
  const core = useRef<THREE.Group>(null)
  const quarks: [number, number, number][] = [[-0.27, 0.18, 0.13], [0.27, 0.15, -0.08], [0, -0.28, 0.05]]

  useFrame(({ clock }) => {
    const reveal = THREE.MathUtils.smoothstep(progress.value, 0.68, 0.94)
    const separation = THREE.MathUtils.smoothstep(progress.value, 0.74, 1)
    if (group.current) {
      group.current.scale.setScalar(Math.max(0.0001, reveal))
      group.current.position.x = x * separation
      group.current.rotation.y = reducedMotion ? 0.15 : clock.elapsedTime * (x < 0 ? 0.16 : -0.16)
    }
    if (core.current) core.current.rotation.z = reducedMotion ? 0 : clock.elapsedTime * 0.11
  })

  return (
    <group ref={group} position={[0, 0, 0]} scale={0.0001}>
      <mesh>
        <sphereGeometry args={[0.82, 32, 24]} />
        <meshBasicMaterial color="#2870c6" transparent opacity={0.08} depthWrite={false} />
      </mesh>
      <mesh>
        <icosahedronGeometry args={[0.82, 2]} />
        <meshBasicMaterial color="#3ca9ff" wireframe transparent opacity={0.42} depthWrite={false} />
      </mesh>
      <group ref={core}>
        {quarks.map((position, index) => (
          <group key={index} position={position}>
            <mesh>
              <sphereGeometry args={[0.16, 20, 20]} />
              <meshBasicMaterial color={index === 2 ? '#83eaff' : '#288dff'} />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.27, 16, 16]} />
              <meshBasicMaterial color="#338fff" transparent opacity={0.1} depthWrite={false} />
            </mesh>
          </group>
        ))}
      </group>
      {Array.from({ length: 15 }, (_, i) => {
        const angle = i * 2.39996
        const radius = 0.43 + (i % 3) * 0.1
        return (
          <mesh key={i} position={[Math.cos(angle) * radius, Math.sin(angle) * radius, Math.sin(i * 5.1) * 0.37]}>
            <sphereGeometry args={[0.018 + (i % 3) * 0.006, 8, 8]} />
            <meshBasicMaterial color={i % 3 ? '#4caeff' : '#a4efff'} />
          </mesh>
        )
      })}
    </group>
  )
}

function Collision({ progress, reducedMotion }: { progress: Progress; reducedMotion: boolean }) {
  const material = useRef<THREE.MeshBasicMaterial>(null)
  useFrame(({ clock }) => {
    const pulse = reducedMotion ? 0.5 : (Math.sin(clock.elapsedTime * 3.3) + 1) / 2
    const fade = 1 - THREE.MathUtils.smoothstep(progress.value, 0.72, 0.95)
    if (material.current) material.current.opacity = (0.09 + pulse * 0.07) * fade
  })
  return (
    <mesh position={[0, 0, -0.1]}>
      <sphereGeometry args={[0.27, 32, 32]} />
      <meshBasicMaterial ref={material} color="#53b8ff" transparent opacity={0.13} depthWrite={false} blending={THREE.AdditiveBlending} />
    </mesh>
  )
}

function Scene({ progress, reducedMotion }: { progress: Progress; reducedMotion: boolean }) {
  const { camera, size } = useThree()
  const narrowScreen = size.width / size.height < 0.8
  const protonPair = useRef<THREE.Group>(null)
  useFrame(() => {
    const eased = THREE.MathUtils.smoothstep(progress.value, 0.05, 0.84)
    camera.position.z = THREE.MathUtils.lerp(14, narrowScreen ? 9.7 : 6.6, eased)
    const dive = THREE.MathUtils.smoothstep(progress.value, 0.1, 0.72) *
      (1 - THREE.MathUtils.smoothstep(progress.value, 0.76, 1))
    camera.position.y = -1.15 * dive
    camera.lookAt(0, camera.position.y, 0)
    if (protonPair.current) {
      const rise = THREE.MathUtils.smoothstep(progress.value, 0.78, 1)
      protonPair.current.position.y = THREE.MathUtils.lerp(-1.15, -0.65, rise)
    }
  })
  return (
    <>
      <group position={[0, -1.15, 0]}>
        <Beam side={-1} progress={progress} reducedMotion={reducedMotion} />
        <Beam side={1} progress={progress} reducedMotion={reducedMotion} />
        <BeamParticles side={-1} progress={progress} reducedMotion={reducedMotion} />
        <BeamParticles side={1} progress={progress} reducedMotion={reducedMotion} />
        <Collision progress={progress} reducedMotion={reducedMotion} />
      </group>
      <group ref={protonPair} position={[0, -1.15, 0]}>
        <Proton x={-1.42} progress={progress} reducedMotion={reducedMotion} />
        <Proton x={1.42} progress={progress} reducedMotion={reducedMotion} />
      </group>
    </>
  )
}

export default function BeamScene({ progress, reducedMotion }: { progress: Progress; reducedMotion: boolean }) {
  return (
    <Canvas
      className="beam-canvas"
      camera={{ position: [0, 0, 14], fov: 45, near: 0.1, far: 100 }}
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      aria-hidden="true"
    >
      <Scene progress={progress} reducedMotion={reducedMotion} />
    </Canvas>
  )
}
