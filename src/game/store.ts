import { useSyncExternalStore } from 'react'
import { loadSave } from './save'
import type { GameState, Power } from './types'

type Listener = () => void

/**
 * Minimal external store. The renderer reads `get()` every frame; React
 * components subscribe through `useGameState()`. A round in progress lives
 * in `run` and is changed in place, so play doesn't re-render React.
 */
export class GameStore {
  private state: GameState
  private listeners = new Set<Listener>()

  constructor(power: Power = 'on') {
    this.state = { ...initialState(), power }
  }

  get(): GameState {
    return this.state
  }

  set(patch: Partial<GameState>): void {
    this.state = { ...this.state, ...patch }
    this.listeners.forEach((l) => l())
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }
}

export function initialState(): GameState {
  return {
    power: 'on',
    bootStartedAt: 0,
    audioReady: false,
    screen: 'dev',
    screenAt: 0,
    cursor: 0,
    page: 0,
    soundRow: 0,
    musicNo: 0,
    seNo: 0,
    soundPlaying: null,
    confirmErase: false,
    save: loadSave(),
    run: null,
    result: null,
    clearedAt: null,
  }
}

export function useGameState(store: GameStore): GameState {
  return useSyncExternalStore(
    (cb) => store.subscribe(cb),
    () => store.get(),
    () => store.get(),
  )
}
