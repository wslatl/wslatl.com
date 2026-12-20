import { register as registerAdmin } from '@/platform/admin/instrumentation'

/**
 * Runs once, as the server starts. The kit checks the admin's settings, so a
 * problem with one is in the log from the first moment, not only after the
 * first visit to /admin. Until it is fixed every admin page and route answers
 * 404, and the rest of the site runs as usual.
 *
 * Then the careers housekeeping (lib/careers/startup.ts), in the Node server
 * alone: this check is written out here so the Edge build leaves it out, and
 * a trial start (an update's check on a spare port) leaves the file alone.
 */
export async function register() {
  await registerAdmin()
  if (process.env.NEXT_RUNTIME === 'nodejs' && process.env.NEXT_PHASE !== 'phase-production-build' && !process.env.PLATFORM_TRIAL) {
    const { startCareers } = await import('@/lib/careers/startup')
    await startCareers()
  }
}
