# CMS Dimuon Explorer

An independent, open source learning project about proton collisions, muon pairs, and the CMS education data.

## Current status

The web prototype has the first two scenes: approaching proton beams and a scroll triggered zoom to two illustrated protons. [STORYBOARD.md](STORYBOARD.md) records the planned six scene sequence. The visual is an illustration, not detector footage.

## Run the web prototype

Requires a current Node.js installation.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. To check a production build, run `npm run build`.

## Project scope

The planned experience connects a scroll driven collision illustration to a reproducible analysis of [CMS's public dimuon education data](https://opendata.cern.ch/record/700). The dataset contains reconstructed muon measurements; it does not contain the beam particles or individual detector hit positions shown in the animation.

This project is independent of CMS and CERN and is intended for learning, not a full physics analysis.

## License

Code and original project text are licensed under [MIT](LICENSE). CERN data retain their own terms and attribution requirements.
