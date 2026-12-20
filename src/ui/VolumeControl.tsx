import { useRef, useState } from 'react'
import type { AudioEngine } from '../audio/engine'
import { DEFAULT_LEVEL, saveVolume, type VolumeSetting } from '../audio/volume'

interface Props {
  engine: AudioEngine
  /** Unlocks audio from the gesture, so the preview blip can play. */
  wake: () => Promise<void>
  className?: string
}

/** A speaker button that mutes, and a slider for the level. */
export function VolumeControl({ engine, wake, className = '' }: Props) {
  const [v, setV] = useState<VolumeSetting>(() => engine.volumeSetting)
  const lastBlip = useRef(0)

  const apply = (next: VolumeSetting, blip: boolean) => {
    setV(next)
    engine.setVolume(next)
    saveVolume(next)
    // With nothing playing, a short blip lets you hear the new level.
    if (!blip || next.muted || next.level <= 0) return
    void wake().then(() => {
      const now = performance.now()
      if (engine.songId !== null || now - lastBlip.current < 140) return
      lastBlip.current = now
      engine.chip('cursor')
    })
  }

  const silent = v.muted || v.level <= 0
  const pct = Math.round(v.level * 100)
  const waves = silent ? 0 : v.level < 0.34 ? 1 : v.level < 0.67 ? 2 : 3

  return (
    <div
      className={`volume ${silent ? 'is-muted' : ''} ${className}`}
      role="group"
      aria-label="Volume"
    >
      <button
        type="button"
        className="volume-icon"
        aria-label={silent ? 'Turn sound on' : 'Mute'}
        aria-pressed={silent}
        onClick={(e) => {
          apply(
            silent
              ? { level: v.level > 0 ? v.level : DEFAULT_LEVEL, muted: false }
              : { ...v, muted: true },
            true,
          )
          // after a mouse or tap, hand the keys back to the game
          if (e.detail > 0) e.currentTarget.blur()
        }}
      >
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden>
          <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
          {waves >= 1 && <path d="M16 9.5a3.5 3.5 0 0 1 0 5" />}
          {waves >= 2 && <path d="M18.5 7a7 7 0 0 1 0 10" />}
          {waves >= 3 && <path d="M21 4.5a10.5 10.5 0 0 1 0 15" />}
          {silent && <path d="M16 9l5 6M21 9l-5 6" />}
        </svg>
      </button>
      <input
        type="range"
        min={0}
        max={100}
        step={1}
        value={silent ? 0 : pct}
        aria-label="Volume"
        aria-valuetext={silent ? 'Muted' : `${pct}%`}
        style={{ '--fill': `${silent ? 0 : pct}%` } as React.CSSProperties}
        onPointerUp={(e) => e.currentTarget.blur()}
        onChange={(e) =>
          apply({ level: Number(e.target.value) / 100, muted: false }, true)
        }
      />
    </div>
  )
}
