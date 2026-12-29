/**
 * What the module knows about the board of Sound Ninja, in the form the
 * definitions need it. Everything here is a pure function of the `state`
 * message; fields a Sound Ninja before 0.9.0 does not send may be missing.
 */
import { combineRgb } from '@companion-module/base'

/** The tab in Sound Ninja that holds every sound. */
const ALL = 'All'

const WHITE = combineRgb(255, 255, 255)
const BLACK = combineRgb(0, 0, 0)

/** Id of the variable that holds the name of a sound. */
export function nameVariable(soundId) {
	return `sound_${String(soundId).replace(/[^a-zA-Z0-9_-]/g, '_')}`
}

/** Takes the lists out of a `state` message. What is missing or malformed becomes an empty list. */
export function readState(state) {
	const list = (value) => (Array.isArray(value) ? value : [])
	const sounds = list(state?.sounds)
		.filter((s) => s && typeof s.id === 'string' && s.id)
		.map((s) => ({ id: s.id, name: s.name || s.id, tabs: list(s.tabs), color: s.color }))
	const known = new Set(sounds.map((s) => s.id))
	const ids = (value) => list(value).filter((id) => known.has(id))

	const tabs = list(state?.tabs).map((tab) => ({
		name: tab.name || '',
		color: tab.color,
		sounds: ids(tab.sounds),
		groups: list(tab.groups).map((g) => ({ name: g.name || '', color: g.color, sounds: ids(g.sounds) })),
	}))
	return { sounds, playing: new Set(ids(state?.playing)), tabs: tabs.length ? tabs : tabsFromSounds(sounds) }
}

/** Tabs for a Sound Ninja that sends no list of them: only the names on the sounds, without groups. */
function tabsFromSounds(sounds) {
	const byName = new Map([[ALL, []]])
	for (const sound of sounds) {
		for (const name of new Set([ALL, ...sound.tabs])) {
			if (!byName.has(name)) byName.set(name, [])
			byName.get(name).push(sound.id)
		}
	}
	return [...byName].map(([name, ids]) => ({ name, sounds: ids, groups: [] }))
}

/** Tab for the presets list: its own name, "All sounds" for the one with everything. */
export function tabLabel(name) {
	return name === ALL ? 'All sounds' : name || 'Tab'
}

function parseHex(hex) {
	const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || '')
	return match ? match.slice(1).map((part) => parseInt(part, 16)) : null
}

/** Black or white, whichever is easier to read on the color (WCAG contrast). */
function readableOn(rgb) {
	const [r, g, b] = rgb.map((v) => {
		const c = v / 255
		return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
	})
	const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
	return 1.05 / (luminance + 0.05) >= (luminance + 0.05) / 0.05 ? WHITE : BLACK
}

/**
 * Button style for the colors a user set in Sound Ninja. A Companion button
 * has no border, so a border color fills the button when there is no
 * background color. Empty when nothing is set.
 */
export function styleOf(color) {
	const style = {}
	const bg = parseHex(color?.bg) || parseHex(color?.border)
	const text = parseHex(color?.text)
	if (bg) {
		style.bgcolor = combineRgb(...bg)
		style.color = readableOn(bg)
	}
	if (text) style.color = combineRgb(...text)
	return style
}

/**
 * The colors of a sound. With `inherit`, a sound without colors of its own
 * gets those of its group, else those of its tab.
 */
export function soundStyle(board, soundId, inherit) {
	const own = styleOf(board.sounds.find((s) => s.id === soundId)?.color)
	if (!inherit || Object.keys(own).length) return own
	const tabs = board.tabs.filter((tab) => tab.name !== ALL)
	const candidates = [
		...board.tabs.flatMap((tab) => tab.groups.filter((g) => g.sounds.includes(soundId))),
		...tabs.filter((tab) => tab.sounds.includes(soundId) || tab.groups.some((g) => g.sounds.includes(soundId))),
	]
	for (const { color } of candidates) {
		const style = styleOf(color)
		if (Object.keys(style).length) return style
	}
	return {}
}
