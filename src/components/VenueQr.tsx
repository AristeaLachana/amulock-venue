import { Check, Copy, Download, Pencil } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { QRCodeCanvas } from 'qrcode.react'
import { isApiError } from '../api/client'
import { useUpdateVenueName } from '../api/queries'
import { VENUE_NAME_MAX_LENGTH, type Venue } from '../api/types'
import { guestVenueUrl } from '../guest-app'
import { useI18n } from '../i18n'
import { Button, ErrorBanner, Input } from './ui'

interface VenueQrProps {
  venue: Venue
}

// ---------------------------------------------------------------- Card PNG export

// Design tokens from src/index.css, hardcoded for the 2D canvas renderer.
const INK = '#171a22'
const GOLD = '#d6b77a'
const FONT_STACK = '"Manrope", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'

/** Poster geometry — sized to print crisp (≈ A5 at 300 dpi). */
const POSTER = {
  width: 1200,
  padding: 100,
  /** Matches the hidden export QR canvas below, quiet zone included. */
  qrSize: 840,
  nameLineHeight: 96,
  ctaLineHeight: 52,
  bodyLineHeight: 46,
}

/** Venue-name lines capped at this many on the poster; the rest becomes an ellipsis. */
const MAX_NAME_LINES = 3

/** Wrap text into lines that fit maxWidth, hard-breaking words with no spaces. */
function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = []
  let line = ''
  const append = (word: string) => {
    if (!line) {
      line = word
    } else if (ctx.measureText(`${line} ${word}`).width <= maxWidth) {
      line += ` ${word}`
    } else {
      lines.push(line)
      line = word
    }
  }
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (ctx.measureText(word).width <= maxWidth) {
      append(word)
      continue
    }
    // A single word wider than the line: break it by characters.
    let chunk = ''
    for (const char of word) {
      if (chunk && ctx.measureText(chunk + char).width > maxWidth) {
        append(chunk)
        chunk = char
      } else {
        chunk += char
      }
    }
    if (chunk) append(chunk)
  }
  if (line) lines.push(line)
  return lines
}

/** Rounded-rectangle path via arcTo — roundRect() is not in every browser yet. */
function roundedRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

/** Centered text with letter tracking — canvas letter-spacing is unevenly supported. */
function drawTrackedText(ctx: CanvasRenderingContext2D, text: string, cx: number, y: number, tracking: number) {
  const chars = [...text]
  const widths = chars.map((char) => ctx.measureText(char).width)
  const total = widths.reduce((sum, width) => sum + width, 0) + tracking * Math.max(0, chars.length - 1)
  const previousAlign = ctx.textAlign
  ctx.textAlign = 'left'
  let x = cx - total / 2
  for (const [index, char] of chars.entries()) {
    ctx.fillText(char, x, y)
    x += widths[index] + tracking
  }
  ctx.textAlign = previousAlign
}

interface QrCardArt {
  name: string
  scanTitle: string
  scanBody: string
}

/**
 * Rasterize the entrance poster the DOM card previews: white plate with a hairline
 * border, venue name, gold rule, scan CTA, the QR canvas and the wordmark.
 * Returns null when no 2D context is available.
 */
