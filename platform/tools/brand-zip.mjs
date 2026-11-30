#!/usr/bin/env node
/**
 * Writes the brand folder of a kit tag as a zip, for repos that do not take
 * the kit (billing), and the zip's SHA-256:
 *
 *   node kit/tools/brand-zip.mjs v0.4.6 [outDir]
 *
 * It makes `wslatl-brand-v0.4.6.zip` (the tag's `kit/brand/`, as `brand/`)
 * and `wslatl-brand-v0.4.6.zip.sha256`, in `sha256sum -c` format. Run it in
 * the kit's clone after tagging, and attach both files to the release. It
 * is `git archive`, so it needs no package, and the files carry the tag's commit time, so it gives the same bytes every time.
 */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

/**
 * @param {string} version a tag, such as "v0.4.6"
 * @param {string} outDir
 * @param {string} [repo] the kit's clone; the current folder when left out
 * @returns {{ zip: string, sha256: string, hash: string }}
 */
export function brandZip(version, outDir, repo = process.cwd()) {
  if (!/^v\d+\.\d+\.\d+$/.test(version)) throw new Error(`"${version}" is not a tag such as v0.4.6.`)
  mkdirSync(outDir, { recursive: true })
  const name = `wslatl-brand-${version}.zip`
  // The tag is looked up by its full ref, so no branch of the same name can stand in for it.
  // A tree has no commit time of its own, so the files would be stamped with the time of the run: pin it to the tag's commit.
  const time = execFileSync('git', ['log', '-1', '--format=%cI', `refs/tags/${version}`], { cwd: repo, encoding: 'utf8' }).trim()
  const bytes = execFileSync('git', ['archive', '--format=zip', `--mtime=${time}`, '--prefix=brand/', `refs/tags/${version}:kit/brand`], {
    cwd: repo,
    maxBuffer: 64 * 1024 * 1024,
  })
  const hash = createHash('sha256').update(bytes).digest('hex')
  const zip = join(outDir, name)
  writeFileSync(zip, bytes)
  writeFileSync(`${zip}.sha256`, `${hash}  ${name}\n`)
  return { zip, sha256: `${zip}.sha256`, hash }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [version, outDir = '.'] = process.argv.slice(2)
  if (!version) {
    console.error('Usage: node kit/tools/brand-zip.mjs <version> [outDir]')
    process.exit(1)
  }
  try {
    const { zip, hash } = brandZip(version, resolve(outDir))
    console.log(`${zip}\n${hash}`)
  } catch (error) {
    console.error(error instanceof Error ? error.message : error)
    process.exit(1)
  }
}
