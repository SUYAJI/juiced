import { buildChart, type ChartNote } from './chart'
import { BOOT_MS, DEV_SPLASH_MS, PUB_SPLASH_MS } from './constants'
import {
  CLEAR_AT,
  accuracy,
  gradeFor,
  points,
  settle,
  type Judgment,
} from './judge'
import { emptySave, writeSave, type SaveData } from './save'
import {
  MUSIC_LIST,
  STAGES,
  songSeconds,
  type MusicId,
  type TrackId,
} from './songs'
import type { GameStore } from './store'
import { MENU, SE_NAMES, HOWTO } from './text'
import type { GameState, Run, Screen } from './types'

export type Action =
  'left' | 'right' | 'up' | 'down' | 'a' | 'b' | 'start' | 'select'

export type ChipSfx =
  'cursor' | 'decide' | 'cancel' | 'pop' | 'miss' | 'buzzer' | 'pause' | 'puff'

/** What the game needs from the sound engine (the real one, or a stand-in in tests). */
export interface Sound {
  readonly isStarted: boolean
  readonly songId: MusicId | null
  start(): Promise<void>
  now(): number
  press(action: string): void
  powerSwitch(): void
  powerDown(): void
  bootChime(time: number): void
  playSong(id: MusicId, opts?: { auto?: boolean }): void
  stopSong(): void
  pauseSong(): void
  resumeSong(): void
  /** Position in the current song as it is being heard, in seconds. */
  songTime(perfNow?: number): number
  chip(kind: ChipSfx): void
}

export type PressListener = (action: Action) => void

/** Screens where the title theme plays. */
const THEMED: Screen[] = [
  'title',
  'menu',
  'select',
  'howto',
  'options',
  'records',
]

const CHARTS: ChartNote[][] = STAGES.map(buildChart)

/** Results can't be skipped by a press that was meant for the round. */
const RESULTS_LOCK_MS = 900

/**
 * The cartridge's rules: which screen is up, what each button does on it,
 * and the rounds themselves. Judging works on song time as it is heard,
 * so a press is compared with the music, not with the frame.
 */
export class GameController {
  private bootTimer: ReturnType<typeof setTimeout> | null = null
  private pressListeners = new Set<PressListener>()
  /** True while the cartridge is out: no power. */
  private powerBlocked = false

  constructor(
    private store: GameStore,
    private engine: Sound,
  ) {}

  /** Called from any gesture before handling it; unlocks audio once. */
  async ensureAudio(): Promise<void> {
    if (this.engine.isStarted) return
    await this.engine.start()
    this.store.set({ audioReady: true })
    const s = this.store.get()
    if (s.power === 'on' && THEMED.includes(s.screen)) this.themeMusic(s.screen)
  }

  /**
   * Observe button presses (from keyboard or UI) regardless of whether the
   * game acts on them. The 3D handheld uses this to depress its buttons.
   */
  onPress(listener: PressListener): () => void {
    this.pressListeners.add(listener)
    return () => this.pressListeners.delete(listener)
  }

  /** Song time for drawing, as heard. */
  songTime(now = performance.now()): number {
    return this.engine.songTime(now)
  }

  dispatch(action: Action, now = performance.now()): void {
    this.pressListeners.forEach((l) => l(action))
    // The button itself clicks, on or off, like the real thing.
    this.engine.press(action)
    const s = this.store.get()
    if (s.power === 'off') return
    if (s.power === 'booting') {
      this.finishBoot()
      return
    }
    switch (s.screen) {
      case 'dev':
      case 'pub':
        if (action === 'a' || action === 'b' || action === 'start')
          this.afterSplash()
        return
      case 'title':
        if (action === 'start' || action === 'a') {
          this.engine.chip('decide')
          this.go('menu', { cursor: 0 })
        }
        return
      case 'menu':
        return this.menuInput(action)
      case 'select':
        return this.selectInput(action)
      case 'howto':
        return this.howtoInput(action)
      case 'sound':
        return this.soundInput(action)
      case 'options':
        return this.optionsInput(action)
      case 'records':
        if (action === 'a' || action === 'b' || action === 'start') {
          this.engine.chip('cancel')
          this.go('menu', { cursor: 4 })
        }
        return
      case 'stage':
        return this.stageInput(action, now)
      case 'results':
        if (
          (action === 'a' || action === 'start') &&
          now - s.screenAt > RESULTS_LOCK_MS
        ) {
          this.engine.chip('decide')
          const r = s.result
          const next =
            r && r.cleared && r.stage + 1 < STAGES.length
              ? r.stage + 1
              : (r?.stage ?? 0)
          this.go('select', {
            cursor: Math.min(next, s.save.unlocked - 1),
            run: null,
          })
        }
        return
    }
  }

