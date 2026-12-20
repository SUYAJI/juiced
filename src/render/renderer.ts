import { BOOT_MS, SCREEN_H, SCREEN_W } from '../game/constants'
import type { GameStore } from '../game/store'
import {
  drawBoot,
  drawDev,
  drawHowto,
  drawMenu,
  drawOff,
  drawOptions,
  drawPub,
  drawRecords,
  drawSelect,
  drawSound,
  drawTitle,
} from './screens'
import { drawResults, drawStage } from './stage'

/** What the screen needs from the game each frame. */
export interface GameHooks {
  tick(now: number): void
  songTime(now: number): number
}

/**
 * Draws the cartridge onto a 160 x 144 canvas. The flat page runs its own
 * loop; on the 3D handheld, the scene calls renderFrame() each frame and
 * uses the canvas as the screen's texture.
 */
export class Renderer {
  private ctx: CanvasRenderingContext2D
  private raf = 0

  constructor(
    canvas: HTMLCanvasElement,
    private store: GameStore,
    private game: GameHooks,
  ) {
    canvas.width = SCREEN_W
    canvas.height = SCREEN_H
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('2D canvas not available')
    ctx.imageSmoothingEnabled = false
    this.ctx = ctx
  }

  /** Self-driven loop, for the flat page. */
  start(): void {
    const loop = (now: number) => {
      this.frame(now)
      this.raf = requestAnimationFrame(loop)
    }
    this.raf = requestAnimationFrame(loop)
  }

  /** Externally driven: the 3D host calls this once per frame. */
  renderFrame(now: number): void {
    this.frame(now)
  }

  stop(): void {
    cancelAnimationFrame(this.raf)
  }

  private frame(now: number): void {
    this.game.tick(now)
    const s = this.store.get()
    const ctx = this.ctx
    if (s.power === 'off') return drawOff(ctx)
    if (s.power === 'booting')
      return drawBoot(ctx, now - s.bootStartedAt, BOOT_MS)
    switch (s.screen) {
      case 'dev':
        return drawDev(ctx, now - s.screenAt)
      case 'pub':
        return drawPub(ctx, now - s.screenAt)
      case 'title':
        return drawTitle(ctx, s, now)
      case 'menu':
        return drawMenu(ctx, s, now)
      case 'select':
        return drawSelect(ctx, s, now)
      case 'howto':
        return drawHowto(ctx, s, now)
      case 'sound':
        return drawSound(ctx, s, now)
      case 'options':
        return drawOptions(ctx, s, now)
      case 'records':
        return drawRecords(ctx, s, now)
      case 'stage':
        if (s.run)
          return drawStage(
            ctx,
            s,
            s.run,
            this.game.songTime(now) - s.save.offsetMs / 1000,
            now,
          )
        return
      case 'results':
        return drawResults(ctx, s, now)
    }
  }
}
