import * as Tone from 'tone'
import { TRACKS, type TrackId } from '../game/songs'

// Plays the recorded title and menu music. The files are packed by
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
  private player: Tone.Player
  private cache = new Map<TrackId, Promise<Loaded | null>>()
  /** Tone needs each start strictly later than the one before. */
  private lastStart = 0
  /** The track asked for most recently, playing or still loading. */
  current: TrackId | null = null

  constructor(out: Tone.ToneAudioNode) {
    this.player = new Tone.Player().connect(out)
    this.player.loop = true
    this.player.fadeIn = 0.02
    this.player.fadeOut = 0.12
  }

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

  play(id: TrackId): void {
    this.stop()
    this.current = id
    void this.get(id).then((t) => {
      if (!t || this.current !== id) return
      const p = this.player
      if (p.state === 'started') p.stop()
      p.buffer = t.buffer
      p.loopStart = t.start
      p.loopEnd = t.end
      const at = Math.max(Tone.now() + 0.02, this.lastStart + 0.005)
      this.lastStart = at
      p.start(at, t.start)
    })
  }

  stop(): void {
    this.current = null
    if (this.player.state === 'started')
      this.player.stop(Math.max(Tone.now(), this.lastStart + 0.001))
  }
}
