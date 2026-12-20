// The volume setting, kept in this browser. It starts at half, so nobody
// who wasn't expecting sound gets a loud surprise on their first click.

export interface VolumeSetting {
  /** Slider position, 0 to 1. */
  level: number
  muted: boolean
}

export const DEFAULT_LEVEL = 0.5

const KEY = 'juiced.volume.v1'

export function loadVolume(): VolumeSetting {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { level: DEFAULT_LEVEL, muted: false }
    const d = JSON.parse(raw) as Partial<VolumeSetting>
    const level =
      typeof d.level === 'number' && Number.isFinite(d.level)
        ? Math.max(0, Math.min(1, d.level))
        : DEFAULT_LEVEL
    return { level, muted: d.muted === true }
  } catch {
    return { level: DEFAULT_LEVEL, muted: false }
  }
}

export function saveVolume(v: VolumeSetting): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(v))
  } catch {
    // private mode or storage full: the setting just won't stick
  }
}

/**
 * Decibels for a slider position. Loudness follows the square of the
 * position, so each step of the slider sounds about as big as the last;
 * the top of the slider is 4 dB above the mix's own level.
 */
export function levelToDb(level: number): number {
  if (level <= 0) return -Infinity
  return 4 + 40 * Math.log10(level)
}
