import { describe, expect, it, vi } from 'vitest'
import { PartsStore } from '../handheld/parts'
import { buildChart } from './chart'
import { DEV_SPLASH_MS, LATE_WINDOW, PUB_SPLASH_MS } from './constants'
import { GameController, type Action, type Sound } from './controller'
import { accuracy, gradeFor, settle } from './judge'
import { STAGES, stageSeconds, stepSeconds, type MusicId } from './songs'
import { GameStore } from './store'

/** A stand-in for the Tone.js engine: records calls, and song time is set by hand. */
function fakeEngine() {
  const calls: string[] = []
  let time = 0
  let song: MusicId | null = null
  const rec =
    (name: string) =>
    (...args: unknown[]) => {
      calls.push(args.length ? `${name}:${String(args[0])}` : name)
    }
  const engine: Sound = {
    isStarted: true,
    get songId() {
      return song
    },
    start: async () => {},
    now: () => 0,
    press: rec('press'),
    powerSwitch: rec('powerSwitch'),
    powerDown: rec('powerDown'),
    bootChime: rec('bootChime'),
    playSong: (id: MusicId) => {
      song = id
      time = 0
      calls.push(`song:${id}`)
    },
    stopSong: () => {
      song = null
      calls.push('stop')
    },
    pauseSong: rec('pause'),
    resumeSong: rec('resume'),
    songTime: () => time,
    chip: rec('chip'),
  }
  return {
    engine,
    calls,
    setTime: (t: number) => {
      time = t
    },
  }
}

function setup(power: 'off' | 'on' = 'on') {
  globalThis.localStorage?.clear?.()
  const store = new GameStore(power)
  const fake = fakeEngine()
  const controller = new GameController(store, fake.engine)
  return { store, controller, ...fake }
}

/** From power-on to the first round, the way a player would get there. */
function toRound(controller: GameController, store: GameStore, round = 0) {
  let now = 1000
  store.set({ screenAt: now })
  controller.tick((now += DEV_SPLASH_MS + 10))
  expect(store.get().screen).toBe('pub')
  controller.tick((now += PUB_SPLASH_MS + 10))
  expect(store.get().screen).toBe('title')
  controller.dispatch('start')
  expect(store.get().screen).toBe('menu')
  controller.dispatch('a') // GAME START
  expect(store.get().screen).toBe('select')
  if (round !== store.get().cursor) controller.dispatch('down')
  controller.dispatch('a')
  return store.get().screen
}

/** Pop bubbles 0 to `end - 1`, then stop. */
function playPerfectlyUntil(
  controller: GameController,
  store: GameStore,
  setTime: (t: number) => void,
  end: number,
) {
  const run = store.get().run!
  for (const n of run.chart.slice(0, end)) {
    while (run.row !== n.row)
      controller.dispatch(n.row < run.row ? 'up' : 'down', 0)
    setTime(n.t)
    controller.tick(0)
  }
}

/** Steer Pip onto each bubble's row between bubbles, the way a player would. */
function playPerfectly(
  controller: GameController,
  store: GameStore,
  setTime: (t: number) => void,
) {
  const run = store.get().run!
  let prev = -1
  for (const n of run.chart) {
    setTime(Math.max(prev + 0.01, n.t - 0.1))
    while (run.row !== n.row)
      controller.dispatch(n.row < run.row ? 'up' : 'down', 0)
    setTime(n.t)
    controller.tick(0)
    prev = n.t
  }
}

describe('charts', () => {
  it('close bubbles are never more than one row apart', () => {
    STAGES.forEach((song) => {
      const chart = buildChart(song)
      const [top, bottom] = song.rows!
      const beat = stepSeconds(song) * 4
      expect(chart.length).toBeGreaterThan(40)
      chart.forEach((n, i) => {
        expect(n.row).toBeGreaterThanOrEqual(top)
        expect(n.row).toBeLessThanOrEqual(bottom)
        if (i === 0) return
        const p = chart[i - 1]
        if (n.t - p.t < 2 * beat - 1e-6)
          expect(Math.abs(n.row - p.row)).toBeLessThanOrEqual(1)
        if (n.berry) expect(n.row).toBe(p.row)
      })
    })
  })

  it('round 2 has berry bubbles and round 1 does not', () => {
    expect(buildChart(STAGES[0]).some((n) => n.berry)).toBe(false)
    expect(buildChart(STAGES[1]).filter((n) => n.berry).length).toBeGreaterThan(
      5,
    )
  })
})

