import * as Tone from 'tone'
import { TRACKS, type TrackId } from '../game/songs'

// Plays the recorded music: title, menus, the two rounds, round clear. The files are packed by
// tools/pack_music.py: base64 text of a short header, then MP3 bytes
// scrambled so the file isn't playable or downloadable as audio as it sits. It is undone
// here before decoding. This isn't encryption, only a lock on the door.

const MAGIC = 'PJPM'
// Must match KEY in tools/pack_music.py.
const KEY = new TextEncoder().encode('tsubu-soft-1999-picnic-2000-pip!')
// libmp3lame's start delay, in samples, for decoders that don't trim it.
const MP3_DELAY = 1105

function unscramble(bytes: Uint8Array): Uint8Array {
  const out = new Uint8Array(bytes.length)
  for (let i = 0; i < bytes.length; i++)
    out[i] = bytes[i] ^ KEY[i % KEY.length] ^ ((i * 31) & 0xff)
  return out
}

interface Loaded {
  buffer: Tone.ToneAudioBuffer
  /** The loop, in seconds into the decoded buffer. */
  start: number
  end: number
}

async function load(id: TrackId): Promise<Loaded> {
  const url = `${import.meta.env.BASE_URL}${TRACKS[id].file}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`music ${id}: ${res.status}`)
  const text = (await res.text()).trim()
  const raw = Uint8Array.from(atob(text), (c) => c.charCodeAt(0))
  const head = new TextDecoder().decode(raw.subarray(0, 4))
  if (head !== MAGIC) throw new Error(`music ${id}: not a packed track`)
  const view = new DataView(raw.buffer, raw.byteOffset)
  const frames = view.getUint32(4, true)
  const rate = view.getUint32(8, true)
  const mp3 = unscramble(raw.subarray(12))
  const audio = await Tone.getContext().decodeAudioData(
    mp3.buffer as ArrayBuffer,
  )
  // Some browsers trim the encoder's start delay and end padding, some
  // don't. Either way, loop exactly the original length.
  const decoded = Math.round((audio.length * rate) / audio.sampleRate)
  const delay = decoded >= frames + MP3_DELAY ? MP3_DELAY : 0
  return {
    buffer: new Tone.ToneAudioBuffer(audio),
    start: delay / rate,
    end: Math.min(audio.duration, (delay + frames) / rate),
  }
}

export class TrackPlayer {
  /** The player for the current track. Each play gets its own. */
  private player: Tone.Player | null = null
  private cache = new Map<TrackId, Promise<Loaded | null>>()
  /** Tone needs each start strictly later than the one before. */
  private lastStart = 0
  /** The track asked for most recently, playing or still loading. */
  current: TrackId | null = null
  /** Context time the current play began at, less any time spent paused. */
  private began: number | null = null
  private pausedAt: number | null = null
  private loaded: Loaded | null = null

  constructor(private out: Tone.ToneAudioNode) {}

  private get(id: TrackId): Promise<Loaded | null> {
    let p = this.cache.get(id)
    if (!p) {
      p = load(id).catch((err: unknown) => {
        console.warn(err)
        this.cache.delete(id)
        return null
      })
      this.cache.set(id, p)
    }
    return p
  }

  /** Fetch and decode ahead of time, so the first play starts at once. */
  preload(ids: TrackId[]): void {
    ids.forEach((id) => void this.get(id))
  }

  /** Start a track from the top. Rounds play once; everything else loops. */
  play(id: TrackId, loop = true): void {
    this.stop()
    this.current = id
    void this.get(id).then((t) => {
      if (!t || this.current !== id) return
      this.loaded = t
      // A new player each time: changing `loop` on one that is still fading
      // out cancels its stop, and the old track would play on underneath.
      const p = new Tone.Player(t.buffer).connect(this.out)
      p.fadeIn = 0.02
      p.fadeOut = 0.12
      p.loop = loop
      p.loopStart = t.start
      p.loopEnd = t.end
      this.player = p
      this.startAt(0)
    })
  }

  private startAt(position: number): void {
    const t = this.loaded
    const p = this.player
    if (!t || !p) return
    if (p.state === 'started') p.stop()
    const at = Math.max(Tone.now() + 0.02, this.lastStart + 0.005)
    this.lastStart = at
    if (p.loop) p.start(at, t.start + position)
    else
      p.start(at, t.start + position, Math.max(0, t.end - t.start - position))
    this.began = at - position
    this.pausedAt = null
  }

  /** Fade the current player out, then let go of it. */
  private silence(): void {
    const p = this.player
    if (!p) return
    if (p.state === 'started')
      p.stop(Math.max(Tone.now(), this.lastStart + 0.001))
  }

  pause(): void {
    if (this.began === null || this.pausedAt !== null) return
    this.pausedAt = Math.max(0, Tone.immediate() - this.began)
    this.silence()
  }

  resume(): void {
    if (this.pausedAt === null) return
    this.startAt(this.pausedAt)
  }

  /**
   * Seconds since the current play began, at context time `at`. It keeps
   * counting after a one-shot track ends, and is 0 until the track starts.
   */
  time(at: number): number {
    if (this.began === null) return 0
    if (this.pausedAt !== null) return this.pausedAt
    return Math.max(0, at - this.began)
  }

  stop(): void {
    this.current = null
    this.began = null
    this.pausedAt = null
    this.loaded = null
    this.silence()
    const old = this.player
    this.player = null
    if (old) setTimeout(() => old.dispose(), 500)
  }
}
