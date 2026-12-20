import type { Grade } from './judge'

// Best results, unlocked rounds and the timing setting, kept in this
// browser like a cartridge's save battery. Anything missing or unreadable
// starts fresh.

export interface StageRecord {
  score: number
  grade: Grade
  accuracy: number
}

export interface SaveData {
  records: (StageRecord | null)[]
  /** How many rounds can be picked (1 or 2). */
  unlocked: number
  /** Timing adjustment in milliseconds: positive if you tend to press late. */
  offsetMs: number
}

const KEY = 'juiced.party.v1'

export function emptySave(): SaveData {
  return { records: [null, null], unlocked: 1, offsetMs: 0 }
}

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return emptySave()
    const d = JSON.parse(raw) as Partial<SaveData>
    const base = emptySave()
    return {
      records: Array.isArray(d.records)
        ? [d.records[0] ?? null, d.records[1] ?? null]
        : base.records,
      unlocked: d.unlocked === 2 ? 2 : 1,
      offsetMs:
        typeof d.offsetMs === 'number'
          ? Math.max(-150, Math.min(150, Math.round(d.offsetMs)))
          : 0,
    }
  } catch {
    return emptySave()
  }
}

export function writeSave(d: SaveData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(d))
  } catch {
    /* storage unavailable: the session still works */
  }
}
