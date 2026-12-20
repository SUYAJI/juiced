import * as Tone from 'tone'
import type { ChipSfx, Sound } from '../game/controller'
import { SONGS, isTrack, type MusicId } from '../game/songs'
import { ChipPlayer, heardAt } from './chip'
import { TrackPlayer } from './tracks'
import { levelToDb, loadVolume, type VolumeSetting } from './volume'

/** Physical-object sounds that are not tied to a button. */
export type Sfx = 'cartOut' | 'cartIn' | 'flip' | 'setDown'

/** The mix's own level, before the volume setting. */
const MIX_DB = -6

const rand = (a: number, b: number) => a + Math.random() * (b - a)

/**
 * All sound lives here: the cartridge's music and effects (see chip.ts),
 * and the handheld and lunchbox as objects, which click, thud, scrape and
 * rustle whether or not the power is on.
 */
export class AudioEngine implements Sound {
  private started = false
  private chipPlayer!: ChipPlayer
  private tracks!: TrackPlayer
  private master!: Tone.Volume
  private cloth: Tone.NoiseSynth | null = null

  // Tactile layer: plastic, rubber and metal sounds of the object itself.
  // Each voice is monophonic and very short; `at()` keeps every voice's
  // start times strictly increasing so rapid presses never throw.
  private tick!: Tone.NoiseSynth // the click of a part seating
  private tickBand!: Tone.Filter
  private thump!: Tone.MembraneSynth // the body of a press
  private slide!: Tone.NoiseSynth // plastic sliding against plastic
  private slideBand!: Tone.Filter
  private chirp!: Tone.Synth // little electronic responses
  private teeth!: Tone.NoiseSynth // zipper teeth, its own voice
  private last = new Map<object, number>()
  private volume: VolumeSetting = loadVolume()

  get isStarted(): boolean {
    return this.started
  }

