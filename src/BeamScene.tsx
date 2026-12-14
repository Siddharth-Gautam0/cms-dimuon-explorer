import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'

type Progress = { value: number }
export type QuarkAnchor = { id: string; x: number; y: number }
type QuarkAnchorUpdate = (anchors: QuarkAnchor[]) => void

const beamVertex = `
  uniform float uWarp;
  uniform float uSide;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 warped = position;
    float distanceToCentre = abs(position.x + uSide * 5.5);
    float funnel = exp(-pow(distanceToCentre / 2.8, 2.0)) * uWarp;
    warped.y *= 1.0 + uWarp * 0.65 * smoothstep(0.0, 6.0, distanceToCentre);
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
    float width = mix(0.016, 0.39, pow(distanceToCentre, 0.9));
    float y = vUv.y - 0.5;
    float spread = pow(distanceToCentre, 0.72);
    float breathing = 1.0 + 0.07 * sin(distanceToCentre * 17.0 + uTime * 3.5);
    float core = exp(-pow(y / (width * 0.16 * breathing + 0.003), 2.0) * 1.8);
    float halo = exp(-pow(y / (width * 1.05 * breathing + 0.018), 2.0) * 1.35);
    float veil = exp(-pow(y / (width * 1.72 * breathing + 0.035), 2.0) * 1.4);
    float filamentA = exp(-pow((y - sin(distanceToCentre * 20.0 + uTime * 2.6) * width * 0.45) / (width * 0.12 + 0.005), 2.0));
    float filamentB = exp(-pow((y + sin(distanceToCentre * 16.0 + uTime * 2.1 + 1.6) * width * 0.55) / (width * 0.11 + 0.005), 2.0));
    float rayA = exp(-pow((abs(y) - spread * 0.12) / (0.006 + distanceToCentre * 0.01), 2.0));
    float rayB = exp(-pow((abs(y) - spread * 0.26) / (0.008 + distanceToCentre * 0.014), 2.0));
    float rayC = exp(-pow((abs(y) - spread * 0.39) / (0.009 + distanceToCentre * 0.016), 2.0));
    float aura = exp(-pow(distanceToCentre / 0.07, 2.0) - pow(y / 0.11, 2.0)) * uWarp;
    float flash = exp(-pow(distanceToCentre / 0.017, 2.0) - pow(y / 0.035, 2.0)) * uWarp;
    float flicker = 0.93 + 0.07 * sin(distanceToCentre * 22.0 + uTime * 7.0);
    float strength = (core * 0.72 + halo * 0.43 + veil * 0.17 + (filamentA + filamentB) * 0.24 + uWarp * (rayA * 0.25 + rayB * 0.3 + rayC * 0.2) + aura * 0.35 + flash * 1.4) * flicker * uFade;
    vec3 blue = vec3(0.012, 0.24, 0.75);
    vec3 cyan = mix(vec3(0.12, 0.75, 1.0), vec3(0.03, 0.48, 1.0), uWarp);
    vec3 color = mix(blue, cyan, clamp(core + filamentA * 0.16, 0.0, 1.0));
    color = mix(color, vec3(0.82, 0.96, 1.0), clamp(flash * 1.3, 0.0, 1.0));
    gl_FragColor = vec4(color * strength * mix(1.9, 1.45, uWarp), clamp(strength, 0.0, 1.0));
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
    material.uniforms.uWarp.value = THREE.MathUtils.smoothstep(progress.value, 0.08, 0.78)
    material.uniforms.uFade.value = 1 - THREE.MathUtils.smoothstep(progress.value, 0.8, 0.98)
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
      const warp = THREE.MathUtils.smoothstep(progress.value, 0.08, 0.78)
      const funnel = Math.exp(-((distance / 2.8) ** 2)) * warp
      positions[i * 3] = side * distance
      positions[i * 3 + 1] = seed.offset * (0.08 + distance / 10.8) * (1 + warp * 0.65 * THREE.MathUtils.smoothstep(distance, 0, 6))
      positions[i * 3 + 2] = seed.z + funnel * 2.2
    }
    const geometry = points.current?.geometry
    if (geometry) {
      geometry.attributes.position.needsUpdate = true
      const material = points.current!.material as THREE.PointsMaterial
      material.opacity = 0.8 * (1 - THREE.MathUtils.smoothstep(progress.value, 0.8, 0.98))
    }
  })

  return (
    <points ref={points}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#47b8ff" size={0.038} sizeAttenuation transparent opacity={0.8} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  )
}

function Proton({ x, progress, isolate, clash, reducedMotion, onQuarkPositions }: { x: number; progress: Progress; isolate: Progress; clash: Progress; reducedMotion: boolean; onQuarkPositions: QuarkAnchorUpdate }) {
  const group = useRef<THREE.Group>(null)
  const core = useRef<THREE.Group>(null)
  const seaPair = useRef<THREE.Group>(null)
  const quarkRefs = useRef<THREE.Group[]>([])
  const worldPosition = useMemo(() => new THREE.Vector3(), [])
  const collisionTarget = useMemo(() => new THREE.Vector3(0, -0.65, 0.2), [])
  const localTarget = useMemo(() => new THREE.Vector3(), [])
  const restingPosition = useMemo(() => new THREE.Vector3(), [])
  const fadingMaterials = useRef<{ material: THREE.MeshBasicMaterial; opacity: number }[]>([])
  const { camera, size } = useThree()
  const isLeft = x < 0
  const ids = isLeft ? ['left-u1', 'left-u2', 'left-d'] : ['right-u1', 'right-u2', 'right-d', 'right-ubar']
  const quarks: [number, number, number][] = [[-0.42, 0.27, 0.13], [0.27, 0.15, -0.08], [0, -0.28, 0.05]]

  useFrame(({ clock }) => {
    const time = reducedMotion ? 0 : clock.elapsedTime
    const reveal = THREE.MathUtils.smoothstep(progress.value, 0.83, 0.98)
    const separation = THREE.MathUtils.smoothstep(progress.value, 0.85, 1)
    if (group.current) {
      group.current.scale.setScalar(Math.max(0.0001, reveal))
      group.current.position.x = x * separation
      group.current.rotation.y = reducedMotion ? 0.15 : Math.sin(time * 0.4) * 0.24
    }
    if (core.current) core.current.rotation.z = Math.sin(time * 0.45) * 0.1
    quarks.forEach((position, index) => {
      const quark = quarkRefs.current[index]
      if (quark) quark.position.set(position[0] + Math.sin(time * 0.7 + index * 1.8) * 0.035, position[1] + Math.cos(time * 0.6 + index * 2.2) * 0.035, position[2])
    })
    if (seaPair.current) {
      seaPair.current.position.set(0.4 + Math.cos(time * 0.65) * 0.07, 0.34 + Math.sin(time * 0.7) * 0.06, 0.18)
      seaPair.current.rotation.z = time * 0.35
    }
    const selected = quarkRefs.current[isLeft ? 0 : 3]
    if (group.current && selected) {
      if (fadingMaterials.current.length === 0) {
        group.current.traverse((object) => {
          if (!(object instanceof THREE.Mesh) || selected.getObjectById(object.id)) return
          const material = object.material
          if (material instanceof THREE.MeshBasicMaterial) {
            material.transparent = true
            material.depthWrite = false
            fadingMaterials.current.push({ material, opacity: material.opacity })
          }
        })
      }
      const remainder = 1 - THREE.MathUtils.smoothstep(isolate.value, 0.04, 0.92)
      fadingMaterials.current.forEach(({ material, opacity }) => { material.opacity = opacity * remainder })

      if (isLeft) restingPosition.copy(selected.position)
      else restingPosition.set(0, 0, 0)
      group.current.updateWorldMatrix(true, true)
      localTarget.copy(collisionTarget)
      selected.parent?.worldToLocal(localTarget)
      const rush = THREE.MathUtils.smoothstep(clash.value, 0.04, 0.24)
      selected.position.lerpVectors(restingPosition, localTarget, rush)
      selected.scale.setScalar(Math.max(0.0001, 1 - THREE.MathUtils.smoothstep(clash.value, 0.23, 0.32)))
    }
    if (group.current && reveal > 0.01) {
      group.current.updateWorldMatrix(true, true)
      const anchors = ids.flatMap((id, index) => {
        const quark = quarkRefs.current[index]
        if (!quark) return []
        quark.getWorldPosition(worldPosition).project(camera)
        return [{ id, x: (worldPosition.x * 0.5 + 0.5) * size.width, y: (0.5 - worldPosition.y * 0.5) * size.height }]
      })
      onQuarkPositions(anchors)
    }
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
          <group key={index} position={position} ref={(node) => { if (node) quarkRefs.current[index] = node }}>
            <mesh>
              <sphereGeometry args={[0.16, 20, 20]} />
              <meshBasicMaterial color={isLeft && index === 0 ? '#b9f3ff' : index === 2 ? '#83eaff' : '#288dff'} />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.27, 16, 16]} />
              <meshBasicMaterial color={isLeft && index === 0 ? '#a9ecff' : '#338fff'} transparent opacity={isLeft && index === 0 ? 0.23 : 0.1} depthWrite={false} />
            </mesh>
          </group>
        ))}
        {!isLeft && (
          <group ref={seaPair} position={[0.4, 0.34, 0.18]}>
            <mesh position={[-0.17, 0.09, -0.1]}>
              <sphereGeometry args={[0.085, 16, 16]} />
              <meshBasicMaterial color="#69a8ff" transparent opacity={0.7} />
            </mesh>
            <group ref={(node) => { if (node) quarkRefs.current[3] = node }}>
              <mesh>
                <sphereGeometry args={[0.12, 20, 20]} />
                <meshBasicMaterial color="#ffd0a3" />
              </mesh>
              <mesh>
                <sphereGeometry args={[0.23, 16, 16]} />
                <meshBasicMaterial color="#ffaf70" transparent opacity={0.2} depthWrite={false} />
              </mesh>
            </group>
          </group>
        )}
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

function ImpactSpark({ clash, reducedMotion }: { clash: Progress; reducedMotion: boolean }) {
  const group = useRef<THREE.Group>(null)
  const core = useRef<THREE.MeshBasicMaterial>(null)
  const rings = useRef<THREE.MeshBasicMaterial[]>([])
  const rays = useRef<THREE.MeshBasicMaterial[]>([])
  useFrame(({ clock }) => {
    const appear = THREE.MathUtils.smoothstep(clash.value, 0.2, 0.26)
    const vanish = 1 - THREE.MathUtils.smoothstep(clash.value, 0.55, 0.78)
    const light = appear * vanish
    if (group.current) {
      group.current.scale.setScalar(Math.max(0.0001, 0.4 + appear * 1.7))
      group.current.rotation.z = reducedMotion ? 0 : clock.elapsedTime * 0.45
    }
    if (core.current) core.current.opacity = light
    rings.current.forEach((material, index) => { if (material) material.opacity = light * (index === 0 ? 0.72 : 0.45) })
    rays.current.forEach((material) => { if (material) material.opacity = light * 0.75 })
  })
  return (
    <group ref={group} position={[0, -0.65, 0.2]} scale={0.0001}>
      <mesh>
        <sphereGeometry args={[0.18, 32, 32]} />
        <meshBasicMaterial ref={core} color="#ffffff" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      {[0, 1].map((index) => (
        <mesh key={index} rotation={[0, 0, index * Math.PI / 4]}>
          <ringGeometry args={[0.21 + index * 0.13, 0.24 + index * 0.13, 64]} />
          <meshBasicMaterial ref={(node) => { if (node) rings.current[index] = node }} color={index ? '#43baff' : '#e7faff'} transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
        </mesh>
      ))}
      {Array.from({ length: 12 }, (_, index) => {
        const angle = index * Math.PI / 6
        const radius = index % 3 === 0 ? 0.58 : 0.46
        return (
          <mesh key={`ray-${index}`} position={[Math.cos(angle) * radius, Math.sin(angle) * radius, 0]} rotation={[0, 0, angle]}>
            <boxGeometry args={[index % 3 === 0 ? 0.38 : 0.26, 0.009, 0.009]} />
            <meshBasicMaterial ref={(node) => { if (node) rays.current[index] = node }} color={index % 3 === 0 ? '#ffffff' : '#75cbff'} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
        )
      })}
    </group>
  )
}

function ZBoson({ clash, reducedMotion, onQuarkPositions }: { clash: Progress; reducedMotion: boolean; onQuarkPositions: QuarkAnchorUpdate }) {
  const group = useRef<THREE.Group>(null)
  const worldPosition = useMemo(() => new THREE.Vector3(), [])
  const { camera, size } = useThree()
  useFrame(({ clock }) => {
    const reveal = THREE.MathUtils.smoothstep(clash.value, 0.68, 0.86)
    const t = clock.elapsedTime
    if (!group.current) return
    group.current.scale.setScalar(Math.max(0.0001, reveal * (reducedMotion ? 1 : 1 + Math.sin(t * 19) * 0.045)))
    group.current.position.x = reducedMotion ? 0 : reveal * (Math.sin(t * 23) * 0.018 + Math.sin(t * 37) * 0.008)
    group.current.position.y = -0.65 + (reducedMotion ? 0 : reveal * Math.cos(t * 29) * 0.017)
    group.current.rotation.z = reducedMotion ? 0 : t * 0.24
    if (reveal > 0.01) {
      group.current.updateWorldMatrix(true, false)
      group.current.getWorldPosition(worldPosition).project(camera)
      onQuarkPositions([{ id: 'z', x: (worldPosition.x * 0.5 + 0.5) * size.width, y: (0.5 - worldPosition.y * 0.5) * size.height }])
    }
  })
  return (
    <group ref={group} position={[0, -0.65, 0.2]} scale={0.0001}>
      <mesh>
        <sphereGeometry args={[0.19, 32, 32]} />
        <meshBasicMaterial color="#eafcff" />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.33, 32, 24]} />
        <meshBasicMaterial color="#4dc6ff" transparent opacity={0.29} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh rotation={[0.3, 0.4, 0]}>
        <torusGeometry args={[0.43, 0.015, 8, 72]} />
        <meshBasicMaterial color="#79d8ff" transparent opacity={0.85} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh rotation={[1.1, 0.6, 0]}>
        <torusGeometry args={[0.34, 0.012, 8, 72]} />
        <meshBasicMaterial color="#a1b5ff" transparent opacity={0.7} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  )
}

function Collision({ progress, reducedMotion }: { progress: Progress; reducedMotion: boolean }) {
  const material = useRef<THREE.MeshBasicMaterial>(null)
  useFrame(({ clock }) => {
    const pulse = reducedMotion ? 0.5 : (Math.sin(clock.elapsedTime * 3.3) + 1) / 2
    const fade = 1 - THREE.MathUtils.smoothstep(progress.value, 0.3, 0.62)
    if (material.current) material.current.opacity = (0.09 + pulse * 0.07) * fade
  })
  return (
    <mesh position={[0, 0, -0.1]}>
      <sphereGeometry args={[0.27, 32, 32]} />
      <meshBasicMaterial ref={material} color="#53b8ff" transparent opacity={0.13} depthWrite={false} blending={THREE.AdditiveBlending} />
    </mesh>
  )
}

function Scene({ progress, isolate, clash, reducedMotion, onQuarkPositions }: { progress: Progress; isolate: Progress; clash: Progress; reducedMotion: boolean; onQuarkPositions: QuarkAnchorUpdate }) {
  const { camera, size } = useThree()
  const narrowScreen = size.width / size.height < 0.8
  const protonPair = useRef<THREE.Group>(null)
  useFrame(() => {
    const approach = THREE.MathUtils.smoothstep(progress.value, 0.05, 0.8)
    const settle = THREE.MathUtils.smoothstep(progress.value, 0.8, 1)
    const closeZ = narrowScreen ? 6.2 : 4.6
    camera.position.z = THREE.MathUtils.lerp(THREE.MathUtils.lerp(14, closeZ, approach), narrowScreen ? 12.6 : 6.6, settle)
    const dive = THREE.MathUtils.smoothstep(progress.value, 0.1, 0.78) *
      (1 - THREE.MathUtils.smoothstep(progress.value, 0.8, 1))
    camera.position.y = -1.15 * dive
    camera.lookAt(0, camera.position.y, 0)
    camera.updateMatrixWorld()
    if (protonPair.current) {
      const rise = THREE.MathUtils.smoothstep(progress.value, 0.85, 1)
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
        <Proton x={narrowScreen ? -1.1 : -1.42} progress={progress} isolate={isolate} clash={clash} reducedMotion={reducedMotion} onQuarkPositions={onQuarkPositions} />
        <Proton x={narrowScreen ? 1.1 : 1.42} progress={progress} isolate={isolate} clash={clash} reducedMotion={reducedMotion} onQuarkPositions={onQuarkPositions} />
      </group>
      <ImpactSpark clash={clash} reducedMotion={reducedMotion} />
      <ZBoson clash={clash} reducedMotion={reducedMotion} onQuarkPositions={onQuarkPositions} />
    </>
  )
}

export default function BeamScene({ progress, isolate, clash, reducedMotion, onQuarkPositions }: { progress: Progress; isolate: Progress; clash: Progress; reducedMotion: boolean; onQuarkPositions: QuarkAnchorUpdate }) {
  return (
    <Canvas
      className="beam-canvas"
      camera={{ position: [0, 0, 14], fov: 45, near: 0.1, far: 100 }}
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      aria-hidden="true"
    >
      <Scene progress={progress} isolate={isolate} clash={clash} reducedMotion={reducedMotion} onQuarkPositions={onQuarkPositions} />
    </Canvas>
  )
}
