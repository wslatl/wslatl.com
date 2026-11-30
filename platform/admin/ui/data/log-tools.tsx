'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { cn } from '../../../lib/cn'
import { useAdminText } from '../../components/admin-text'
import { Button } from '../button'
import { controlBox, innerSelect } from '../control'
import { Icon } from '../icon'
import { IconButton } from '../icon-button'

const levels = ['debug', 'info', 'warn', 'error'] as const

/**
 * Wrap lines: a pressed button that wraps the long lines of a log or a
 * diff, or lets them scroll sideways. It sets data-wrap on its target,
 * which the target's own classes read.
 */
export function WrapToggle({ target, defaultWrap = false }: { target: string; defaultWrap?: boolean }) {
  const { t } = useAdminText()
  const [wrap, setWrap] = useState(defaultWrap)
  useEffect(() => {
    const element = document.getElementById(target)
    if (!element) return
    if (wrap) element.setAttribute('data-wrap', '')
    else element.removeAttribute('data-wrap')
  }, [wrap, target])
  return <IconButton icon="list" label={t('ui.log.wrap')} pressed={wrap} size="sm" variant="secondary" aria-controls={target} onClick={() => setWrap((was) => !was)} />
}

/**
 * A log's controls (the admin UI spec, 4.34): Wrap lines, Copy log, a
 * level Select when lines have levels, and while the log is live, Jump to
 * newest once the owner has scrolled away from the newest line. A live
 * log says politely how many lines came ("12 new lines"), never each line.
 */
export function LogTools({ wellId, levels: hasLevels, live, wrap, newestFirst, lineCount }: { wellId: string; levels: boolean; live: boolean; wrap: boolean; newestFirst: boolean; lineCount: number }) {
  const { t } = useAdminText()
  const made = useId()
  const [copied, setCopied] = useState(false)
  const [away, setAway] = useState(false)
  const [said, setSaid] = useState('')
  const lastCount = useRef(lineCount)
  const awayNow = useRef(false)

  // Live: stay on the newest line unless the owner scrolled away from it.
  useEffect(() => {
    if (!live) return
    const well = document.getElementById(wellId)
    if (!well) return
    const atNewest = () => (newestFirst ? well.scrollTop <= 4 : well.scrollHeight - well.scrollTop - well.clientHeight <= 4)
    const onScroll = () => {
      awayNow.current = !atNewest()
      setAway(awayNow.current)
    }
    well.addEventListener('scroll', onScroll, { passive: true })
    return () => well.removeEventListener('scroll', onScroll)
  }, [live, wellId, newestFirst])

  useEffect(() => {
    if (!live) return
    const well = document.getElementById(wellId)
    const added = lineCount - lastCount.current
    lastCount.current = lineCount
    if (!well || added <= 0) return
    if (!awayNow.current) well.scrollTop = newestFirst ? 0 : well.scrollHeight
    setSaid(t('ui.log.newLines', { count: added }))
  }, [lineCount, live, wellId, newestFirst, t])

  const copy = async () => {
    const well = document.getElementById(wellId)
    if (!well) return
    const text = [...well.querySelectorAll<HTMLElement>('li')]
      .filter((line) => getComputedStyle(line).display !== 'none')
      .map((line) => [...line.children].map((part) => part.textContent ?? '').join(' '))
      .join('\n')
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      // The browser refused the clipboard: the text is still there to select.
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {hasLevels && (
        <div className={cn(controlBox({}), 'min-h-8 w-auto pointer-coarse:min-h-11')}>
          <label htmlFor={`${made}-level`} className="sr-only">
            {t('ui.log.level')}
          </label>
          <select
            id={`${made}-level`}
            defaultValue=""
            onChange={(event) => {
              const well = document.getElementById(wellId)
              if (!well) return
              if (event.currentTarget.value) well.setAttribute('data-min-level', event.currentTarget.value)
              else well.removeAttribute('data-min-level')
            }}
            className={cn(innerSelect, 'min-h-8 py-1 pr-8 text-[13px]/[18px] pointer-coarse:min-h-11')}
          >
            <option value="">{t('ui.log.allLevels')}</option>
            {levels.map((level) => (
              <option key={level} value={level}>
                {t('ui.log.atLeast', { level: t(`ui.log.levels.${level}`) })}
              </option>
            ))}
          </select>
          <Icon name="chevron-down" className="pointer-events-none absolute right-2.5 text-muted-foreground" />
        </div>
      )}
      <WrapToggle target={wellId} defaultWrap={wrap} />
      <Button size="sm" icon={copied ? 'check' : 'copy'} onClick={copy}>
        {copied ? t('ui.copied') : t('ui.log.copy')}
      </Button>
      {live && away && (
        <Button
          size="sm"
          variant="ghost"
          icon={newestFirst ? 'arrow-up' : 'arrow-down'}
          onClick={() => {
            const well = document.getElementById(wellId)
            if (!well) return
            well.scrollTop = newestFirst ? 0 : well.scrollHeight
            awayNow.current = false
            setAway(false)
          }}
        >
          {t('ui.log.newest')}
        </Button>
      )}
      {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an explicit status role is announced more reliably across screen readers than <output>'s implicit one */}
      <p role="status" className="sr-only">
        {said}
      </p>
    </div>
  )
}
