/** Stand-in for Sound Ninja's remote server and for the Companion around the module. */
import { createServer } from 'node:http'
import { WebSocketServer } from 'ws'
import SoundNinjaInstance from '../src/main.js'

globalThis.COMPANION_LOGGER = () => {}

export class FakeSoundNinja {
	state = { sounds: [], playing: [], tabs: [] }
	commands = []
	/** Answers nothing any more, but closes nothing either, like a computer without power. */
	dead = false

	async start(port = 0) {
		this.http = createServer((req, res) => {
			if (this.dead) return
			res.setHeader('Content-Type', 'application/json')
			res.end(JSON.stringify({ app: 'SoundNinja', version: '0.9.0', protocol: 1, requiresToken: false }))
		})
		this.wss = new WebSocketServer({ server: this.http, path: '/api/v1/ws' })
		this.wss.on('connection', (socket) => {
			socket.on('message', (data) => this.commands.push(JSON.parse(data)))
			this.#send(socket)
		})
		await new Promise((resolve) => this.http.listen(port, '127.0.0.1', resolve))
		this.port = this.http.address().port
	}

	#send(socket) {
		socket.send(JSON.stringify({ type: 'state', ...this.state }))
	}

	publish(state) {
		this.state = { ...this.state, ...state }
		for (const socket of this.wss.clients) this.#send(socket)
	}

	async stop() {
		for (const socket of this.wss.clients) socket.terminate()
		this.http.closeAllConnections()
		await new Promise((resolve) => this.http.close(resolve))
	}
}

/** Runs the real module and keeps what it tells Companion. */
export async function startModule(port, options = {}) {
	const seen = { definitions: 0, checked: [], variables: {}, status: null }
	const context = {
		_isInstanceContext: true,
		id: 'test',
		label: 'ninja',
		setActionDefinitions: (actions) => {
			seen.actions = actions
			seen.definitions++
		},
		setFeedbackDefinitions: (feedbacks) => (seen.feedbacks = feedbacks),
		setPresetDefinitions: (structure, presets) => Object.assign(seen, { structure, presets }),
		setVariableDefinitions: (definitions) => {
			seen.variableDefinitions = definitions
			for (const id of Object.keys(seen.variables)) if (!(id in definitions)) delete seen.variables[id]
		},
		setVariableValues: (values) => Object.assign(seen.variables, values),
		checkFeedbacks: (types) => seen.checked.push(...types),
		updateStatus: (status) => (seen.status = status),
	}
	const module = new SoundNinjaInstance(context)
	seen.module = module
	seen.feedback = (feedbackId, options) => seen.feedbacks[feedbackId].callback({ options })
	const connect = module._connect
	module._connect = function () {
		Object.assign(this.api, options)
		connect.call(this)
	}
	await module.init({ host: '127.0.0.1', port, token: '' })
	return seen
}

/** Waits until `check` holds; fails with `what` after three seconds. */
export async function until(check, what) {
	const end = Date.now() + 3000
	while (!check()) {
		if (Date.now() > end) throw new Error(`Timed out: ${what}`)
		await new Promise((resolve) => setTimeout(resolve, 5))
	}
}
