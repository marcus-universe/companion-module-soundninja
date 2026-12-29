import { combineRgb } from '@companion-module/base'
import { soundChoices } from './actions.js'
import { soundStyle } from './board.js'

export function updateFeedbacks(self) {
	const choices = soundChoices(self)
	const soundOption = {
		type: 'dropdown',
		id: 'soundId',
		label: 'Sound',
		default: choices[0]?.id || '',
		choices,
	}
	self.setFeedbackDefinitions({
		sound_playing: {
			type: 'boolean',
			name: 'Sound Playing',
			description: 'True while the selected sound is playing.',
			defaultStyle: {
				bgcolor: combineRgb(0, 160, 80),
				color: combineRgb(255, 255, 255),
			},
			options: [soundOption],
			callback: (feedback) => self.board.playing.has(feedback.options.soundId),
		},
		sound_colors: {
			type: 'advanced',
			name: 'Sound Colors',
			description:
				'The button takes the colors the sound has in Sound Ninja (0.9.0 or newer). Put it above "Sound Playing", so that a playing sound still stands out.',
			options: [
				soundOption,
				{
					type: 'checkbox',
					id: 'inherit',
					label: 'Without colors of its own: use those of the group or tab',
					default: false,
				},
			],
			callback: (feedback) => soundStyle(self.board, feedback.options.soundId, feedback.options.inherit),
		},
	})
}
