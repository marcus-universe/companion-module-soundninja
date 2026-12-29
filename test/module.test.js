import assert from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'
import { combineRgb } from '@companion-module/base'
import { FakeSoundNinja, startModule, until } from './server.js'

const horn = { id: 'aaaa1111', name: 'Horn', tabs: ['All', 'Show'], active: false }
const drum = { id: 'bbbb2222', name: 'Drum', tabs: ['All'], active: false }
const tabs = [
	{ name: 'All', sounds: ['bbbb2222', 'aaaa1111'], groups: [] },
	{
		name: 'Show',
		color: { border: '#0000ff' },
		sounds: [],
		groups: [{ name: 'Intro', color: { bg: '#00ff00' }, sounds: ['aaaa1111'] }],
	},
]

let ninja, companion

async function connect(state, options) {
	ninja.state = { ...ninja.state, ...state }
	companion = await startModule(ninja.port, options)
	await until(() => companion.variables[`sound_${horn.id}`], 'the first state')
}

beforeEach(async () => {
	ninja = new FakeSoundNinja()
	await ninja.start()
})

afterEach(async () => {
	await companion.module.destroy()
	await ninja.stop()
})

test('a renamed sound changes its variable, the lists and the presets by itself', async () => {
	await connect({ sounds: [horn, drum], tabs })
	assert.equal(companion.variables.sound_aaaa1111, 'Horn')
	assert.equal(companion.presets.sound_aaaa1111.style.text, '$(ninja:sound_aaaa1111)')

	ninja.publish({ sounds: [{ ...horn, name: 'Air horn' }, drum] })
	await until(() => companion.variables.sound_aaaa1111 === 'Air horn', 'the new name')
	const { choices } = companion.actions.trigger_sound.options.find((o) => o.id === 'soundId')
	assert.equal(choices[0].label, 'Air horn (aaaa1111)')
	assert.equal(companion.presets.sound_aaaa1111.name, 'Air horn')
	assert.equal(companion.presets.sound_aaaa1111.previewStyle.text, 'Air horn')
})

test('starting and stopping a sound rebuilds nothing', async () => {
	await connect({ sounds: [horn, drum], tabs })
	const { definitions } = companion
	companion.checked.length = 0

	ninja.publish({ sounds: [{ ...horn, active: true }, drum], playing: [horn.id] })
	await until(() => companion.variables.playing_count === 1, 'the playing sound')
	assert.equal(companion.feedback('sound_playing', { soundId: horn.id }), true)
	assert.deepEqual(companion.checked, ['sound_playing'])
	assert.equal(companion.definitions, definitions)
})

test('added and removed sounds come and go everywhere', async () => {
	await connect({ sounds: [horn], tabs })
	assert.ok(!('sound_bbbb2222' in companion.variables))

	ninja.publish({ sounds: [drum] })
	await until(() => companion.variables.sound_bbbb2222 === 'Drum', 'the new sound')
	assert.ok(!('sound_aaaa1111' in companion.variables))
	assert.deepEqual(Object.keys(companion.presets), ['stop_all', 'sound_bbbb2222'])
})

test('presets follow tabs, groups and the order of the board', async () => {
	await connect({ sounds: [horn, drum], tabs })
	const [control, all, show] = companion.structure
	assert.deepEqual(control.definitions, ['stop_all'])
	assert.equal(all.name, 'All sounds')
	assert.deepEqual(all.definitions, ['sound_bbbb2222', 'sound_aaaa1111'])
	assert.equal(show.name, 'Show')
	assert.deepEqual(
		show.definitions.map((g) => [g.name, g.presets]),
		[['Intro', ['sound_aaaa1111']]],
	)
})

test('Sound Ninja 0.8 without tabs and colors still gives presets by tab', async () => {
	await connect({ sounds: [horn, drum], tabs: undefined })
	assert.deepEqual(
		companion.structure.map((s) => [s.name, s.definitions]),
		[
			['Control', ['stop_all']],
			['All sounds', ['sound_aaaa1111', 'sound_bbbb2222']],
			['Show', ['sound_aaaa1111']],
		],
	)
	assert.deepEqual(companion.feedback('sound_colors', { soundId: horn.id, inherit: true }), {})
})

test('colors: own ones first, then on request those of group and tab', async () => {
	await connect({ sounds: [horn, drum], tabs })
	const colors = (soundId, inherit = false) => companion.feedback('sound_colors', { soundId, inherit })
	assert.deepEqual(colors(horn.id), {})
	assert.deepEqual(colors(horn.id, true), { bgcolor: combineRgb(0, 255, 0), color: combineRgb(0, 0, 0) })
	assert.deepEqual(colors(drum.id, true), {})
	assert.deepEqual(colors('gone', true), {})

	companion.checked.length = 0
	ninja.publish({ sounds: [{ ...horn, color: { border: '#000080', text: '#ffff00' } }, drum] })
	await until(() => companion.checked.includes('sound_colors'), 'the new color')
	assert.deepEqual(colors(horn.id, true), { bgcolor: combineRgb(0, 0, 128), color: combineRgb(255, 255, 0) })
})

test('comes back by itself after Sound Ninja was restarted, with what changed meanwhile', async () => {
	await connect({ sounds: [horn], tabs, playing: [horn.id] })
	const { port } = ninja
	await ninja.stop()
	await until(() => companion.status === 'connection_failure', 'the lost connection')
	assert.equal(companion.variables.connected, 'false')
	assert.equal(companion.variables.sound_aaaa1111, 'Horn')
	assert.equal(companion.feedback('sound_playing', { soundId: horn.id }), false)

	ninja.state = { ...ninja.state, sounds: [{ ...horn, name: 'Air horn' }] }
	await ninja.start(port)
	await until(() => companion.variables.sound_aaaa1111 === 'Air horn', 'the new state')
	assert.equal(companion.variables.connected, 'true')
	assert.equal(companion.status, 'ok')
})

test('notices a connection that died without closing', async () => {
	await connect({ sounds: [horn], tabs }, { timeout: 100, checkInterval: 50 })
	await until(() => ninja.commands.some((c) => c.cmd === 'ping'), 'the check')
	assert.equal(companion.status, 'ok')

	ninja.dead = true
	await until(() => companion.status === 'connection_failure', 'the dead connection')
	ninja.dead = false
	await until(() => companion.status === 'ok', 'the new connection')
})

test('a preset plays its sound', async () => {
	await connect({ sounds: [horn], tabs })
	const [action] = companion.presets.sound_aaaa1111.steps[0].down
	await companion.actions[action.actionId].callback(action)
	await until(() => ninja.commands.length, 'the command')
	assert.deepEqual(ninja.commands[0], { cmd: 'trigger', id: horn.id })
})
