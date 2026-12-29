const BACKOFF_START = 1000
const BACKOFF_MAX = 15000
/** Longest wait for an answer or for a connection to open. */
const TIMEOUT = 5000
/** How often a connection that says nothing is checked. */
const CHECK_INTERVAL = 10000

export class SoundNinjaApi {
	constructor(log) {
		this.log = log
		this.timeout = TIMEOUT
		this.checkInterval = CHECK_INTERVAL
		this.ws = null
		this.destroyed = false
		this.backoff = BACKOFF_START
		this.reconnectTimer = null
		this.checkTimer = null
		this.onState = null
		this.onStatus = null
		this.host = ''
		this.port = 7331
		this.token = ''
	}

	configure(host, port, token) {
		this.host = (host || '').trim()
		this.port = Number(port) || 7331
		this.token = (token || '').trim()
	}

	baseHttp() {
		return `http://${this.host}:${this.port}`
	}

	qs() {
		return this.token ? `?token=${encodeURIComponent(this.token)}` : ''
	}

	headers(json = false) {
		const h = {}
		if (json) h['Content-Type'] = 'application/json'
		if (this.token) h.Authorization = `Bearer ${this.token}`
		return h
	}

	async rest(method, path, body) {
		const url = `${this.baseHttp()}/api/v1${path}${this.qs()}`
		const res = await fetch(url, {
			method,
			headers: this.headers(body != null),
			body: body != null ? JSON.stringify(body) : undefined,
			signal: AbortSignal.timeout(this.timeout),
		})
		if (!res.ok) {
			throw new Error(`${method} ${path} → ${res.status}`)
		}
		const text = await res.text()
		return text ? JSON.parse(text) : null
	}

	async probe() {
		return this.rest('GET', '/info')
	}

	async trigger(id) {
		if (this.ws && this.ws.readyState === 1) {
			this.ws.send(JSON.stringify({ cmd: 'trigger', id }))
			return
		}
		await this.rest('POST', '/trigger', { id })
	}

	async stop(id) {
		const payload = id ? { id } : {}
		if (this.ws && this.ws.readyState === 1) {
			this.ws.send(JSON.stringify({ cmd: 'stop', id: id || undefined }))
			return
		}
		await this.rest('POST', '/stop', payload)
	}

	connect() {
		this.disconnect(false)
		this.destroyed = false
		if (!this.host) {
			this._setStatus('bad_config', 'Missing target IP')
			return
		}
		this._setStatus('connecting')
		this._open()
	}

	disconnect(destroy = true) {
		if (destroy) this.destroyed = true
		if (this.reconnectTimer) {
			clearTimeout(this.reconnectTimer)
			this.reconnectTimer = null
		}
		this._dropSocket()
	}

	/** Lets go of the socket without waiting for its close event, which a dead connection never delivers. */
	_dropSocket() {
		clearTimeout(this.checkTimer)
		this.checkTimer = null
		const socket = this.ws
		this.ws = null
		if (!socket) return
		socket.onopen = null
		socket.onclose = null
		socket.onmessage = null
		// Closing a socket that is still connecting reports an error first.
		socket.onerror = () => {}
		try {
			socket.close()
		} catch {
			/* ignore */
		}
	}

	_lost(message) {
		this._dropSocket()
		if (this.destroyed) return
		this._setStatus('error', message)
		this._scheduleReconnect()
	}

	/**
	 * A computer that loses power or network closes nothing: the socket looks
	 * open and stays silent for good. So Sound Ninja is asked regularly whether
	 * it is still there. The message on the socket is one it ignores; if Sound
	 * Ninja was restarted meanwhile, sending it is what makes the old socket
	 * fail.
	 */
	_scheduleCheck(socket, failed = 0) {
		this.checkTimer = setTimeout(async () => {
			try {
				socket.send(JSON.stringify({ cmd: 'ping' }))
				await this.probe()
				failed = 0
			} catch (e) {
				failed++
				this.log('debug', `No answer from Sound Ninja: ${e}`)
			}
			if (this.ws !== socket) return
			if (failed >= 2) this._lost('No answer from Sound Ninja')
			else this._scheduleCheck(socket, failed)
		}, this.checkInterval)
	}

	_open() {
		if (this.destroyed) return
		const url = `ws://${this.host}:${this.port}/api/v1/ws${this.qs()}`
		let socket
		try {
			socket = new WebSocket(url)
		} catch (e) {
			this.log('error', `WebSocket create failed: ${e}`)
			this._scheduleReconnect()
			return
		}
		this.ws = socket
		this.checkTimer = setTimeout(() => this._lost('No answer from Sound Ninja'), this.timeout)
		socket.onopen = () => {
			clearTimeout(this.checkTimer)
			this._scheduleCheck(socket)
			this.backoff = BACKOFF_START
			this._setStatus('ok')
		}
		socket.onmessage = (ev) => {
			try {
				const data = typeof ev.data === 'string' ? JSON.parse(ev.data) : null
				if (data && data.type === 'state' && typeof this.onState === 'function') {
					this.onState(data)
				}
			} catch (e) {
				this.log('debug', `Bad WS frame: ${e}`)
			}
		}
		socket.onerror = () => {
			/* onclose handles reconnect */
		}
		socket.onclose = () => {
			this._lost('Disconnected')
		}
	}

	_scheduleReconnect() {
		if (this.destroyed || this.reconnectTimer) return
		const wait = this.backoff
		this.backoff = Math.min(this.backoff * 2, BACKOFF_MAX)
		this.reconnectTimer = setTimeout(() => {
			this.reconnectTimer = null
			this._open()
		}, wait)
	}

	_setStatus(kind, message) {
		if (typeof this.onStatus === 'function') this.onStatus(kind, message)
	}
}
