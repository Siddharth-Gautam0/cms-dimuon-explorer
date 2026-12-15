const stations = [698, 795, 892, 989]

export default function DetectorScene() {
  return (
    <section className="detector-scene" aria-label="Simplified CMS detector cross-section">
      <div className="detector-heading">
        <div className="eyebrow"><span className="eyebrow-line" /> HOW CMS SEES THE PAIR</div>
        <h2>Through the <em>detector.</em></h2>
        <p>The magnet bends the tracks. The chambers measure where the muons pass.</p>
      </div>
      <svg className="detector-art" viewBox="0 0 1200 700" role="img" aria-label="Muon and antimuon paths from a collision through tracker, calorimeters, solenoid, and four muon chambers">
        <defs>
          <linearGradient id="steel" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#63718a" /><stop offset=".42" stopColor="#25324b" /><stop offset="1" stopColor="#111c32" /></linearGradient>
          <linearGradient id="coil" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#ffcc71" /><stop offset=".42" stopColor="#97521d" /><stop offset="1" stopColor="#f1a346" /></linearGradient>
          <linearGradient id="inner" x1="0" x2="1"><stop stopColor="#163c82" /><stop offset=".55" stopColor="#2268c4" /><stop offset="1" stopColor="#08244d" /></linearGradient>
          <filter id="cyanGlow"><feGaussianBlur stdDeviation="6" result="blur" /><feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
          <filter id="orangeGlow"><feGaussianBlur stdDeviation="5" result="blur" /><feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        </defs>

        <g className="detector-body">
          <rect x="104" y="79" width="1008" height="542" rx="265" fill="#0a1428" stroke="#63718a" strokeWidth="2" />
          <rect x="117" y="91" width="982" height="518" rx="253" fill="none" stroke="url(#steel)" strokeWidth="31" />
          <rect x="141" y="112" width="934" height="476" rx="231" fill="none" stroke="#090f1e" strokeWidth="8" />
          <rect x="154" y="123" width="908" height="454" rx="220" fill="none" stroke="#40536e" strokeWidth="21" strokeDasharray="157 8" />

          <rect x="205" y="163" width="806" height="374" rx="182" fill="#071328" stroke="#098ba9" strokeWidth="5" />
          <rect x="220" y="175" width="776" height="350" rx="170" fill="none" stroke="#123e68" strokeWidth="12" />
          <rect x="257" y="202" width="704" height="296" rx="144" fill="#061226" stroke="url(#coil)" strokeWidth="31" />
          <rect x="274" y="219" width="670" height="262" rx="128" fill="none" stroke="#67380f" strokeWidth="6" />
          {Array.from({ length: 23 }, (_, i) => <path key={i} d={`M ${282 + i * 28} 222 v -14 M ${282 + i * 28} 492 v -14`} stroke="#ffd289" strokeOpacity=".32" strokeWidth="2" />)}

          <rect x="311" y="252" width="545" height="196" rx="95" fill="#07152f" stroke="url(#inner)" strokeWidth="40" />
          <rect x="336" y="273" width="495" height="154" rx="74" fill="none" stroke="#59a8ff" strokeOpacity=".57" strokeWidth="3" />
          <rect x="365" y="293" width="435" height="114" rx="54" fill="#07152f" stroke="#1b65ba" strokeWidth="17" />
          <rect x="384" y="309" width="397" height="82" rx="40" fill="none" stroke="#55b4ff" strokeOpacity=".7" strokeWidth="3" />
          <rect x="398" y="321" width="367" height="58" rx="28" fill="#081a36" stroke="#348ce3" strokeWidth="8" />

          {stations.map((x, i) => <g key={x}>
            <path d={`M ${x} ${115 + i * 5} Q ${x + 38} 350 ${x} ${585 - i * 5}`} fill="none" stroke="#0a253b" strokeWidth="21" />
            <path d={`M ${x} ${115 + i * 5} Q ${x + 38} 350 ${x} ${585 - i * 5}`} fill="none" stroke="#26dae7" strokeOpacity=".85" strokeWidth="7" />
            <path d={`M ${x} ${115 + i * 5} Q ${x + 38} 350 ${x} ${585 - i * 5}`} fill="none" stroke="#a1ffff" strokeOpacity=".54" strokeWidth="1.5" strokeDasharray="5 7" />
          </g>)}
        </g>

        <g className="detector-paths">
          <circle cx="486" cy="350" r="20" fill="#ffbc68" opacity=".1" filter="url(#orangeGlow)" />
          <circle cx="486" cy="350" r="5" fill="#fff6dc" filter="url(#orangeGlow)" />
          <path data-track pathLength="100" d="M 486 350 C 600 319 714 285 810 247 S 1001 174 1138 145" fill="none" stroke="#51edff" strokeWidth="3" filter="url(#cyanGlow)" />
          <path data-track pathLength="100" d="M 486 350 C 596 378 710 424 810 449 S 1005 493 1138 514" fill="none" stroke="#ffc16f" strokeWidth="3" filter="url(#orangeGlow)" />
          <text data-ray-label className="detector-track-label negative" x="480" y="282">μ⁻  MUON TRACK</text>
          <text data-ray-label className="detector-track-label positive" x="480" y="427">μ⁺  ANTIMUON TRACK</text>
          {[0, 1, 2, 3].map((i) => <g key={i}>
            <circle data-hit={i} cx={[709, 811, 908, 1004][i]} cy={[281, 246, 210, 175][i]} r="7" fill="#c8ffff" stroke="#4de6fb" strokeWidth="4" filter="url(#cyanGlow)" />
            <circle data-hit={i} cx={[709, 811, 908, 1004][i]} cy={[423, 449, 475, 493][i]} r="7" fill="#fff5d8" stroke="#ffbd59" strokeWidth="4" filter="url(#orangeGlow)" />
          </g>)}
          <text className="detector-charge negative" x="1142" y="138">μ⁻</text>
          <text className="detector-charge positive" x="1142" y="531">μ⁺</text>
        </g>

        <g className="detector-key">
          <path d="M 258 253 H 111" /><text x="32" y="257">CALORIMETERS</text>
          <path d="M 364 307 H 140" /><text x="32" y="311">SILICON TRACKER</text>
          <path className="key-gold" d="M 258 468 H 111" /><text x="32" y="472">SOLENOID</text>
          <path d="M 175 552 H 111" /><text x="32" y="556">STEEL YOKE</text>
          <path className="key-cyan" d="M 1005 575 V 632 H 872" /><text x="848" y="654">MUON CHAMBERS · 4 STATIONS</text>
        </g>
      </svg>
    </section>
  )
}
