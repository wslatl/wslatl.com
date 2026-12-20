import 'server-only'
import { keyInDotEnv } from './key'
import { serverFolder, sweepNow } from './store'

/**
 * As the server starts: a warning when CAREERS_KEY is in .env, then the
 * sweep of decided applications past their 90 days a minute after the start
 * and once a day after that, so they go even when nobody opens the admin.
 */
export async function startCareers(): Promise<void> {
  if (await keyInDotEnv(serverFolder())) {
    console.warn("[careers] CAREERS_KEY is written in .env, which the host's backups hold. Move it to the panel's startup variables.")
  }
  const sweep = () =>
    sweepNow().catch((error: unknown) => console.error(`[careers] The daily sweep failed: ${error instanceof Error ? error.message : String(error)}`))
  setTimeout(sweep, 60_000).unref()
  setInterval(sweep, 24 * 60 * 60 * 1000).unref()
}
