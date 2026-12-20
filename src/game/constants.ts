// Shared constants for the cartridge game. Everything else derives from these.

/** Logical screen size, Game Boy Color style. */
export const SCREEN_W = 160
export const SCREEN_H = 144

/** The handheld's own power-on logo, before the cartridge takes over (ms). */
export const BOOT_MS = 2300

/** Splash screens of the made-up developer and publisher (ms). */
export const DEV_SPLASH_MS = 2600
export const PUB_SPLASH_MS = 2400

/**
 * Seconds Pip can land on a bubble's row after it reaches him and still
 * pop it, so a hop that's a touch late counts.
 */
export const LATE_WINDOW = 0.15

/** Platform rows, top to bottom. */
export const ROWS = 4

/** The cartridge's title and its credits, in one place so they are easy to change. */
export const GAME = {
  title: "PIP'S JUICE PARTY",
  short: 'JUICE PARTY',
  developer: 'TSUBU SOFT',
  publisher: 'PICNIC INTERACTIVE',
  developerYear: 1999,
  publisherYear: 2000,
} as const
