/**
 * Decorative CSS mockups for the public landing page.
 *
 * Pure presentation — no data fetching, everything is `aria-hidden` so screen
 * readers skip it. The ticket QR is real, though: it encodes the deployed
 * guest app URL, so it is scannable (it just opens the unbranded start screen
 * without a `/venue/<token>` venue token).
 */
import { QRCodeSVG } from 'qrcode.react'
import { GUEST_APP_URL } from '../../guest-app'
import { useI18n } from '../../i18n'

/** The guest ticket screen, framed in a CSS phone. */
export function PhoneMockup() {
  const { t, lang } = useI18n()
  return (
    <div
      aria-hidden
      className="w-64 animate-card-in rounded-[2.5rem] border border-gold/25 bg-basic p-3 shadow-glow md:w-72"
    >
      {/* Speaker slot */}
      <div className="mx-auto mb-3 h-1.5 w-16 rounded-full bg-cream/15" />
      {/* Miniature guest header (dark, gold hairline — guest app style) */}
      <div className="mb-3 flex items-center justify-between border-b border-gold/25 pb-2.5 pl-1">
        <div className="flex items-center gap-2">
          <img src="/logo-mark.png" alt="" className="h-5 w-auto" />
          <span className="text-sm font-extrabold tracking-wide text-gold">Amulock</span>
        </div>
        <span className="rounded-full bg-surface px-2.5 py-1 text-[10px] font-bold uppercase text-cream/50">
          {lang === 'el' ? 'ΕΛ' : 'EN'}
        </span>
      </div>
      {/* Ticket card in the guest app's look (surface, gold hairline, 24px radius) */}
      <div className="flex flex-col items-center gap-3.5 rounded-3xl border border-gold/18 bg-surface p-4 text-center">
        <p className="text-sm font-bold text-gold">{t('landing.ticketWelcome')}</p>
        <h3 className="text-2xl font-extrabold leading-tight tracking-tight text-cream">
          {t('landing.ticketTitle')}
        </h3>
        {/* Guest ticket style: white container, 20px radius, black modules. */}
        <div className="inline-flex rounded-[20px] bg-white p-3">
          <QRCodeSVG value={GUEST_APP_URL} size={150} bgColor="#ffffff" fgColor="#000000" level="M" />
        </div>
        <p className="text-sm leading-relaxed text-cream/70">{t('landing.ticketText')}</p>
      </div>
    </div>
  )
}

/** Occupancy of the mini position grid — free / occupied / inactive. */
type CellState = 'free' | 'occupied' | 'inactive'

const GRID_CELLS: { number: number; state: CellState }[] = [
  { number: 1, state: 'occupied' },
  { number: 2, state: 'occupied' },
  { number: 3, state: 'occupied' },
  { number: 4, state: 'free' },
  { number: 5, state: 'occupied' },
  { number: 6, state: 'occupied' },
  { number: 7, state: 'free' },
  { number: 8, state: 'free' },
  { number: 9, state: 'occupied' },
  { number: 10, state: 'free' },
  { number: 11, state: 'inactive' },
  { number: 12, state: 'inactive' },
]

const cellStateClasses: Record<CellState, string> = {
  // Dark board: cream/10 outline = free, gold tag = occupied, dimmed = inactive.
  free: 'border border-cream/15 text-cream/50',
  occupied: 'border border-transparent bg-gold text-basic',
  inactive: 'border border-cream/10 text-cream/25',
}

/** A slice of the venue console: live pill, position grid, one claim row. */
export function ConsoleMockup() {
  const { t } = useI18n()
  return (
    <div
      aria-hidden
      className="animate-card-in rounded-card border border-gold/18 bg-surface p-5 text-cream shadow-card"
    >
      {/* Header row with a fake live pill */}
      <div className="flex items-center justify-between gap-3 border-b border-cream/10 pb-3">
        <span className="flex items-center gap-2 rounded-full bg-gold px-3 py-1 text-xs font-bold text-basic">
          <span className="size-2 animate-pulse rounded-full bg-basic" />
          {t('landing.mockLive')}
        </span>
        <span className="text-xs font-semibold text-cream/40">
          {t('grid.freeFraction', { free: 4, total: 12 })}
        </span>
      </div>
      {/* Zone A position grid */}
      <div className="mt-4 grid grid-cols-6 gap-1.5">
        {GRID_CELLS.map((cell) => (
          <span
            key={cell.number}
            className={`flex aspect-square items-center justify-center rounded-lg text-xs font-bold ${cellStateClasses[cell.state]}`}
          >
            {cell.number}
          </span>
        ))}
      </div>
      {/* One claim row: Stored badge, position, note, created time */}
      <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-basic p-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="shrink-0 rounded-full bg-gold px-2.5 py-1 text-xs font-bold text-basic">
            {t('badge.statusStored')}
          </span>
          <span className="shrink-0 rounded-full bg-cream/10 px-2.5 py-1 text-xs font-semibold text-cream/60">
            A-3
          </span>
          <span className="truncate text-sm font-semibold text-cream/80">{t('landing.mockNote')}</span>
        </div>
        <span className="shrink-0 text-xs text-cream/40">{t('claim.created', { when: '21:36' })}</span>
      </div>
    </div>
  )
}
