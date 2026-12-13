import { useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import BeamScene from './BeamScene'

gsap.registerPlugin(ScrollTrigger)

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export default function App() {
  const triggerRef = useRef<HTMLDivElement>(null)
  const progress = useRef({ value: 0 })
  const [zooming, setZooming] = useState(false)
  const [inside, setInside] = useState(false)
  const [reducedMotion] = useState(prefersReducedMotion)

  useLayoutEffect(() => {
    const timeline = gsap.timeline({
      paused: true,
      onUpdate: () => {
        setZooming(timeline.progress() > 0.22)
        setInside(timeline.progress() > 0.76)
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
      scrollTrigger.kill()
      timeline.kill()
    }
  }, [reducedMotion])

  return (
    <main>
      <div className="story">
        <div className="stage">
          <div className="stage-noise" />
          <BeamScene progress={progress.current} reducedMotion={reducedMotion} />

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
