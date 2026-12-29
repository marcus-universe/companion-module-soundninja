# Companion Module Sound Ninja

Bitfocus Companion module for **[Sound Ninja](https://github.com/marcus-universe/SoundNinja)** — an open-source soundboard. Trigger sounds by ID, stop one sound or everything, and show names, colors and playing state on Stream Deck buttons. Changes in Sound Ninja show up by themselves.

<div align="center">

[![Website](https://img.shields.io/badge/Website-soundninja-29d4ff?style=for-the-badge)](https://soundninja.marcus-universe.com/)
[![Sound Ninja](https://img.shields.io/badge/Sound_Ninja-App-29d4ff?style=for-the-badge)](https://github.com/marcus-universe/SoundNinja)
[![Docs](https://img.shields.io/badge/Docs-User_guide-29d4ff?style=for-the-badge)](https://soundninja.marcus-universe.com/docs/remote-control)
![License](https://img.shields.io/github/license/marcus-universe/companion-module-soundninja?style=for-the-badge.svg)
![Version](https://img.shields.io/github/package-json/v/marcus-universe/companion-module-soundninja?style=for-the-badge.svg)
![Stars](https://img.shields.io/github/stars/marcus-universe/companion-module-soundninja?style=for-the-badge.svg)

</div>

**Version:** 1.1.0 — independent of the Sound Ninja app version.

- **App:** [github.com/marcus-universe/SoundNinja](https://github.com/marcus-universe/SoundNinja)
- **Website:** [soundninja.marcus-universe.com](https://soundninja.marcus-universe.com/)
- **Module releases:** [companion-module-soundninja/releases](https://github.com/marcus-universe/companion-module-soundninja/releases/latest)

## Install

1. Enable **Settings → Remote** in [Sound Ninja](https://github.com/marcus-universe/SoundNinja) (default port `7331`).
2. Download the latest packaged module from [Releases](https://github.com/marcus-universe/companion-module-soundninja/releases/latest) (`SoundNinja-Companion.tgz`).
3. In Companion: **Modules → Load module package** and pick the `.tgz`.
4. Add a **Sound Ninja** connection. Paste the PC IP from Sound Ninja **About** / **Remote**.

There is no Companion Store package yet.

## Develop

```bash
npm install
npm test
npm run package
```

`npm test` runs the module against a stand-in for Sound Ninja's remote server.

`npm run package` produces `soundninja-{version}.tgz`. See [companion/HELP.md](companion/HELP.md) for actions, feedbacks, and variables.

## Version

Independent of the Sound Ninja app. Bump only `package.json`:

```bash
npm run version:patch
npm run version:minor
npm run version:major
```

`companion/manifest.json` stays `0.0.0` — `companion-module-build` stamps the package version at pack time.

## Releases

Run **Actions → Release**. It creates a GitHub Release **draft** (`vX.Y.Z`) if none exists, packages the module, and uploads `SoundNinja-Companion.tgz` plus `SoundNinja-Companion-{Version}.tgz`. Rebuild onto the same draft is allowed; attaching to a **published** release is refused.

Push to `main` or `dev` runs **CI**, which runs the tests, builds the `.tgz` and stores it as a workflow artifact.

## License

MIT. The Sound Ninja **app** is GPL-3; this module is a separate MIT-licensed Companion package.
