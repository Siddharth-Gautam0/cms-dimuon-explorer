import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import BeamScene, { type QuarkAnchor } from './BeamScene'
import DetectorScene from './DetectorScene'

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

const quarkLabels = [
  { id: 'left-u1', symbol: 'u', detail: 'UP QUARK', x: 25, y: 49, mobileX: 20, mobileY: 66, highlight: true, mobile: true },
  { id: 'left-u2', symbol: 'u', detail: 'UP QUARK', x: 44, y: 45, mobileX: 0, mobileY: 0, highlight: false, mobile: false },
  { id: 'left-d', symbol: 'd', detail: 'DOWN QUARK', x: 28, y: 73, mobileX: 0, mobileY: 0, highlight: false, mobile: false },
  { id: 'right-u1', symbol: 'u', detail: 'UP QUARK', x: 57, y: 49, mobileX: 0, mobileY: 0, highlight: false, mobile: false },
  { id: 'right-u2', symbol: 'u', detail: 'UP QUARK', x: 79, y: 45, mobileX: 0, mobileY: 0, highlight: false, mobile: false },
  { id: 'right-d', symbol: 'd', detail: 'DOWN QUARK', x: 73, y: 73, mobileX: 0, mobileY: 0, highlight: false, mobile: false },
  { id: 'right-ubar', symbol: 'ū', detail: 'ANTI-UP QUARK', x: 88, y: 59, mobileX: 81, mobileY: 66, highlight: true, mobile: true },
] as const

