import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import BeamScene, { type QuarkAnchor } from './BeamScene'

gsap.registerPlugin(ScrollTrigger)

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
  const triggerRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const flashRef = useRef<HTMLDivElement>(null)
  const quarkLines = useRef<Record<string, SVGLineElement | null>>({})
  const quarkText = useRef<Record<string, HTMLDivElement | null>>({})
  const progress = useRef({ value: 0 })
  const [zooming, setZooming] = useState(false)
  const [inside, setInside] = useState(false)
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
    // Browser scroll restoration can put the trigger past its threshold on load.
    const previousRestoration = window.history.scrollRestoration
    window.history.scrollRestoration = 'manual'
    const resetToTop = () => {
      const previousScrollBehavior = document.documentElement.style.scrollBehavior
      document.documentElement.style.scrollBehavior = 'auto'
      window.scrollTo(0, 0)
      document.documentElement.style.scrollBehavior = previousScrollBehavior
    }
    resetToTop()

    const timeline = gsap.timeline({
      paused: true,
      onUpdate: () => {
        const step = timeline.progress()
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
    timeline.to(progress.current, {
      value: 1,
      duration: reducedMotion ? 0.01 : 3.6,
      ease: 'power2.inOut',
    })

    const scrollTrigger = ScrollTrigger.create({
      trigger: triggerRef.current,
      start: 'top 70%',
      onEnter: () => timeline.play(),
      onLeaveBack: () => timeline.reverse(),
    })

    return () => {
      window.history.scrollRestoration = previousRestoration
      scrollTrigger.kill()
      timeline.kill()
    }
  }, [reducedMotion])

  return (
    <main>
      <div className="story">
        <div className="stage" ref={stageRef}>
          <div className="stage-noise" />
          <BeamScene progress={progress.current} reducedMotion={reducedMotion} onQuarkPositions={updateQuarkLines} />
          <div className="collision-flash" ref={flashRef} aria-hidden="true" />

          <header className="site-header">
            <a className="brand" href="#top" aria-label="Inside the Collision, back to the beginning">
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

          <section className={`inside-copy ${inside ? 'is-visible' : ''}`} aria-label="Inside the beams">
            <div className="eyebrow"><span className="eyebrow-line" /> CLOSER THAN THE EYE CAN SEE</div>
            <h2>Inside each beam,<br /><em>a proton.</em></h2>
            <p>Two of countless protons, moments before they meet.</p>
          </section>

          <div className={`proton-annotations ${inside ? 'is-visible' : ''}`} aria-hidden="true">
            <span>PROTON A</span><span>PROTON B</span>
          </div>

          <div className={`quark-overlay ${inside ? 'is-visible' : ''}`}>
            <svg className="quark-connectors" aria-hidden="true">
              {visibleLabels.map((label) => {
                const x = compact ? label.mobileX : label.x
                const y = compact ? label.mobileY : label.y
                return <line key={label.id} ref={(node) => { quarkLines.current[label.id] = node }} className={label.highlight ? `is-highlighted ${label.id === 'right-ubar' ? 'is-antiquark' : ''}` : ''} x1={`${x}%`} y1={`${y}%`} x2="0" y2="0" />
              })}
            </svg>
            {visibleLabels.map((label) => {
              const x = compact ? label.mobileX : label.x
              const y = compact ? label.mobileY : label.y
              return (
                <div key={label.id} ref={(node) => { quarkText.current[label.id] = node }} className={`quark-label ${label.highlight ? 'is-highlighted' : ''} ${label.id === 'right-ubar' ? 'is-antiquark' : ''}`} style={{ left: `${x}%`, top: `${y}%` }}>
                  <strong>{label.symbol}</strong>{label.detail && <span>{label.detail}</span>}
                </div>
              )
            })}
          </div>

          <aside className={`reaction-note ${inside ? 'is-visible' : ''}`} aria-label="Highlighted quark interaction">
            <span className="reaction-kicker">THE HIGHLIGHTED PAIR</span>
            <strong>u + ū <span>→</span> Z <span>→</span> μ⁻ + μ⁺</strong>
            <p>Here, a valence up quark meets an anti-up quark from the right proton’s quark–antiquark sea. They form a Z boson.</p>
            <small>Both protons also contain valence quarks u, u, d.</small>
          </aside>

          <footer className="stage-footer">
            <div className="stage-index"><span className="index-active">{inside ? '02' : '01'}</span><span className="index-rule" /><span>06</span></div>
            <div className="scroll-prompt"><span className="scroll-mouse" aria-hidden="true"><span /></span>{inside ? 'SCROLL BACK TO REPLAY' : 'SCROLL TO LOOK CLOSER'}</div>
            <span className="footer-context">OPENING SCENE</span>
          </footer>
        </div>
        <div className="scroll-threshold" ref={triggerRef} aria-hidden="true" />
      </div>
    </main>
  )
}