  /** Once per frame: splash timing, missed bubbles, the end of a round. */
  tick(now = performance.now()): void {
    const s = this.store.get()
    if (s.power !== 'on') return
    if (s.screen === 'dev' && now - s.screenAt > DEV_SPLASH_MS)
      this.afterSplash()
    else if (s.screen === 'pub' && now - s.screenAt > PUB_SPLASH_MS)
      this.afterSplash()
    else if (s.screen === 'stage' && s.run && !s.run.paused)
      this.stageTick(s.run, now)
  }

  // ---- power ------------------------------------------------------------

  togglePower(): void {
    this.engine.powerSwitch()
    if (this.store.get().power === 'off') this.powerOn()
    else this.powerOff()
  }

  /** The cartridge came out (true) or is back in (false). */
  setPowerBlocked(blocked: boolean): void {
    this.powerBlocked = blocked
    if (blocked) this.powerOff()
  }

  get isPowerBlocked(): boolean {
    return this.powerBlocked
  }

  powerOn(): void {
    if (this.powerBlocked) return
    if (this.store.get().power !== 'off') return
    this.store.set({ power: 'booting', bootStartedAt: performance.now() })
    if (this.engine.isStarted) this.engine.bootChime(this.engine.now() + 0.45)
    this.bootTimer = setTimeout(() => this.finishBoot(), BOOT_MS)
  }

  powerOff(): void {
    if (this.store.get().power === 'off') return
    this.clearBootTimer()
    this.engine.stopSong()
    this.engine.powerDown()
    // a round in progress is lost, like pulling the plug
    this.store.set({
      power: 'off',
      screen: 'dev',
      run: null,
      result: null,
      confirmErase: false,
    })
  }

  private finishBoot(): void {
    this.clearBootTimer()
    if (this.store.get().power !== 'booting') return
    this.store.set({ power: 'on' })
    this.go('dev')
  }

  private clearBootTimer(): void {
    if (this.bootTimer !== null) {
      clearTimeout(this.bootTimer)
      this.bootTimer = null
    }
  }

  /** Release timers and audio; call when the host unmounts. */
  dispose(): void {
    this.clearBootTimer()
    this.engine.stopSong()
    this.pressListeners.clear()
  }

  // ---- moving between screens --------------------------------------------

  private go(screen: Screen, patch: Partial<GameState> = {}): void {
    this.store.set({
      screen,
      screenAt: performance.now(),
      cursor: 0,
      confirmErase: false,
      ...patch,
    })
    if (screen === 'dev') this.engine.playSong('dev')
    else if (screen === 'pub') this.engine.playSong('pub')
    else if (THEMED.includes(screen)) this.themeMusic(screen)
  }

  /** The title has its theme; every menu behind it shares a calmer one. */
  private themeMusic(screen: Screen): void {
    const want: TrackId = screen === 'title' ? 'theme' : 'menu'
    if (this.engine.isStarted && this.engine.songId !== want)
      this.engine.playSong(want)
  }

  private afterSplash(): void {
    const s = this.store.get()
    if (s.screen === 'dev') this.go('pub')
    else this.go('title')
  }

  private moveCursor(action: Action, count: number): boolean {
    const s = this.store.get()
    if (action !== 'up' && action !== 'down') return false
    const cursor = (s.cursor + (action === 'up' ? -1 : 1) + count) % count
    this.store.set({ cursor })
    this.engine.chip('cursor')
    return true
  }

  private menuInput(action: Action): void {
    if (this.moveCursor(action, MENU.length)) return
    const s = this.store.get()
    if (action === 'b') {
      this.engine.chip('cancel')
      this.go('title')
      return
    }
    if (action !== 'a' && action !== 'start') return
    this.engine.chip('decide')
    switch (s.cursor) {
      case 0:
        return this.go('select', { cursor: s.save.unlocked - 1 })
      case 1:
        return this.go('howto', { page: 0 })
      case 2:
        this.engine.stopSong()
        return this.go('sound', { soundRow: 0, soundPlaying: null })
      case 3:
        return this.go('options')
      case 4:
        return this.go('records')
    }
  }

