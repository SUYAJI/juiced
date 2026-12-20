import type { Action } from '../game/controller'

/** Keyboard mapping for the handheld inputs. */
const KEY_MAP: Record<string, Action> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  z: 'a',
  Z: 'a',
  x: 'b',
  X: 'b',
  Enter: 'start',
  Shift: 'select',
}

/**
 * An input event's time on the performance.now() clock. Falls back to now if
 * the browser gives something unusable.
 */
export function pressedAt(timeStamp: number): number {
  const now = performance.now()
  return timeStamp > 0 && timeStamp <= now && now - timeStamp < 500
    ? timeStamp
    : now
}

export function actionForKey(e: KeyboardEvent): Action | null {
  return KEY_MAP[e.key] ?? null
}

/**
 * Attach key handling to the window. Returns a cleanup function.
 * `onAction` receives the mapped action and when the key went down (the
 * event's own time, so a busy frame doesn't make a press late); `onAnyKey`
 * fires first so the caller can unlock audio on the gesture.
 */
export function attachKeyboard(
  onAction: (action: Action, at: number) => void,
  onAnyKey: () => void,
): () => void {
  const held = new Set<string>()
  const down = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    // a focused slider or text field keeps its own keys
    const t = e.target as HTMLElement | null
    if (t && (t.closest('input, select, textarea') || t.isContentEditable))
      return
    onAnyKey()
    const action = actionForKey(e)
    if (!action) return
    e.preventDefault()
    if (held.has(e.key)) return // ignore auto-repeat
    held.add(e.key)
    onAction(action, pressedAt(e.timeStamp))
  }
  const up = (e: KeyboardEvent) => held.delete(e.key)
  const blur = () => held.clear()
  window.addEventListener('keydown', down)
  window.addEventListener('keyup', up)
  window.addEventListener('blur', blur)
  return () => {
    window.removeEventListener('keydown', down)
    window.removeEventListener('keyup', up)
    window.removeEventListener('blur', blur)
  }
}
