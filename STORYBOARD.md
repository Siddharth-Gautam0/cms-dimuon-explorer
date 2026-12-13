# Particle physics scroll story

This is the agreed six-step story for the introductory animation.

| Scroll step | What appears |
| --- | --- |
| **1. Proton beams** | Two blue proton beams approach from left and right and collide at the centre of the CMS detector. The beams can be stylized as blue streams; in reality, protons travel in bunches. |
| **2. Zoom inside** | The camera zooms from the collision point into one proton from each beam. Show each proton’s three main quarks, plus the changing cloud of gluons and quark–antiquark pairs. Highlight a quark on one side and an antiquark on the other. |
| **3. Interaction** | The highlighted quark and antiquark interact. Show a brief **Z boson** visual between this interaction and the next step. Use a pulse or wave as an *illustration*, labelled clearly: the Z is too short lived to leave a detector track. |
| **4. Muon pair** | The Z produces a **muon and antimuon**. Give them distinct colours or labels, `μ⁻` and `μ⁺`, so their opposite charges are clear. |
| **5. Detector layers** | Pull back to reveal the CMS layers. The muons travel outward, leaving **dots where detectors register hits**. Connect the dots into two tracks that bend in opposite directions in the magnetic field. Muons generally pass through the inner detector and calorimeters to reach the outer muon chambers; the layers measure them rather than simply “capture” them. [CMS explains tracks and detector hits](https://cms.cern/news/enhancing-muon-compact-muon-solenoid). |
| **6. From events to data** | Repeat the sequence for several collisions. Each event contributes a muon pair to a growing dataset and a dot on a mass chart. Finish with **“Explore the real data”**, linking to the [CMS dataset](https://opendata.cern.ch/record/700) and our analysis. |

## Scientific framing for implementation

- The Z sequence illustrates one possible source of a muon pair. The educational dataset also contains two-muon events from other processes; the animation should not label every event as a Z decay.
- Detector-hit dots in the animation are illustrative. The linked CSV contains reconstructed muon quantities and the calculated pair mass, not individual hit coordinates.
- Each mark on the final mass chart represents one selected collision event, while a peak becomes apparent only after many events are combined.
