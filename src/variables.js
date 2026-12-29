import { nameVariable } from './board.js'

export function updateVariables(self) {
	const definitions = {
		connected: { name: 'Connected' },
		playing_count: { name: 'Playing count' },
		last_triggered: { name: 'Last triggered sound ID' },
	}
	for (const sound of self.board.sounds) {
		definitions[nameVariable(sound.id)] = { name: `Name of the sound ${sound.id}` }
	}
	self.setVariableDefinitions(definitions)
	updateCounters(self)
	updateNames(self)
}

export function updateCounters(self) {
	self.setVariableValues({
		connected: self.connected ? 'true' : 'false',
		playing_count: self.board.playing.size,
		last_triggered: self.lastTriggered || '',
	})
}

export function updateNames(self) {
	self.setVariableValues(Object.fromEntries(self.board.sounds.map((s) => [nameVariable(s.id), s.name])))
}