function renderQrCardPng({ name, scanTitle, scanBody }: QrCardArt, qrCanvas: HTMLCanvasElement): HTMLCanvasElement | null {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  // Measure first — the poster's height follows the text. Assigning canvas.width
  // later resets the context, so all state is re-set in the draw pass below.
  ctx.textBaseline = 'top'
  ctx.textAlign = 'center'
  const textWidth = POSTER.width - POSTER.padding * 2

  ctx.font = `bold 80px ${FONT_STACK}`
  let nameLines = wrapLines(ctx, name, textWidth)
  if (nameLines.length > MAX_NAME_LINES) {
    nameLines = nameLines.slice(0, MAX_NAME_LINES)
    let last = nameLines[MAX_NAME_LINES - 1] ?? ''
    while (last && ctx.measureText(`${last}…`).width > textWidth) last = last.slice(0, -1).trimEnd()
    nameLines[MAX_NAME_LINES - 1] = `${last}…`
  }
  ctx.font = `600 40px ${FONT_STACK}`
  const ctaLines = wrapLines(ctx, scanTitle, textWidth)
  ctx.font = `500 34px ${FONT_STACK}`
  const bodyLines = wrapLines(ctx, scanBody, textWidth)

  const height =
    POSTER.padding +
    nameLines.length * POSTER.nameLineHeight +
    36 + // name → gold rule
    6 + // gold rule
    40 + // gold rule → CTA
    ctaLines.length * POSTER.ctaLineHeight +
    60 + // CTA → QR
    POSTER.qrSize +
    60 + // QR → body
    bodyLines.length * POSTER.bodyLineHeight +
    70 + // body → wordmark
    28 + // wordmark
    POSTER.padding

  canvas.width = POSTER.width
  canvas.height = height
  ctx.textBaseline = 'top'
  ctx.textAlign = 'center'
  const center = POSTER.width / 2
  let y = POSTER.padding

  // White plate with a hairline ink border; outside the corners stays transparent.
  roundedRectPath(ctx, 1.5, 1.5, POSTER.width - 3, height - 3, 56)
  ctx.fillStyle = '#ffffff'
  ctx.fill()
  ctx.lineWidth = 3
  ctx.strokeStyle = 'rgba(23, 26, 34, 0.14)'
  ctx.stroke()

  ctx.font = `bold 80px ${FONT_STACK}`
  ctx.fillStyle = INK
  for (const line of nameLines) {
    ctx.fillText(line, center, y)
    y += POSTER.nameLineHeight
  }

  y += 36
  ctx.fillStyle = GOLD
  roundedRectPath(ctx, center - 40, y, 80, 6, 3)
  ctx.fill()
  y += 6 + 40

  ctx.font = `600 40px ${FONT_STACK}`
  ctx.fillStyle = 'rgba(23, 26, 34, 0.66)'
  for (const line of ctaLines) {
    ctx.fillText(line, center, y)
    y += POSTER.ctaLineHeight
  }

  y += 60
  ctx.drawImage(qrCanvas, center - POSTER.qrSize / 2, y, POSTER.qrSize, POSTER.qrSize)
  y += POSTER.qrSize + 60

  ctx.font = `500 34px ${FONT_STACK}`
  ctx.fillStyle = 'rgba(23, 26, 34, 0.55)'
  for (const line of bodyLines) {
    ctx.fillText(line, center, y)
    y += POSTER.bodyLineHeight
  }

  y += 70
  ctx.font = `800 28px ${FONT_STACK}`
  ctx.fillStyle = 'rgba(23, 26, 34, 0.38)'
  drawTrackedText(ctx, 'AMULOCK', center, y, 7)

  return canvas
}

// ---------------------------------------------------------------- Component

/**
 * The venue QR guests scan to open Amulock and create their claim, shown inline
 * on /account. The white card is the printable entrance poster: the venue name
 * on it is edited in place (it's the account's display name, same rename API),
 * and "Download PNG" exports the whole card, not just the QR.
 */