  /** Must be called from a user gesture (click or key press). */
  async start(): Promise<void> {
    if (this.started) return
    await Tone.start()
    // Multiple gestures can await audio unlock together. Only the first builds the graph.
    if (this.started) return

    const master = new Tone.Volume(MIX_DB).toDestination()
    this.master = master
    this.applyVolume(0)
    this.chipPlayer = new ChipPlayer(master)
    this.tracks = new TrackPlayer(master)
    this.tracks.preload(['theme', 'menu', 'lunch', 'recess', 'clear'])

    // Tactile layer, kept well under the music.
    const fx = new Tone.Volume(-4).connect(master)
    this.tickBand = new Tone.Filter({
      type: 'bandpass',
      frequency: 3200,
      Q: 1.6,
    }).connect(fx)
    this.tick = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.001, decay: 0.016, sustain: 0, release: 0.008 },
    }).connect(this.tickBand)
    this.tick.volume.value = -10
    this.thump = new Tone.MembraneSynth({
      pitchDecay: 0.014,
      octaves: 2.5,
      envelope: { attack: 0.001, decay: 0.07, sustain: 0, release: 0.02 },
    }).connect(fx)
    this.thump.volume.value = -14
    this.slideBand = new Tone.Filter({
      type: 'bandpass',
      frequency: 1200,
      Q: 0.9,
    }).connect(fx)
    this.slide = new Tone.NoiseSynth({
      noise: { type: 'pink' },
      envelope: { attack: 0.02, decay: 0.08, sustain: 0.5, release: 0.05 },
    }).connect(this.slideBand)
    this.slide.volume.value = -12
    this.chirp = new Tone.Synth({
      oscillator: { type: 'square' },
      envelope: { attack: 0.001, decay: 0.05, sustain: 0.1, release: 0.03 },
    }).connect(fx)
    this.chirp.volume.value = -24
    const teethBand = new Tone.Filter({
      type: 'bandpass',
      frequency: 4300,
      Q: 2.5,
    }).connect(fx)
    this.teeth = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.001, decay: 0.009, sustain: 0, release: 0.005 },
    }).connect(teethBand)
    this.teeth.volume.value = -16

    this.started = true
  }

  now(): number {
    return Tone.now()
  }

  // ---- volume -------------------------------------------------------------

  get volumeSetting(): VolumeSetting {
    return { ...this.volume }
  }

  /** Set from the volume slider. Takes effect at once, or when sound starts. */
  setVolume(v: VolumeSetting): void {
    this.volume = { ...v }
    if (this.started) this.applyVolume(0.06)
  }

  private applyVolume(ramp: number): void {
    const { level, muted } = this.volume
    const silent = muted || level <= 0
    this.master.mute = silent
    if (silent) return
    const db = MIX_DB + levelToDb(level)
    if (ramp > 0) this.master.volume.rampTo(db, ramp)
    else this.master.volume.value = db
  }

  // ---- the cartridge ----------------------------------------------------

  get songId(): MusicId | null {
    if (!this.started) return null
    return this.tracks.current ?? this.chipPlayer.song?.id ?? null
  }

  /** Start a piece of music. `once` plays a recorded track without looping. */
  playSong(id: MusicId, opts: { once?: boolean } = {}): void {
    if (!this.started) return
    if (isTrack(id)) {
      this.chipPlayer.stop()
      this.tracks.play(id, !opts.once)
      return
    }
    this.tracks.stop()
    this.chipPlayer.play(SONGS[id])
  }

  stopSong(): void {
    if (!this.started) return
    this.chipPlayer.stop()
    this.tracks.stop()
  }

  pauseSong(): void {
    if (!this.started) return
    this.chipPlayer.pause()
    this.tracks.pause()
  }

  resumeSong(): void {
    if (!this.started) return
    if (this.tracks.current) this.tracks.resume()
    else this.chipPlayer.resume()
  }

  songTime(perfNow = performance.now()): number {
    if (!this.started) return 0
    return this.tracks.current
      ? this.tracks.time(heardAt(perfNow))
      : this.chipPlayer.time(perfNow)
  }

  chip(kind: ChipSfx): void {
    if (this.started) this.chipPlayer.sfx(kind)
  }

  /** Short original power-on chime. */
  bootChime(time: number): void {
    const lead = this.chipPlayer.lead
    lead.triggerAttackRelease('C5', '16n', time)
    lead.triggerAttackRelease('G5', '16n', time + 0.13)
    lead.triggerAttackRelease('C6', '16n', time + 0.3)
    lead.triggerAttackRelease('E6', '8n', time + 0.42)
  }

  // ---- Tactile layer: the object itself --------------------------------

  /** Next safe start time for a monophonic voice (strictly increasing). */
  private at(voice: object, offset = 0, gap = 0.012): number {
    const t = Math.max(
      Tone.now() + 0.004 + offset,
      (this.last.get(voice) ?? 0) + gap,
    )
    this.last.set(voice, t)
    return t
  }

  private click(freq: number, q: number, vel: number, offset = 0): void {
    const t = this.at(this.tick, offset)
    this.tickBand.frequency.setValueAtTime(freq * rand(0.93, 1.07), t)
    this.tickBand.Q.setValueAtTime(q, t)
    this.tick.triggerAttackRelease(0.012, t, vel * rand(0.8, 1))
  }

  private body(freq: number, vel: number, offset = 0): void {
    const t = this.at(this.thump, offset)
    this.thump.triggerAttackRelease(
      freq * rand(0.96, 1.04),
      0.05,
      t,
      vel * rand(0.85, 1),
    )
  }

  private scrape(
    from: number,
    to: number,
    length: number,
    vel: number,
    offset = 0,
  ): void {
    const t = this.at(this.slide, offset, length + 0.02)
    this.slideBand.frequency.setValueAtTime(from, t)
    this.slideBand.frequency.exponentialRampToValueAtTime(to, t + length)
    this.slide.triggerAttackRelease(length, t, vel)
  }

  /**
   * The mechanical feel of a button, heard whether or not the device is on:
   * a crisp rocker tick for the D-pad, a rubbery thud for A and B, a small
   * soft click for the Start and Select pills.
   */
  press(action: string): void {
    if (!this.started) return
    switch (action) {
      case 'up':
      case 'down':
      case 'left':
      case 'right':
        this.click(3800, 2.2, 0.75)
        this.body(260, 0.25)
        break
      case 'a':
        this.click(1900, 1.2, 0.6)
        this.body(150, 0.7)
        break
      case 'b':
        this.click(1600, 1.2, 0.6)
        this.body(124, 0.7)
        break
      case 'start':
      case 'select':
        this.click(2600, 1.6, 0.45)
        this.body(330, 0.18)
        break
    }
  }

  /** The power switch sliding along the top edge and snapping into place. */
  powerSwitch(): void {
    if (!this.started) return
    this.scrape(1500, 2600, 0.045, 0.35)
    this.click(3000, 2, 0.9, 0.05)
    this.body(190, 0.35, 0.05)
  }

  /** The screen losing power: a short falling electronic sigh. */
  powerDown(): void {
    if (!this.started) return
    const t = this.at(this.chirp)
    this.chirp.triggerAttack(880, t, 0.6)
    this.chirp.frequency.exponentialRampToValueAtTime(110, t + 0.2)
    this.chirp.triggerRelease(t + 0.2)
    this.last.set(this.chirp, t + 0.24)
  }

  /** Physical handling sounds. */
  sfx(kind: Sfx): void {
    if (!this.started) return
    switch (kind) {
      case 'cartOut': // pulled up the slot, then pops free
        this.scrape(700, 2200, 0.16, 0.55)
        this.body(92, 0.8, 0.15)
        this.click(1400, 1, 0.5, 0.15)
        break
      case 'cartIn': {
        // slid down, seats with a click, contacts answer with a chirp
        this.scrape(2200, 800, 0.12, 0.5)
        this.click(2300, 1.4, 1, 0.13)
        this.body(118, 0.8, 0.13)
        const t = this.at(this.chirp, 0.24)
        this.chirp.triggerAttackRelease(1568, 0.04, t, 0.7)
        this.chirp.triggerAttackRelease(2093, 0.05, t + 0.06, 0.7)
        this.last.set(this.chirp, t + 0.12)
        break
      }
      case 'flip': // turned over in the hand: a soft plastic swish
        this.scrape(600, 1800, 0.16, 0.9)
        this.click(2200, 0.9, 0.55, 0.15)
        this.body(210, 0.3, 0.15)
        break
      case 'setDown': // laid back in the padded tray
        this.body(70, 0.6)
        this.scrape(900, 500, 0.06, 0.25)
        break
    }
  }

  /**
   * Zipper teeth: a run of tiny ticks that speeds up mid-pull and eases off,
   * starting `delay` seconds from now and lasting `duration`.
   */
  zipper(duration: number, delay = 0): void {
    if (!this.started) return
    const n = Math.max(6, Math.round(duration * 24))
    const start = this.at(this.teeth, delay)
    let t = start
    for (let i = 0; i < n; i++) {
      // ease in-out spacing: slower at the ends, fastest in the middle
      const u = i / n
      const ti =
        start +
        duration * (u - (Math.sin(2 * Math.PI * u) / (2 * Math.PI)) * 0.6)
      t = Math.max(t + 0.006, ti)
      this.teeth.triggerAttackRelease(0.006, t, rand(0.45, 1))
    }
    this.last.set(this.teeth, t)
  }

  // ---- Lunchbox: fabric -----------------------------------------------

  /** Soft fabric handling: a short low-passed pink noise brush. */
  rustle(length = 0.4): void {
    if (!this.started) return
    if (!this.cloth) {
      const lp = new Tone.Filter({ type: 'lowpass', frequency: 1300, Q: 0.3 })
      const vol = new Tone.Volume(-19).connect(this.master)
      this.cloth = new Tone.NoiseSynth({
        noise: { type: 'pink' },
        envelope: { attack: 0.07, decay: length, sustain: 0, release: 0.1 },
      })
      this.cloth.chain(lp, vol)
    }
    try {
      this.cloth.triggerAttackRelease(length, Tone.now() + 0.01)
    } catch {
      /* overlapping rustle: ignore */
    }
  }
}