export default function App() {
  const rewindStory = useRef<() => void>(() => {})
  const detectorRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const flashRef = useRef<HTMLDivElement>(null)
  const quarkLines = useRef<Record<string, SVGLineElement | null>>({})
  const quarkText = useRef<Record<string, HTMLElement | null>>({})
  const progress = useRef({ value: 0 })
  const isolateProgress = useRef({ value: 0 })
  const clashProgress = useRef({ value: 0 })
  const decayProgress = useRef({ value: 0 })
  const detectorProgress = useRef({ value: 0 })
  const [zooming, setZooming] = useState(false)
  const [inside, setInside] = useState(false)
  const [isolating, setIsolating] = useState(false)
  const [clashing, setClashing] = useState(false)
  const [zVisible, setZVisible] = useState(false)
  const [decaying, setDecaying] = useState(false)
  const [muonVisible, setMuonVisible] = useState(false)
  const [detecting, setDetecting] = useState(false)
  const [detectorComplete, setDetectorComplete] = useState(false)
  const [compact, setCompact] = useState(() => window.innerWidth < 700)
  const [reducedMotion] = useState(prefersReducedMotion)

  useEffect(() => {
    const updateSize = () => setCompact(window.innerWidth < 700)
    window.addEventListener('resize', updateSize)
    return () => window.removeEventListener('resize', updateSize)
  }, [])

  const updateQuarkLines = useCallback((anchors: QuarkAnchor[]) => {
    const stage = stageRef.current?.getBoundingClientRect()
    if (!stage) return
    for (const { id, x, y } of anchors) {
      const line = quarkLines.current[id]
      const label = quarkText.current[id]
      if (line && label) {
        const box = label.getBoundingClientRect()
        const centreX = box.left - stage.left + box.width / 2
        const centreY = box.top - stage.top + box.height / 2
        const dx = x - centreX
        const dy = y - centreY
        const edge = Math.max(Math.abs(dx) / (box.width / 2 + 7), Math.abs(dy) / (box.height / 2 + 5), 0.001)
        line.setAttribute('x1', String(centreX + dx / edge))
        line.setAttribute('y1', String(centreY + dy / edge))
        line.setAttribute('x2', String(x))
        line.setAttribute('y2', String(y))
      }
    }
  }, [])

  const visibleLabels = compact ? quarkLabels.filter((label) => label.mobile) : quarkLabels

  useLayoutEffect(() => {
    // The story consumes gestures directly, so a restored page position must not select a scene.
    const previousRestoration = window.history.scrollRestoration
    window.history.scrollRestoration = 'manual'
    const resetToTop = () => {
      const previousScrollBehavior = document.documentElement.style.scrollBehavior
      document.documentElement.style.scrollBehavior = 'auto'
      window.scrollTo(0, 0)
      document.documentElement.style.scrollBehavior = previousScrollBehavior
    }
    resetToTop()

    let targetStep = 0
    let introTimeline: gsap.core.Timeline
    let isolateTimeline: gsap.core.Timeline
    let clashTimeline: gsap.core.Timeline
    let decayTimeline: gsap.core.Timeline
    let detectorTimeline: gsap.core.Timeline
    let transitioning = false
    const syncTimelines = () => {
      if (targetStep < 5 && detectorTimeline.progress() > 0) return void detectorTimeline.reverse()
      if (targetStep < 4 && decayTimeline.progress() > 0) return void decayTimeline.reverse()
      if (targetStep < 3 && clashTimeline.progress() > 0) return void clashTimeline.reverse()
      if (targetStep < 2 && isolateTimeline.progress() > 0) return void isolateTimeline.reverse()
      if (targetStep < 1 && introTimeline.progress() > 0) return void introTimeline.reverse()
      if (targetStep >= 1 && introTimeline.progress() < 1) return void introTimeline.play()
      if (targetStep >= 2 && isolateTimeline.progress() < 1) return void isolateTimeline.play()
      if (targetStep >= 3 && clashTimeline.progress() < 1) return void clashTimeline.play()
      if (targetStep >= 4 && decayTimeline.progress() < 1) return void decayTimeline.play()
      if (targetStep >= 5 && detectorTimeline.progress() < 1) return void detectorTimeline.play()
      transitioning = false
    }
    const setTarget = (step: number) => {
      if (step === targetStep) return
      targetStep = step
      transitioning = true
      syncTimelines()
    }
    rewindStory.current = () => setTarget(0)

    introTimeline = gsap.timeline({
      paused: true,
      onComplete: syncTimelines,
      onReverseComplete: syncTimelines,
      onUpdate: () => {
        const step = introTimeline.progress()
        setZooming(step > 0.22)
        setInside(step > 0.84)

        // The collision light grows from a point to cover the frame, then clears.
        const expansion = Math.min(1, Math.max(0, (step - 0.67) / 0.1))
        const radius = 0.004 + (1 - Math.pow(1 - expansion, 3)) * 1.02
        const clearing = Math.min(1, Math.max(0, (step - 0.77) / 0.16))
        const opacity = step < 0.67 ? 0 : 1 - clearing * clearing * (3 - 2 * clearing)
        if (flashRef.current) {
          flashRef.current.style.transform = `translate(-50%, -50%) scale(${radius})`
          flashRef.current.style.opacity = String(opacity)
        }
      },
    })
    introTimeline.to(progress.current, {
      value: 1,
      duration: reducedMotion ? 0.01 : 3.6,
      ease: 'power2.inOut',
    })

    isolateTimeline = gsap.timeline({
      paused: true,
      onComplete: syncTimelines,
      onReverseComplete: syncTimelines,
      onUpdate: () => setIsolating(isolateProgress.current.value > 0.06),
    })
    isolateTimeline.to(isolateProgress.current, {
      value: 1,
      duration: reducedMotion ? 0.01 : 1.4,
      ease: 'power2.inOut',
    })

    clashTimeline = gsap.timeline({
      paused: true,
      onComplete: syncTimelines,
      onReverseComplete: syncTimelines,
      onUpdate: () => {
        setClashing(clashProgress.current.value > 0.02)
        setZVisible(clashProgress.current.value > 0.72 && decayProgress.current.value < 0.09)
      },
    })
    clashTimeline.to(clashProgress.current, {
      value: 1,
      duration: reducedMotion ? 0.01 : 3.6,
      ease: 'none',
    })

    decayTimeline = gsap.timeline({
      paused: true,
      onComplete: syncTimelines,
      onReverseComplete: syncTimelines,
      onUpdate: () => {
        setDecaying(decayProgress.current.value > 0.03)
        setMuonVisible(decayProgress.current.value > 0.76)
        setZVisible(clashProgress.current.value > 0.72 && decayProgress.current.value < 0.09)
      },
    })
    decayTimeline.to(decayProgress.current, {
      value: 1,
      duration: reducedMotion ? 0.01 : 3.4,
      ease: 'none',
    })

    detectorTimeline = gsap.timeline({
      paused: true,
      onReverseComplete: syncTimelines,
      onUpdate: () => {
        const step = detectorProgress.current.value
        const smooth = (start: number, end: number) => {
          const t = Math.max(0, Math.min(1, (step - start) / (end - start)))
          return t * t * (3 - 2 * t)
        }
        const pullback = smooth(0.02, 0.7)
        const reveal = smooth(0.08, 0.58)
        const track = smooth(0.38, 0.96)
        setDetecting(step > 0.18)
        setDetectorComplete(step > 0.96)
        if (detectorRef.current) {
          const scene = detectorRef.current.querySelector<HTMLElement>('.detector-scene')
          const heading = detectorRef.current.querySelector<HTMLElement>('.detector-heading')
          const key = detectorRef.current.querySelector<SVGGElement>('.detector-key')
          const charges = detectorRef.current.querySelectorAll<SVGTextElement>('.detector-charge')
          if (scene) {
            scene.style.opacity = String(reveal)
            scene.style.transform = `scale(${1.9 - 0.9 * pullback})`
          }
          if (heading) heading.style.opacity = String(smooth(0.59, 0.84))
          if (key) key.style.opacity = String(smooth(0.53, 0.85))
          charges.forEach((charge) => { charge.style.opacity = String(smooth(0.76, 0.96)) })
          detectorRef.current.querySelectorAll<SVGTextElement>('[data-ray-label]').forEach((label) => {
            label.style.opacity = String(smooth(0.68, 0.86))
          })
          detectorRef.current.querySelectorAll<SVGPathElement>('[data-track]').forEach((path) => {
            path.style.strokeDashoffset = String(100 * (1 - track))
          })
          detectorRef.current.querySelectorAll<SVGCircleElement>('[data-hit]').forEach((hit) => {
            const index = Number(hit.dataset.hit)
            hit.style.opacity = String(Math.max(0, Math.min(1, (track - 0.22 - index * 0.18) / 0.12)))
          })
        }
      },
    })
    detectorTimeline.to(detectorProgress.current, {
      value: 1,
      duration: reducedMotion ? 0.01 : 3.7,
      ease: 'none',
    })

    const advance = (direction: -1 | 1) => {
      if (transitioning) return
      setTarget(Math.max(0, Math.min(5, targetStep + direction)))
    }

    // A wheel burst, including its inertial tail, is one gesture. The next step
    // needs both a finished animation and a quiet gap before another wheel event.
    let wheelGestureActive = false
    let wheelDelta = 0
    let wheelQuietTimer = 0
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return // Preserve browser zoom gestures.
      event.preventDefault()
      window.clearTimeout(wheelQuietTimer)
      wheelQuietTimer = window.setTimeout(() => {
        wheelGestureActive = false
        wheelDelta = 0
      }, 650)
      if (wheelGestureActive) return
      const multiplier = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? window.innerHeight : 1
      wheelDelta += event.deltaY * multiplier
      if (Math.abs(wheelDelta) < 18) return
      wheelGestureActive = true
      advance(wheelDelta > 0 ? 1 : -1)
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return
      const next = event.key === 'ArrowDown' || event.key === 'PageDown' || (event.key === ' ' && !event.shiftKey)
      const previous = event.key === 'ArrowUp' || event.key === 'PageUp' || (event.key === ' ' && event.shiftKey)
      if (!next && !previous) return
      event.preventDefault()
      advance(next ? 1 : -1)
    }

    let touchStartY: number | null = null
    const onTouchStart = (event: TouchEvent) => {
      touchStartY = event.touches.length === 1 ? event.touches[0].clientY : null
    }
    const onTouchMove = (event: TouchEvent) => {
      if (touchStartY !== null && event.cancelable) event.preventDefault()
    }
    const onTouchEnd = (event: TouchEvent) => {
      if (touchStartY === null) return
      if (event.changedTouches.length !== 1) {
        touchStartY = null
        return
      }
      const distance = touchStartY - event.changedTouches[0].clientY
      touchStartY = null
      if (Math.abs(distance) > 45) advance(distance > 0 ? 1 : -1)
    }

    window.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: false })
    window.addEventListener('touchend', onTouchEnd)

    return () => {
      window.history.scrollRestoration = previousRestoration
      rewindStory.current = () => {}
      window.clearTimeout(wheelQuietTimer)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('touchend', onTouchEnd)
      introTimeline.kill()
      isolateTimeline.kill()
      clashTimeline.kill()
      decayTimeline.kill()
      detectorTimeline.kill()
    }
  }, [reducedMotion])

  return (
    <main>
      <div className="story">
        <div className="stage" ref={stageRef}>
          <div className="stage-noise" />
          <BeamScene progress={progress.current} isolate={isolateProgress.current} clash={clashProgress.current} decay={decayProgress.current} detector={detectorProgress.current} reducedMotion={reducedMotion} onQuarkPositions={updateQuarkLines} />
          <div ref={detectorRef}><DetectorScene /></div>
          <div className="collision-flash" ref={flashRef} aria-hidden="true" />

          <header className="site-header">
            <a className="brand" href="#top" onClick={(event) => { event.preventDefault(); rewindStory.current() }} aria-label="Inside the Collision, back to the beginning">
              <span className="brand-mark" aria-hidden="true"><span /><span /></span>
              <span>INSIDE THE COLLISION</span>
            </a>
            <span className="header-meta">AN INTERACTIVE PHYSICS STORY <span className="header-separator">/</span> 01 — 06</span>
          </header>

          <section className={`hero-copy ${zooming ? 'is-hidden' : ''}`} id="top" aria-label="Proton beams">
            <div className="eyebrow"><span className="eyebrow-line" /> AT THE COLLISION POINT</div>
            <h1>Everything begins<br /><em>at the centre.</em></h1>
            <p>Two beams of protons meet inside the LHC. One collision can reveal a world too small to see.</p>
          </section>

          <div className={`beam-annotations ${zooming ? 'is-hidden' : ''}`} aria-hidden="true">
            <span>PROTON BEAM A</span>
            <span>PROTON BEAM B</span>
          </div>

          <section className={`inside-copy ${inside && !isolating ? 'is-visible' : ''}`} aria-label="Inside the beams">
            <div className="eyebrow"><span className="eyebrow-line" /> CLOSER THAN THE EYE CAN SEE</div>
            <h2>Inside each beam,<br /><em>a proton.</em></h2>
            <p>Two of countless protons, moments before they meet.</p>
          </section>

          <div className={`proton-annotations ${inside && !isolating ? 'is-visible' : ''}`} aria-hidden="true">
            <span>PROTON A</span><span>PROTON B</span>
          </div>

          <div className={`quark-overlay ${inside && !clashing ? 'is-visible' : ''}`}>
            <svg className="quark-connectors" aria-hidden="true">
              {visibleLabels.map((label) => {
                const x = compact ? label.mobileX : label.x
                const y = compact ? label.mobileY : label.y
                return <line key={label.id} ref={(node) => { quarkLines.current[label.id] = node }} className={`${label.highlight ? `is-highlighted ${label.id === 'right-ubar' ? 'is-antiquark' : ''}` : ''} ${isolating && !label.highlight ? 'is-dismissed' : ''}`} x1={`${x}%`} y1={`${y}%`} x2="0" y2="0" />
              })}
            </svg>
            {visibleLabels.map((label) => {
              const x = compact ? label.mobileX : label.x
              const y = compact ? label.mobileY : label.y
              return (
                <div key={label.id} ref={(node) => { quarkText.current[label.id] = node }} className={`quark-label ${label.highlight ? 'is-highlighted' : ''} ${label.id === 'right-ubar' ? 'is-antiquark' : ''} ${isolating && !label.highlight ? 'is-dismissed' : ''} ${isolating && label.highlight ? 'is-expanded' : ''}`} style={{ left: `${x}%`, top: `${y}%` }}>
                  <strong>{label.symbol}</strong>{label.detail && <span>{label.detail}</span>}
                  {isolating && label.id === 'left-u1' && <small>One of the left proton’s valence quarks. It is about to meet the anti-up quark.</small>}
                  {isolating && label.id === 'right-ubar' && <small>From the right proton’s quark–antiquark sea. It is about to annihilate with u.</small>}
                </div>
              )
            })}
          </div>

          <aside className={`reaction-note ${inside && !isolating ? 'is-visible' : ''}`} aria-label="Highlighted quark interaction">
            <span className="reaction-kicker">THE HIGHLIGHTED PAIR</span>
            <strong>u + ū <span>→</span> Z <span>→</span> μ⁻ + μ⁺</strong>
            <p>Here, a valence up quark meets an anti-up quark from the right proton’s quark–antiquark sea. They form a Z boson.</p>
            <small>Both protons also contain valence quarks u, u, d.</small>
          </aside>

          <svg className={`z-connector ${zVisible ? 'is-visible' : ''}`} aria-hidden="true">
            <line ref={(node) => { quarkLines.current.z = node }} x1="80%" y1="56%" x2="50%" y2="60%" />
          </svg>
          <aside ref={(node) => { quarkText.current.z = node }} className={`z-callout ${zVisible ? 'is-visible' : ''}`} aria-label="Z boson explanation">
            <span className="reaction-kicker">THE INTERACTION</span>
            <strong>Z boson</strong>
            <p>The up quark and anti-up quark have annihilated. This Z is extremely short lived; the jittering glow is an illustration, not a detector track.</p>
            <small>Next: a muon and an antimuon.</small>
          </aside>

          <section className={`muon-copy ${muonVisible && !detecting ? 'is-visible' : ''}`} aria-label="Muon pair">
            <div className="eyebrow"><span className="eyebrow-line" /> THE Z DECAYS</div>
            <h2>One interaction.<br /><em>Two opposite charges.</em></h2>
            <p>The Z boson can decay into a muon and an antimuon. The drifting dust is an illustration of the transition.</p>
          </section>
          <svg className={`muon-connectors ${muonVisible && !detecting ? 'is-visible' : ''}`} aria-hidden="true">
            <line ref={(node) => { quarkLines.current['mu-minus'] = node }} />
            <line ref={(node) => { quarkLines.current['mu-plus'] = node }} />
          </svg>
          <div ref={(node) => { quarkText.current['mu-minus'] = node }} className={`muon-label muon-negative ${muonVisible && !detecting ? 'is-visible' : ''}`}>
            <strong>μ⁻</strong><span>MUON</span>
          </div>
          <div ref={(node) => { quarkText.current['mu-plus'] = node }} className={`muon-label muon-positive ${muonVisible && !detecting ? 'is-visible' : ''}`}>
            <strong>μ⁺</strong><span>ANTIMUON</span>
          </div>

          <footer className="stage-footer">
            <div className="stage-index"><span className="index-active">{detecting ? '05' : decaying ? '04' : isolating || clashing ? '03' : inside ? '02' : '01'}</span><span className="index-rule" /><span>06</span></div>
            <div className="scroll-prompt"><span className="scroll-mouse" aria-hidden="true"><span /></span>{detectorComplete ? 'SCROLL BACK TO REPLAY' : detecting ? 'WATCH THE TRACKS FORM' : muonVisible ? 'SCROLL TO FOLLOW THE TRACKS' : decaying ? 'WATCH THE PAIR FORM' : zVisible ? 'SCROLL TO FOLLOW THE DECAY' : isolating ? 'SCROLL TO START THE INTERACTION' : inside ? 'SCROLL TO FOLLOW THE QUARKS' : 'SCROLL TO LOOK CLOSER'}</div>
            <span className="footer-context">{detecting ? 'INSIDE CMS' : decaying ? 'THE MUON PAIR' : isolating || clashing ? 'THE INTERACTION' : 'OPENING SCENE'}</span>
          </footer>
        </div>
      </div>
    </main>
  )
}
