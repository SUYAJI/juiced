import * as Tone from 'tone'
import type { ChipSfx } from '../game/controller'
import {
  chordTones,
  noteName,
  parseBar,
  stepSeconds,
  type DrumStyle,
  type Song,
} from '../game/songs'

// A small sound driver in the spirit of the Game Boy Color's four
// channels: two pulse waves (melody and harmony), a wave channel for bass,
// and noise for drums. Songs are scheduled whole on the Transport when they
// start; the round's melody is left out so the player's pops play it.

const DRUMS: Record<
  DrumStyle,
  { k?: number[]; s?: number[]; h?: number[]; crash?: number[] }
> = {
  none: {},
  bell: { h: [0, 8] },
  light: { k: [0], h: [0, 2, 4, 6, 8, 10, 12, 14] },
  beat: { k: [0, 8, 10], s: [4, 12], h: [0, 2, 4, 6, 8, 10, 12, 14] },
  drive: { k: [0, 6, 8], s: [4, 12, 15], h: [...Array(16).keys()] },
  fill: { k: [0], s: [8, 10, 12, 13, 14, 15], h: [0, 2, 4, 6] },
  end: { k: [0], crash: [0] },
}

export class ChipPlayer {
  readonly lead: Tone.PolySynth<Tone.Synth>
  private harm: Tone.PolySynth<Tone.Synth>
  private bass: Tone.PolySynth<Tone.Synth>
  private kick: Tone.MembraneSynth
  private snare: Tone.NoiseSynth
  private hat: Tone.NoiseSynth
  private crash: Tone.NoiseSynth
  private blips: Tone.PolySynth<Tone.Synth>
  private pop: Tone.NoiseSynth
  private popBand: Tone.Filter
  private last = new Map<object, number>()
  private current: Song | null = null