  private selectInput(action: Action): void {
    if (this.moveCursor(action, STAGES.length)) return
    const s = this.store.get()
    if (action === 'b') {
      this.engine.chip('cancel')
      this.go('menu', { cursor: 0 })
      return
    }
    if (action !== 'a' && action !== 'start') return
    if (s.cursor >= s.save.unlocked) {
      this.engine.chip('buzzer')
      return
    }
    this.engine.chip('decide')
    this.startStage(s.cursor)
  }

  private howtoInput(action: Action): void {
    const s = this.store.get()
    const last = HOWTO.length - 1
    if (
      action === 'b' ||
      ((action === 'a' || action === 'right') && s.page === last)
    ) {
      this.engine.chip('cancel')
      this.go('menu', { cursor: 1 })
    } else if (action === 'a' || action === 'right') {
      this.engine.chip('cursor')
      this.store.set({ page: s.page + 1 })
    } else if (action === 'left' && s.page > 0) {
      this.engine.chip('cursor')
      this.store.set({ page: s.page - 1 })
    }
  }

  private soundInput(action: Action): void {
    const s = this.store.get()
    switch (action) {
      case 'up':
      case 'down':
        this.engine.chip('cursor')
        this.store.set({ soundRow: s.soundRow ? 0 : 1 })
        return
      case 'left':
      case 'right': {
        const d = action === 'left' ? -1 : 1
        if (s.soundRow === 0)
          this.store.set({
            musicNo: (s.musicNo + d + MUSIC_LIST.length) % MUSIC_LIST.length,
          })
        else
          this.store.set({
            seNo: (s.seNo + d + SE_NAMES.length) % SE_NAMES.length,
          })
        this.engine.chip('cursor')
        return
      }
      case 'a':
        if (s.soundRow === 0) {
          this.engine.playSong(MUSIC_LIST[s.musicNo], { auto: true })
          this.store.set({ soundPlaying: s.musicNo })
        } else {
          this.engine.chip(SE_KINDS[s.seNo])
        }
        return
      case 'b':
        if (s.soundPlaying !== null) {
          this.engine.stopSong()
          this.store.set({ soundPlaying: null })
        } else {
          this.engine.chip('cancel')
          this.go('menu', { cursor: 2 })
        }
        return
    }
  }

  private optionsInput(action: Action): void {
    const s = this.store.get()
    if (s.confirmErase) {
      if (action === 'a') {
        this.engine.chip('decide')
        this.updateSave({ ...emptySave(), offsetMs: s.save.offsetMs })
        this.store.set({ confirmErase: false })
      } else if (action === 'b') {
        this.engine.chip('cancel')
        this.store.set({ confirmErase: false })
      }
      return
    }
    if (this.moveCursor(action, 3)) return
    if (s.cursor === 0 && (action === 'left' || action === 'right')) {
      const offsetMs = Math.max(
        -150,
        Math.min(150, s.save.offsetMs + (action === 'left' ? -10 : 10)),
      )
      this.updateSave({ ...s.save, offsetMs })
      this.engine.chip('cursor')
      return
    }
    if (
      action === 'b' ||
      ((action === 'a' || action === 'start') && s.cursor === 2)
    ) {
      this.engine.chip('cancel')
      this.go('menu', { cursor: 3 })
    } else if (action === 'a' && s.cursor === 1) {
      this.engine.chip('decide')
      this.store.set({ confirmErase: true })
    }
  }

  private updateSave(save: SaveData): void {
    writeSave(save)
    this.store.set({ save })
  }

  // ---- a round -----------------------------------------------------------

  private startStage(stage: number): void {
    const chart = CHARTS[stage]
    const song = STAGES[stage]
    const now = performance.now()
    const startRow = chart.length ? chart[0].row : song.rows![1]
    const run: Run = {
      stage,
      chart,
      results: chart.map(() => null),
      judgedAt: chart.map(() => 0),
      row: startRow,
      fromRow: startRow,
      hopAt: now,
      score: 0,
      combo: 0,
      maxCombo: 0,
      popped: 0,
      miss: 0,
      paused: false,
      pauseCursor: 0,
      doneAt: null,
      cleared: null,
    }
    this.go('stage', { run, result: null })
    // the song plays its own melody; Pip only has to be in the right place
    this.engine.playSong(song.id, { auto: true })
  }