export function VenueQr({ venue }: VenueQrProps) {
  const { t } = useI18n()
  const updateVenueName = useUpdateVenueName()
  const exportQrRef = useRef<HTMLCanvasElement>(null)
  const [copied, setCopied] = useState(false)
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [editing, setEditing] = useState(false)
  const [nameDraft, setNameDraft] = useState('')
  const qrUrl = guestVenueUrl(venue.venueToken)

  // Never leave a pending "copied" reset behind if the page unmounts.
  useEffect(() => () => {
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
  }, [])

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(qrUrl)
      setCopied(true)
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
      copyTimerRef.current = setTimeout(() => setCopied(false), 1500)
    } catch {
      // Clipboard unavailable — the URL is also shown as text.
    }
  }

  /** Mirrors the account-details rename: empty or unchanged just closes the form. */
  function handleNameSave(event: FormEvent) {
    event.preventDefault()
    // Enter re-fires submit while the first PATCH is in flight — don't send it twice.
    if (updateVenueName.isPending) return
    const name = nameDraft.trim()
    if (!name || name === venue.name) {
      setEditing(false)
      return
    }
    updateVenueName.mutate(name, { onSuccess: () => setEditing(false) })
  }

  async function handleDownload() {
    const qrCanvas = exportQrRef.current
    if (!qrCanvas) return
    // Manrope arrives async — wait so the poster measures text with it, not the fallback.
    await document.fonts.ready
    const card = renderQrCardPng(
      { name: venue.name, scanTitle: t('venueQr.scanTitle'), scanBody: t('venueQr.scanBody') },
      qrCanvas,
    )
    if (!card) return
    const link = document.createElement('a')
    link.href = card.toDataURL('image/png')
    link.download = `amulock-qr-${venue.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'venue'}.png`
    link.click()
  }

  return (
    <div className="flex flex-col items-center gap-5">
      {/* Entrance poster — exactly what "Download PNG" exports. */}
      <div className="relative w-full max-w-sm rounded-[20px] border border-basic/10 bg-white p-6 shadow-card">
        {!editing ? (
          <button
            type="button"
            onClick={() => {
              setNameDraft(venue.name)
              setEditing(true)
            }}
            className="absolute right-2.5 top-2.5 rounded-lg p-1.5 text-basic/50 transition hover:bg-basic/5 hover:text-basic"
            aria-label={t('dash.rename')}
            title={t('dash.rename')}
          >
            <Pencil className="size-4" />
          </button>
        ) : null}

        <div className="text-center">
          {editing ? (
            <form onSubmit={handleNameSave} className="mx-auto max-w-64">
              <Input
                value={nameDraft}
                onChange={(event) => setNameDraft(event.target.value)}
                maxLength={VENUE_NAME_MAX_LENGTH}
                aria-label={t('common.venueName')}
                autoFocus
                className="text-center"
              />
              <div className="mt-2 flex justify-center gap-2">
                <Button type="submit" size="sm" loading={updateVenueName.isPending}>
                  {t('common.save')}
                </Button>
                <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(false)}>
                  {t('common.cancel')}
                </Button>
              </div>
              {updateVenueName.isError ? (
                <div className="mt-3 text-left">
                  <ErrorBanner
                    message={isApiError(updateVenueName.error) ? updateVenueName.error.message : t('err.renameVenue')}
                  />
                </div>
              ) : null}
            </form>
          ) : (
            <p className="break-words text-xl font-bold text-basic">{venue.name}</p>
          )}
        </div>

        <div className="mx-auto mt-2.5 h-0.5 w-10 rounded-full bg-gold" />
        <p className="mt-3 text-center text-sm font-semibold text-basic/65">{t('venueQr.scanTitle')}</p>
        <div className="mt-6 flex justify-center">
          <QRCodeCanvas value={qrUrl} size={230} bgColor="#ffffff" fgColor="#000000" level="M" />
        </div>
        <p className="mt-6 text-center text-xs leading-relaxed text-basic/55">{t('venueQr.scanBody')}</p>
        <p className="mt-6 text-center text-[11px] font-extrabold uppercase tracking-[0.25em] text-basic/35">amulock</p>
      </div>

      {/* Operator notes and controls — kept off the card on purpose: they are not printed. */}
      <p className="max-w-sm text-center text-xs leading-relaxed text-basic/60">{t('venueQr.description')}</p>
      <div className="flex w-full max-w-md items-center gap-2 rounded-control bg-basic px-3 py-2 font-mono text-xs text-cream/70">
        <span className="min-w-0 flex-1 truncate">{qrUrl}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="rounded-md p-1.5 text-cream/60 transition hover:bg-white/10 hover:text-cream"
          aria-label={t('venueQr.copyUrl')}
        >
          {copied ? <Check className="size-4 text-emerald-400" /> : <Copy className="size-4" />}
        </button>
      </div>
      <Button variant="outline" onClick={() => void handleDownload()} className="w-full max-w-sm">
        <Download className="size-4" />
        {t('venueQr.download')}
      </Button>

      {/* High-res twin of the visible QR with its quiet zone baked in — the PNG
          export pastes it onto the poster at full size, pixel for pixel. */}
      <div aria-hidden="true" className="pointer-events-none absolute h-0 w-0 overflow-hidden">
        <QRCodeCanvas
          ref={exportQrRef}
          value={qrUrl}
          size={POSTER.qrSize}
          bgColor="#ffffff"
          fgColor="#000000"
          level="M"
          marginSize={4}
        />
      </div>
    </div>
  )
}

/** Layout-matched stand-in for VenueQr while the venue loads — pulsing shapes
 *  for the poster, URL bar and controls, no readable text. */
export function VenueQrSkeleton() {
  return (
    <div className="flex flex-col items-center gap-5">
      {/* Static white plate (like the real poster); only its contents pulse. */}
      <div className="w-full max-w-sm rounded-[20px] border border-basic/10 bg-white p-6 shadow-card">
        <div aria-hidden className="animate-pulse">
          <div className="mx-auto h-7 w-48 max-w-full rounded bg-basic/10" />
          <div className="mx-auto mt-2.5 h-0.5 w-10 rounded-full bg-gold/40" />
          <div className="mx-auto mt-3 h-4 w-36 rounded bg-basic/10" />
          <div className="mx-auto mt-6 size-56 max-w-full rounded-lg bg-basic/10" />
          <div className="mx-auto mt-6 h-3 w-64 max-w-full rounded bg-basic/10" />
          <div className="mx-auto mt-6 h-3 w-20 rounded bg-basic/10" />
        </div>
      </div>
      <div aria-hidden className="flex w-full animate-pulse flex-col items-center gap-5">
        <div className="h-3 w-64 max-w-full rounded bg-basic/10" />
        <div className="h-8 w-full max-w-md rounded-control bg-basic/10" />
        <div className="h-11 w-full max-w-sm rounded-control bg-basic/10" />
      </div>
    </div>
  )
}
