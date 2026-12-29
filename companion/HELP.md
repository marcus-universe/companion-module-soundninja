# Sound Ninja

Trigger sounds on a running [Sound Ninja](https://github.com/marcus-universe/SoundNinja) instance over the local network.

## Setup

1. Download [SoundNinja-Companion.tgz](https://github.com/marcus-universe/companion-module-soundninja/releases/latest) and load it in Companion (**Modules → Load module package**).
2. In Sound Ninja open **Settings → Remote**.
3. Enable the remote server. Default port is `7331`.
4. Optional: set a token so only clients that know it can control playback.
5. Copy the `http://IP:PORT` URL (or copy the system IP from **Settings → About**).
6. In Companion add a **Sound Ninja** connection and paste the IP + port (and token if you set one).

Windows may show a firewall prompt the first time the server starts. Allow private-network access.

## Buttons

The presets list every sound, sorted by the tabs and groups of your board. Drag one onto a page and it is done: the button carries the name of the sound, takes its color and turns green while it plays.

Renaming, recoloring, adding, removing or moving sounds in Sound Ninja, or opening another project, reaches Companion by itself. There is no need to switch the connection off and on.

**Buttons from version 1.0.0** have their name as fixed text. Drag the preset onto the page once more, or replace the text with the variable of the sound (see below).

Colors and groups need Sound Ninja 0.9.0 or newer. Names also work with older versions.

## Actions

- **Trigger Sound** — play a sound by the live dropdown, or a custom 8-character sound ID (supports Companion variables).
- **Stop Sound** — stop one playing sound by ID.
- **Stop All** — stop every playing sound.

Copy a sound ID in Sound Ninja via the button context menu or the multi-select ID chip.

## Feedbacks

- **Sound Playing** — true while that sound ID is active. Use it to change button color.
- **Sound Colors** — the button takes the colors the sound has in Sound Ninja: its background color, else its border color. Optionally a sound without colors of its own uses those of its group or tab. Put this feedback above **Sound Playing**, so that a playing sound still stands out.

## Variables

- `$(soundninja:connected)` — `true` / `false`
- `$(soundninja:playing_count)` — number of currently playing sounds
- `$(soundninja:last_triggered)` — last triggered sound ID
- `$(soundninja:sound_<ID>)` — name of the sound with that ID, for example `$(soundninja:sound_a1b2c3d4)`. As button text it follows when the sound is renamed.

If you gave the connection another name than `soundninja`, use that name in front of the colon.

## Connection

The module checks regularly whether Sound Ninja still answers and connects again by itself, also after a restart or when the network was gone.
