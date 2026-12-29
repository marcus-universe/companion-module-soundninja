import { combineRgb } from '@companion-module/base'
import { nameVariable, soundStyle, tabLabel } from './board.js'

const WHITE = combineRgb(255, 255, 255)

export function updatePresets(self) {
	const presets = {
		stop_all: {
			type: 'simple',
			name: 'Stop All',
			style: {
				text: 'Stop All',
				size: '14',
				color: WHITE,
				bgcolor: combineRgb(140, 20, 20),
			},
			steps: [
				{
					down: [{ actionId: 'stop_all', options: {} }],
					up: [],
				},
			],
			feedbacks: [],
		},
	}
	for (const sound of self.board.sounds) presets[presetId(sound.id)] = soundPreset(self, sound)

	const structure = [{ id: 'control', name: 'Control', definitions: ['stop_all'] }]
	self.board.tabs.forEach((tab, i) => {
		const definitions = tabDefinitions(tab)
		if (definitions.length) structure.push({ id: `tab_${i}`, name: tabLabel(tab.name), definitions })
	})
	self.setPresetDefinitions(structure, presets)
}

function presetId(soundId) {
	return `sound_${soundId}`
}

/** A tab with groups lists its presets by group, one without as a plain list. */
function tabDefinitions(tab) {
	if (!tab.groups.length) return tab.sounds.map(presetId)
	const groups = [{ name: 'Without group', sounds: tab.sounds }, ...tab.groups]
	return groups
		.map((group, i) => ({
			id: `group_${i}`,
			type: 'simple',
			name: group.name || 'Group',
			presets: group.sounds.map(presetId),
		}))
		.filter((group) => group.presets.length)
}

function soundPreset(self, sound) {
	return {
		type: 'simple',
		name: sound.name,
		style: {
			// The variable, not the name: a button on a page then follows when the sound is renamed.
			text: `$(${self.label}:${nameVariable(sound.id)})`,
			size: '14',
			color: WHITE,
			bgcolor: combineRgb(30, 30, 30),
		},
		previewStyle: { text: sound.name, ...soundStyle(self.board, sound.id, false) },
		steps: [
			{
				down: [
					{
						actionId: 'trigger_sound',
						options: { useCustom: false, soundId: sound.id, customId: '' },
					},
				],
				up: [],
			},
		],
		// In this order: the later one wins, so a playing sound is green in any color.
		feedbacks: [
			{
				feedbackId: 'sound_colors',
				options: { soundId: sound.id, inherit: false },
			},
			{
				feedbackId: 'sound_playing',
				options: { soundId: sound.id },
				style: {
					bgcolor: combineRgb(0, 160, 80),
					color: WHITE,
				},
			},
		],
	}
}