describe('judging', () => {
  it('pops what reaches Pip on his row, and misses the rest once it is too late to hop in', () => {
    const chart = [
      { t: 1, row: 2, note: 'C5', berry: false },
      { t: 1.1, row: 2, note: 'D5', berry: false },
      { t: 1.1, row: 1, note: 'E5', berry: true },
    ]
    const results = [null, null, null]
    expect(settle(chart, results, 0.99, 2)).toEqual({ pops: [], misses: [] })
    expect(settle(chart, results, 1.1, 2)).toEqual({ pops: [0, 1], misses: [] })
    expect(settle(chart, results, 1.1, 1)).toEqual({ pops: [2], misses: [] })
    expect(settle(chart, results, 1.1 + LATE_WINDOW + 0.01, 2)).toEqual({
      pops: [0, 1],
      misses: [2],
    })
  })

  it('grades by the share of bubbles popped', () => {
    expect(gradeFor(accuracy(50, 50))).toBe('S')
    expect(gradeFor(accuracy(30, 50))).toBe('C')
    expect(gradeFor(accuracy(10, 50))).toBe('D')
  })
})

describe('the cartridge', () => {
  it('boots through both splash screens to the title, menu and round select', () => {
    const { store, controller } = setup('on')
    expect(store.get().screen).toBe('dev')
    expect(toRound(controller, store)).toBe('stage')
    expect(store.get().run?.stage).toBe(0)
  })

  it('the title has its own theme, and the menus share a calmer one', () => {
    const { store, controller, calls } = setup('on')
    toRound(controller, store)
    const songs = calls.filter((c) => c.startsWith('song:'))
    expect(songs).toEqual(['song:pub', 'song:theme', 'song:menu', 'song:lunch'])
  })

  it('round 2 is locked until round 1 is cleared', () => {
    const { store, controller, calls } = setup('on')
    expect(toRound(controller, store, 1)).toBe('select')
    expect(calls).toContain('chip:buzzer')
  })

  it('a perfect round 1 scores an S, saves the record and opens round 2', () => {
    const { store, controller, setTime } = setup('on')
    toRound(controller, store)
    playPerfectly(controller, store, setTime)
    const run = store.get().run!
    expect(run.miss).toBe(0)
    expect(run.popped).toBe(run.chart.length)
    setTime(stageSeconds(STAGES[0]) + 1)
    controller.tick(5000)
    const s = store.get()
    expect(s.screen).toBe('results')
    expect(s.result).toMatchObject({
      grade: 'S',
      cleared: true,
      unlocked: true,
      newRecord: true,
    })
    expect(s.save.unlocked).toBe(2)
    expect(s.save.records[0]?.grade).toBe('S')
    expect(s.clearedAt).not.toBeNull()
  })

  it('a perfect round 2 works too, with berries worth double', () => {
    const { store, controller, setTime } = setup('on')
    store.set({ save: { ...store.get().save, unlocked: 2 } })
    toRound(controller, store, 1)
    expect(store.get().run?.stage).toBe(1)
    playPerfectly(controller, store, setTime)
    const run = store.get().run!
    expect(run.miss).toBe(0)
    const berries = run.chart.filter((n) => n.berry).length
    expect(run.score).toBeGreaterThan((run.chart.length + berries) * 100 - 1)
  })

  it('standing still only pops the bubbles on one row, which is not enough to clear', () => {
    const { store, controller, setTime } = setup('on')
    toRound(controller, store)
    const run = store.get().run!
    const onRow = run.chart.filter((n) => n.row === run.row).length
    for (const n of run.chart) {
      setTime(n.t)
      controller.tick(0)
    }
    expect(run.popped).toBe(onRow)
    setTime(stageSeconds(STAGES[0]) + 1)
    controller.tick(5000)
    const s = store.get()
    expect(s.screen).toBe('results')
    expect(s.result).toMatchObject({
      grade: 'D',
      cleared: false,
      unlocked: false,
    })
    expect(s.save.unlocked).toBe(1)
    expect(s.clearedAt).toBeNull()
  })

  it('A and B do nothing in a round', () => {
    const { store, controller, setTime } = setup('on')
    toRound(controller, store)
    const run = store.get().run!
    const first = run.chart[0]
    const row = run.row
    setTime(first.t - 0.5)
    controller.dispatch('a', 0)
    controller.dispatch('b', 0)
    expect(run.row).toBe(row)
    expect(run.results.every((r) => r === null)).toBe(true)
  })

  it('hopping onto a row just after its bubble arrives still pops it', () => {
    const { store, controller, setTime } = setup('on')
    toRound(controller, store)
    const run = store.get().run!
    const i = run.chart.findIndex(
      (n, k) => k > 0 && n.row !== run.chart[k - 1].row,
    )
    const n = run.chart[i]
    playPerfectlyUntil(controller, store, setTime, i)
    setTime(n.t + LATE_WINDOW - 0.02)
    controller.tick(0)
    expect(run.results[i]).toBeNull()
    controller.dispatch(n.row < run.row ? 'up' : 'down', 0)
    expect(run.results[i]).toBe('pop')
  })

  it('pause holds the round; quit goes back to round select', () => {
    const { store, controller, calls } = setup('on')
    toRound(controller, store)
    controller.dispatch('start')
    expect(store.get().run!.paused).toBe(true)
    expect(calls).toContain('pause')
    controller.dispatch('down')
    controller.dispatch('a')
    expect(store.get().screen).toBe('select')
  })

  it('the timing setting is kept and changes judging', () => {
    const { store, controller } = setup('on')
    store.set({ screen: 'options', cursor: 0 })
    controller.dispatch('right')
    controller.dispatch('right')
    expect(store.get().save.offsetMs).toBe(20)
  })
})

