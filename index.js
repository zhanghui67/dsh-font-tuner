/**
 * Host half of the font-tuner bundle.
 *
 * The browser face owns the sliders and the stylesheet. This face contributes
 * the two durable preferences: each volatile field is projected to the page
 * with the boot graph (the sliders read them), and the shared settings form
 * writes them back through the profile configuration, so the chosen sizes
 * survive app restarts and the desktop's per-launch random port.
 */
import z from '@deepseek-ai/schemastery'

/** Lowest conversation scale, as a percentage of the app's own font-size setting. */
export const CHAT_MIN = 100
/** Highest conversation scale. */
export const CHAT_MAX = 180
/** Conversation scale used until the user picks another one. */
export const CHAT_DEFAULT = 100

/** Lowest sidebar scale, as a percentage of its built-in size. */
export const SIDE_MIN = 100
/** Highest sidebar scale. */
export const SIDE_MAX = 160
/** Sidebar scale used until the user picks another one. */
export const SIDE_DEFAULT = 100

/** Conversation and sidebar text scale, in percent. */
export const Config = z.object({
  chatFontScale: z.number()
    .min(CHAT_MIN)
    .max(CHAT_MAX)
    .step(1)
    .default(CHAT_DEFAULT)
    .volatile(),
  sidebarScale: z.number()
    .min(SIDE_MIN)
    .max(SIDE_MAX)
    .step(1)
    .default(SIDE_DEFAULT)
    .volatile(),
})

/**
 * Register the page policy for this instance.
 *
 * The sliders live on the bundle's Plugins page rather than on a generated
 * settings page, so automatic page generation stays off. The policy removes no
 * configuration read or write.
 * @param ctx - Host plugin context.
 */
export function apply(ctx) {
  ctx.inject(['settings'], (child) => {
    child.effect(() => child.settings.configure({ auto: false }, ctx.fiber), 'font-tuner: settings page policy')
  })
}