  constructor(out: Tone.ToneAudioNode) {
    const bus = new Tone.Volume(-2).connect(out)
    this.lead = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'pulse', width: 0.5 },
      envelope: { attack: 0.002, decay: 0.16, sustain: 0.35, release: 0.12 },
    }).connect(bus)
    this.lead.volume.value = -9
    this.lead.maxPolyphony = 6

    this.harm = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'square' },
      envelope: { attack: 0.002, decay: 0.08, sustain: 0.15, release: 0.05 },
    }).connect(bus)
    this.harm.volume.value = -25
    this.harm.maxPolyphony = 8

    this.bass = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.004, decay: 0.1, sustain: 0.7, release: 0.05 },
    }).connect(bus)
    this.bass.volume.value = -7
    this.bass.maxPolyphony = 4

    this.kick = new Tone.MembraneSynth({
      oscillator: { type: 'square' },
      pitchDecay: 0.03,
      octaves: 4,
      envelope: { attack: 0.001, decay: 0.12, sustain: 0, release: 0.02 },
    }).connect(bus)
    this.kick.volume.value = -16
    const hatHp = new Tone.Filter({
      type: 'highpass',
      frequency: 7000,
    }).connect(bus)
    this.hat = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.001, decay: 0.025, sustain: 0, release: 0.01 },
    }).connect(hatHp)
    this.hat.volume.value = -22
    const snareBp = new Tone.Filter({
      type: 'bandpass',
      frequency: 2400,
      Q: 0.6,
    }).connect(bus)
    this.snare = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.001, decay: 0.11, sustain: 0, release: 0.03 },
    }).connect(snareBp)
    this.snare.volume.value = -12
    this.crash = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.001, decay: 0.6, sustain: 0, release: 0.2 },
    }).connect(hatHp)
    this.crash.volume.value = -20

    this.blips = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'pulse', width: 0.25 },
      envelope: { attack: 0.001, decay: 0.05, sustain: 0.1, release: 0.03 },
    }).connect(bus)
    this.blips.volume.value = -17
    this.blips.maxPolyphony = 6
    this.popBand = new Tone.Filter({
      type: 'bandpass',
      frequency: 3000,
      Q: 1.2,
    }).connect(bus)
    this.pop = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.001, decay: 0.04, sustain: 0, release: 0.01 },
    }).connect(this.popBand)
    this.pop.volume.value = -14
  }

  get song(): Song | null {
    return this.current
  }

  /**
   * Start a song from the top. `auto` plays its melody too (title theme,
   * jingles, the sound test); otherwise the bars marked for play are left
   * to the player.
   */
  play(song: Song, auto: boolean): void {
    this.stop()
    this.current = song
    const tr = Tone.getTransport()
    tr.bpm.value = song.bpm
    const dt = stepSeconds(song)
    const bars = song.lead.length
    const [from, to] = song.play ?? [0, 0]

    for (let b = 0; b < bars; b++) {
      const base = b * 16 * dt
      // melody
      if (auto || b < from || b >= to) {
        const steps = parseBar(song.lead[b])
        steps.forEach((tok, s) => {
          if (!tok) return
          let len = 1
          while (s + len < 16 && !steps[s + len] && len < 4) len++
          const note = tok.note
          tr.schedule(
            (t) => this.lead.triggerAttackRelease(note, len * dt * 0.9, t, 0.9),
            base + s * dt,
          )
        })
      }
      // harmony and bass from the chords
      const names = song.chords[b].split(' ')
      names.forEach((name, half) => {
        const { root, tones } = chordTones(name)
        const span = names.length === 1 ? 16 : 8
        const start = half * 8
        for (let s = start; s < start + span; s++) {
          const t = base + s * dt
          const i = s - start
          if (song.harmony === 'arp') {
            const seq = [0, 1, 2, 3]
            const k = seq[i % 4]
            const m = root + 12 + (k === 3 ? 12 : tones[k])
            this.at(tr, t, (tt) =>
              this.harm.triggerAttackRelease(noteName(m), dt * 0.8, tt, 0.7),
            )
          } else if (song.harmony === 'stabs' && i % 4 === 2) {
            const chord = tones.map((x) => noteName(root + 12 + x))
            this.at(tr, t, (tt) =>
              this.harm.triggerAttackRelease(chord, dt * 1.2, tt, 0.6),
            )
          } else if (song.harmony === 'pad' && i === 0) {
            const chord = tones.map((x) => noteName(root + 12 + x))
            this.at(tr, t, (tt) =>
              this.harm.triggerAttackRelease(chord, span * dt * 0.95, tt, 0.6),
            )
          }
          if (song.bass === 'quarters' && i % 4 === 0) {
            const m = root - 12 + ((i / 4) % 2 ? 7 : 0)
            this.at(tr, t, (tt) =>
              this.bass.triggerAttackRelease(noteName(m), dt * 3.2, tt, 0.9),
            )
          } else if (song.bass === 'eighths' && i % 2 === 0) {
            const m = root - 12 + ((i / 2) % 2 ? 12 : 0)
            this.at(tr, t, (tt) =>
              this.bass.triggerAttackRelease(noteName(m), dt * 1.6, tt, 0.9),
            )
          } else if (song.bass === 'held' && i === 0) {
            this.at(tr, t, (tt) =>
              this.bass.triggerAttackRelease(
                noteName(root - 12),
                span * dt,
                tt,
                0.9,
              ),
            )
          }
        }
      })
      // drums
      const d = DRUMS[song.drums[b]]
      d.k?.forEach((s) =>
        this.at(tr, base + s * dt, (t) =>
          this.kick.triggerAttackRelease('C2', 0.1, t),
        ),
      )
      d.s?.forEach((s) =>
        this.at(tr, base + s * dt, (t) =>
          this.snare.triggerAttackRelease(0.1, t),
        ),
      )
      d.h?.forEach((s) =>
        this.at(tr, base + s * dt, (t) =>
          this.hat.triggerAttackRelease(0.02, t, s % 4 === 0 ? 1 : 0.55),
        ),
      )
      d.crash?.forEach((s) =>
        this.at(tr, base + s * dt, (t) =>
          this.crash.triggerAttackRelease(0.5, t),
        ),
      )
    }

    if (song.loop) {
      tr.loop = true
      tr.loopStart = 0
      tr.loopEnd = bars * 16 * dt
    }
    tr.start(Tone.now() + 0.06, 0)
  }

  /** Transport callbacks for one instrument at one moment; a helper for brevity. */
  private at(
    tr: ReturnType<typeof Tone.getTransport>,
    when: number,
    fn: (t: number) => void,
  ): void {
    tr.schedule(fn, when)
  }

  stop(): void {
    const tr = Tone.getTransport()
    tr.stop()
    tr.cancel(0)
    tr.loop = false
    tr.position = 0
    this.lead.releaseAll()
    this.harm.releaseAll()
    this.bass.releaseAll()
    this.current = null
  }

  pause(): void {
    Tone.getTransport().pause()
    this.harm.releaseAll()
    this.bass.releaseAll()
  }

  resume(): void {
    Tone.getTransport().start(Tone.now() + 0.05)
  }

  /** The song's position at the moment `perfNow` reaches the speakers. */
  time(perfNow: number): number {
    if (!this.current) return 0
    return Tone.getTransport().getSecondsAtTime(heardAt(perfNow))
  }

  /** Next safe start time for a monophonic voice (strictly increasing). */
  private next(voice: object, gap = 0.01): number {
    const t = Math.max(Tone.now() + 0.004, (this.last.get(voice) ?? 0) + gap)
    this.last.set(voice, t)
    return t
  }

  sfx(kind: ChipSfx): void {
    const b = this.blips
    const t = Tone.now()
    switch (kind) {
      case 'cursor':
        b.triggerAttackRelease('C6', 0.03, t, 0.8)
        break
      case 'decide':
        b.triggerAttackRelease('E6', 0.04, t, 0.9)
        b.triggerAttackRelease('A6', 0.08, t + 0.06, 0.9)
        break
      case 'cancel':
        b.triggerAttackRelease('A5', 0.04, t, 0.8)
        b.triggerAttackRelease('E5', 0.07, t + 0.06, 0.8)
        break
      case 'buzzer':
        b.triggerAttackRelease('D3', 0.22, t, 1)
        break
      case 'pause':
        b.triggerAttackRelease('C6', 0.04, t, 0.8)
        b.triggerAttackRelease('G6', 0.06, t + 0.05, 0.8)
        break
      case 'pop': {
        const tt = this.next(this.pop)
        this.popBand.frequency.setValueAtTime(3600, tt)
        this.pop.triggerAttackRelease(0.03, tt, 0.9)
        break
      }
      case 'miss': {
        const tt = this.next(this.pop)
        this.popBand.frequency.setValueAtTime(500, tt)
        this.pop.triggerAttackRelease(0.06, tt, 1)
        b.triggerAttackRelease('G3', 0.08, t, 0.5)
        break
      }
      case 'puff': {
        const tt = this.next(this.pop)
        this.popBand.frequency.setValueAtTime(1200, tt)
        this.pop.triggerAttackRelease(0.04, tt, 0.35)
        break
      }
    }
  }
}

/**
 * Audio-context time of the sound reaching the speakers at `perfNow`
 * (a performance.now() reading), so judging lines up with what is heard.
 */
function heardAt(perfNow: number): number {
  const raw = Tone.getContext().rawContext as unknown as {
    currentTime: number
    outputLatency?: number
    baseLatency?: number
    getOutputTimestamp?: () => {
      contextTime?: number
      performanceTime?: number
    }
  }
  try {
    const ts = raw.getOutputTimestamp?.()
    if (ts && ts.contextTime && ts.performanceTime) {
      return ts.contextTime + (perfNow - ts.performanceTime) / 1000
    }
  } catch {
    /* fall back below */
  }
  const lag = raw.outputLatency || raw.baseLatency || 0
  return raw.currentTime - lag + (perfNow - performance.now()) / 1000
}