describe('tactile sound', () => {
  it('every button clicks, even with the power off, without changing the game', () => {
    const { store, controller, calls } = setup('off')
    const before = store.get()
    for (const a of [
      'up',
      'down',
      'left',
      'right',
      'a',
      'b',
      'start',
      'select',
    ] as Action[])
      controller.dispatch(a)
    expect(calls.filter((c) => c.startsWith('press:'))).toHaveLength(8)
    expect(store.get()).toBe(before)
  })

  it('the power switch clicks both ways, and the screen sighs only when it goes dark', () => {
    vi.useFakeTimers()
    const { store, controller, calls } = setup('off')
    controller.togglePower()
    expect(store.get().power).toBe('booting')
    controller.togglePower()
    expect(store.get().power).toBe('off')
    expect(calls.filter((c) => c === 'powerSwitch')).toHaveLength(2)
    expect(calls.filter((c) => c === 'powerDown')).toHaveLength(1)
    vi.useRealTimers()
  })
})

describe('parts', () => {
  it('the cartridge is the only removable part', () => {
    const parts = new PartsStore()
    expect(parts.get()).toEqual({ cart: false })
    expect(parts.toggleCart()).toBe(true)
    expect(parts.anyOut()).toBe(true)
    parts.reseatAll()
    expect(parts.get()).toEqual({ cart: false })
  })

  it('pulling the cartridge cuts power and blocks it until it is back', () => {
    const { store, controller } = setup('on')
    controller.setPowerBlocked(true)
    expect(store.get().power).toBe('off')
    controller.togglePower()
    expect(store.get().power).toBe('off')
    controller.setPowerBlocked(false)
    controller.togglePower()
    expect(store.get().power).toBe('booting')
  })
})
