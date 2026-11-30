import type { PostAction } from '../action/types'
import type { AdminRoute } from '../form/types'
import { JobLive, type JobView } from './job-live'

export type { JobView } from './job-live'

export type JobPanelProps = {
  /** The job as the server keeps it now, or null when there is none to show. */
  job: JobView | null
  /** A GET of ?id= that answers { job } (null once it is forgotten), through signedInRoute. */
  pollRoute: AdminRoute
  /** Stop: a post through its confirm when stopping loses paid work. */
  cancel?: PostAction
  /** The way to start one: a Button, shown while none is running or its result is no longer kept. */
  start?: React.ReactNode
  /** The panel's name while there is no job: "Import". */
  label: string
}

/**
 * Long work the server does while the owner watches (the admin UI spec,
 * 4.40): an update, a publish, an import. The page hands it the job from
 * the server, so a reload, another tab or another device draws the same
 * job, running or finished, with no browser storage involved. While it
 * runs: the elapsed time beside what to expect, the steps, the live log,
 * and the line that says leaving is safe, so a running job never arms the
 * leave guard. When it ends: its result with its actions, kept until the
 * server forgets it, then "This result is no longer kept." with the way to
 * start again, never an empty box.
 */
export function JobPanel({ job, pollRoute, cancel, start, label }: JobPanelProps) {
  return <JobLive initial={job} pollRoute={pollRoute} cancel={cancel} start={start} label={label} />
}
