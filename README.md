# CMS Dimuon Explorer

An independent, open source learning project about proton collisions, muon pairs, and the CMS education data.

## Current status

The web prototype has the opening beam scene, a zoom into two illustrated protons, and an in-progress quark interaction scene. [STORYBOARD.md](STORYBOARD.md) records the planned six scene sequence. The visual is an illustration, not detector footage.

The data analysis is also present. Its generated JSON summary is checked in for later use by the site; the web prototype does not display it yet.

## Canonical working directory

The local project connected to this GitHub repository is `/Users/ashokkumar/Documents/Sid/projects/cms-dimuon-explorer`. Run Git, development, build, and deployment commands from that folder. The earlier checkout under `Documents/ChatGPT/Particle Physics/cms-dimuon-explorer` was a duplicate created during setup and has been removed. Do not recreate a second working copy for routine edits.

During reconciliation, the Sid folder's existing source code and its extra `dataset/MuRun2010B_0.csv` sample were preserved. The GitHub history, Pages workflow, analysis script, and generated analysis data were brought into that folder. Preview images and the old `work/` directory in `Documents/ChatGPT/Particle Physics` are separate review artifacts, not the application repository.

## Run the web prototype

Requires a current Node.js installation.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. To check a production build, run `npm run build`.

## Publish the preview

GitHub Pages builds the site only when the `Deploy GitHub Pages` workflow is run manually. From a GitHub CLI session with access to this repository:

```sh
gh workflow run deploy-pages.yml --ref main
```

This deploys the latest committed `main` branch to [the project site](https://siddharth-gautam0.github.io/cms-dimuon-explorer/). Commit and push any local changes first. To see the deployment result, open the repository's Actions tab or run `gh run list --workflow deploy-pages.yml --limit 1`.

## Project scope

The planned experience connects a scroll driven collision illustration to a reproducible analysis of [CMS's public dimuon education data](https://opendata.cern.ch/record/700). The dataset contains reconstructed muon measurements; it does not contain the beam particles or individual detector hit positions shown in the animation.

This project is independent of CMS and CERN and is intended for learning, not a full physics analysis.

## Reproduce the data analysis

`dataset/MuRun2010B.csv` is the full 100,000-event education file from [CERN Open Data record 700](https://opendata.cern.ch/record/700), downloaded from the record's file link. Its Adler-32 checksum is `19050705`, matching CERN's file manifest. The file is approximately 15 MB. `dataset/MuRun2010B_0.csv` is the matching first 10,000-event chunk that was already present in the original Sid project.

Run the analysis with Python 3.9 or later; it uses only the standard library:

```sh
python3 analysis/analyze.py
```

The script checks the supplied pair mass against a mass recalculated from the two muons' energy and three momentum components, using natural units where `c = 1`:

```text
M² = (E1 + E2)² − (px1 + px2)² − (py1 + py2)² − (pz1 + pz2)²
```

It then writes `public/data/analysis.json` with event counts and 0.5 GeV mass histograms for all pairs, opposite charge pairs, and same charge pairs. The 100,000 rows include 63,946 opposite charge pairs. These are counts from a selected education sample, not estimates of production rates in all proton collisions.

The CSV's rounded energy and momentum values produce small differences from its published `M` column. The script reports the median absolute difference and how many rows agree within 0.02 GeV.

Please cite: McCauley, Thomas (2014), *Dimuon event information derived from the Run2010B public Mu dataset*, CERN Open Data Portal, DOI [10.7483/OPENDATA.CMS.CB8H.MFFA](https://doi.org/10.7483/OPENDATA.CMS.CB8H.MFFA). The dataset is released under [CC0 1.0](https://opendata.cern.ch/record/700); the requested citation and non-endorsement notice appear on its record page.

## License

Code and original project text are licensed under [MIT](LICENSE). The included CERN CSV is under CC0 1.0, with citation requested by CERN.