  private stageInput(action: Action, now: number): void {
    const run = this.store.get().run
    if (!run) return
    if (run.paused) {
      if (action === 'up' || action === 'down') {
        run.pauseCursor = run.pauseCursor ? 0 : 1
        this.engine.chip('cursor')
      } else if (
        action === 'start' ||
        (action === 'a' && run.pauseCursor === 0)
      ) {
        run.paused = false
        this.engine.chip('pause')
        this.engine.resumeSong()
      } else if (action === 'a' && run.pauseCursor === 1) {
        this.engine.chip('cancel')
        this.engine.stopSong()
        this.go('select', { cursor: run.stage, run: null })
      }
      return
    }
    if (action === 'start') {
      if (run.doneAt !== null) return
      run.paused = true
      run.pauseCursor = 0
      this.engine.pauseSong()
      this.engine.chip('pause')
      return
    }
    // In a round only up and down do anything: Pip pops a bubble by being
    // on its row when it reaches him.
    if (action !== 'up' && action !== 'down') return
    const [top, bottom] = STAGES[run.stage].rows!
    const row = Math.max(
      top,
      Math.min(bottom, run.row + (action === 'up' ? -1 : 1)),
    )
    if (row === run.row) return
    const t = this.roundTime(now)
    // settle what reached him on the row he's leaving, then where he lands
    this.settleAt(run, t, now)
    run.fromRow = run.row
    run.row = row
    run.hopAt = now
    this.settleAt(run, t, now)
  }

  /** Song time for judging, with the player's timing setting applied. */
  private roundTime(now: number): number {
    return this.engine.songTime(now) - this.store.get().save.offsetMs / 1000
  }

  private settleAt(run: Run, t: number, now: number): void {
    const { pops, misses } = settle(run.chart, run.results, t, run.row)
    for (const i of pops) this.judge(run, i, 'pop', now)
    for (const i of misses) this.judge(run, i, 'miss', now)
    if (pops.length) this.engine.chip('pop')
    if (misses.length) this.engine.chip('miss')
  }

  private judge(run: Run, i: number, j: Judgment, now: number): void {
    run.results[i] = j
    run.judgedAt[i] = now
    if (j === 'miss') {
      run.miss++
      run.combo = 0
      return
    }
    run.popped++
    run.combo++
    run.maxCombo = Math.max(run.maxCombo, run.combo)
    run.score += points(run.chart[i].berry, run.combo)
  }

  private stageTick(run: Run, now: number): void {
    const t = this.roundTime(now)
    this.settleAt(run, t, now)
    if (run.doneAt === null && run.results.every((r) => r !== null)) {
      run.doneAt = t
      run.cleared = accuracy(run.popped, run.chart.length) >= CLEAR_AT
    }
    const song = STAGES[run.stage]
    if (
      run.doneAt !== null &&
      this.engine.songTime(now) >= songSeconds(song) + 0.4
    )
      this.finishStage(run)
  }

  private finishStage(run: Run): void {
    const s = this.store.get()
    const acc = accuracy(run.popped, run.chart.length)
    const grade = gradeFor(acc)
    const cleared = acc >= CLEAR_AT
    const best = s.save.records[run.stage]
    const newRecord = !best || run.score > best.score
    const records = [...s.save.records]
    if (newRecord)
      records[run.stage] = { score: run.score, grade, accuracy: acc }
    const unlocked =
      cleared &&
      run.stage + 1 < STAGES.length &&
      s.save.unlocked <= run.stage + 1
    const save: SaveData = {
      ...s.save,
      records,
      unlocked: unlocked ? run.stage + 2 : s.save.unlocked,
    }
    writeSave(save)
    const now = performance.now()
    this.store.set({
      save,
      screen: 'results',
      screenAt: now,
      result: {
        stage: run.stage,
        score: run.score,
        popped: run.popped,
        miss: run.miss,
        maxCombo: run.maxCombo,
        accuracy: acc,
        grade,
        cleared,
        newRecord,
        unlocked,
      },
      clearedAt: cleared ? now : s.clearedAt,
    })
    this.engine.playSong(cleared ? 'clear' : 'fail')
  }
}

/** Sound test numbers to sound effects. */
const SE_KINDS: ChipSfx[] = [
  'cursor',
  'decide',
  'cancel',
  'pop',
  'miss',
  'buzzer',
  'pause',
  'puff',
]
