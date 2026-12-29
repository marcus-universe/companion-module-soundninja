import { InstanceBase, InstanceStatus } from '@companion-module/base'
import { getConfigFields } from './config.js'
import { SoundNinjaApi } from './api.js'
import { updateActions } from './actions.js'
import { updateFeedbacks } from './feedbacks.js'
import { readState } from './board.js'
import { updateCounters, updateNames, updateVariables } from './variables.js'
import { updatePresets } from './presets.js'
import { UpgradeScripts } from './upgrades.js'

export { UpgradeScripts }

export default class SoundNinjaInstance extends InstanceBase {
	async init(config) {
		this.config = config
		this.board = readState(null)
		this.connected = false
		this.lastTriggered = ''

		this.api = new SoundNinjaApi((level, msg) => this.log(level, msg))
		this.api.onState = (state) => this._applyState(state)
		this.api.onStatus = (kind, message) => this._applyStatus(kind, message)

		updateVariables(this)
		this._updateDefinitions()
		this._connect()
	}

	async destroy() {
		if (this.api) this.api.disconnect(true)
		this.connected = false
	}

	async configUpdated(config) {
		this.config = config
		this._connect()
	}

	getConfigFields() {
		return getConfigFields()
	}

	_connect() {
		this.api.configure(this.config.host, this.config.port, this.config.token)
		this.updateStatus(InstanceStatus.Connecting)
		this.api.connect()
	}

	_applyStatus(kind, message) {
		if (kind === 'ok') {
			this.connected = true
			this.updateStatus(InstanceStatus.Ok)
		} else if (kind === 'connecting') {
			this.connected = false
			this.updateStatus(InstanceStatus.Connecting)
		} else if (kind === 'bad_config') {
			this.connected = false
			this.updateStatus(InstanceStatus.BadConfig, message)
		} else {
			this.connected = false
			this.updateStatus(InstanceStatus.ConnectionFailure, message || 'Disconnected')
		}
		// Without a connection nobody knows what plays; the sounds stay, so that the buttons keep their names.
		if (!this.connected && this.board.playing.size) this._applyBoard({ ...this.board, playing: new Set() })
		else updateCounters(this)
	}

	_applyState(state) {
		this._applyBoard(readState(state))
	}

	/**
	 * Takes over a new board and tells Companion only about what is different.
	 * Starting and stopping a sound sends a whole state too, and must not
	 * rebuild every list.
	 */
	_applyBoard(board) {
		const before = this.board
		this.board = board
		const changed = (part) => JSON.stringify(part(before)) !== JSON.stringify(part(board))

		if (changed((b) => b.sounds.map((s) => s.id))) updateVariables(this)
		else if (changed((b) => b.sounds.map((s) => s.name))) updateNames(this)
		updateCounters(this)

		if (changed((b) => [b.sounds, b.tabs])) {
			this._updateDefinitions()
			this.checkFeedbacks('sound_colors')
		}
		if (changed((b) => [...b.playing])) this.checkFeedbacks('sound_playing')
	}

	_updateDefinitions() {
		updateActions(this)
		updateFeedbacks(this)
		updatePresets(this)
	}
}
