<picture><source media="(max-width: 700px) and (prefers-color-scheme: dark)" srcset=".github/header-narrow-dark.svg"><source media="(max-width: 700px)" srcset=".github/header-narrow-light.svg"><source media="(prefers-color-scheme: dark)" srcset=".github/header-wide-dark.svg"><img src=".github/header-wide-light.svg" width="100%" alt="ROADMAP. How to talk about the Moon and Mars, country by country. Winner at IAC 2026."></picture>

**[Open the platform](https://roadmap-isu.vercel.app)**

![The ROADMAP globe](.github/screen.jpg)

ROADMAP helps plan how to communicate Moon and Mars missions in each country.

It scores 208 countries and territories from 0 to 100 on how ready their public is for this kind of message. The score combines four published indicators, which are internet access, the share of young people, press freedom and trust in science.

Each country also has a profile with its space capabilities, its main institutions and a long term communication plan. A value is only included when a primary source supports it.

The project won the Space and Society category at the International Astronautical Congress 2026.

## Built with

Next.js and TypeScript, with maps built on d3-geo and Leaflet. A Python and Node pipeline builds the dataset and rejects any value without a source. The method is described in [docs/DATA_METHODOLOGY.md](docs/DATA_METHODOLOGY.md). ROADMAP is a team project from the International Space University. I led the web platform and presented the poster in Antalya.

## Run it

```bash
npm install
npm run dev
npm run verify
```

The app runs on http://localhost:3000. `npm run verify` checks that every value has a source and is up to date.

## How it was made

I led the web platform within the team. The stakeholder candidates in the directory were proposed by Gemini, as described in the methodology. The code was written by AI coding agents working from my instructions. I reviewed what they produced, set the checks it has to pass and tested it before publishing.

This repository is a public snapshot. Development happens in a private repository, so the history here starts at the published version.

## Licence

No licence yet, so all rights are reserved. Each source keeps its own licence.

Made by [Michael Cebral](https://mcebral.com) and the ROADMAP team at the International Space University.
