import {
  AlertTriangle,
  CircleCheck,
  Loader2,
  X,
  type LucideIcon,
} from 'lucide-react'
import {
  useEffect,
  useId,
  useRef,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  // Aliased: the Modal below still uses the DOM `KeyboardEvent` type.
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react'
import type { ClaimSource, ClaimStatus, EventStatus } from '../api/types'
import { useI18n, type TextKey } from '../i18n'

// ---------------------------------------------------------------- Button

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost'
type ButtonSize = 'sm' | 'md' | 'lg'

const buttonVariantClasses: Record<ButtonVariant, string> = {
  // Gold-foil stamp (guest's .submit-btn): gold fill, glow, brightness hover, press scale.
  primary: 'bg-gold font-extrabold text-basic shadow-glow hover:brightness-[1.06] active:scale-[.98] disabled:shadow-none',
  // Gold-tinted paper — ink text (gold text fails on light surfaces).
  secondary: 'bg-gold/25 text-basic hover:bg-gold/35',
  // Paper button: translucent white, ink hairline, gold hairline on hover.
  outline: 'border border-basic/25 bg-white/50 text-basic hover:border-gold',
  // Salmon (guest's error color) with dark text.
  danger: 'bg-error text-basic hover:brightness-[1.06] active:scale-[.98]',
  ghost: 'text-basic/60 hover:bg-basic/5 hover:text-basic',
}

const buttonSizeClasses: Record<ButtonSize, string> = {
  sm: 'h-9 px-3 text-sm gap-1.5',
  md: 'h-11 px-4 text-sm gap-2',
  lg: 'h-12 px-6 text-base gap-2',
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  className = '',
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={`inline-flex select-none items-center justify-center gap-2 rounded-control font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/60 disabled:cursor-not-allowed disabled:opacity-50 ${buttonVariantClasses[variant]} ${buttonSizeClasses[size]} ${className}`}
      disabled={disabled || loading}
      aria-busy={loading}
      {...props}
    >
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
      {children}
    </button>
  )
}

// ---------------------------------------------------------------- Modal

interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  wide?: boolean
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

function getFocusable(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))
}

export function Modal({ open, onClose, title, children, wide = false }: ModalProps) {
  const { t } = useI18n()
  const titleId = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  // Keep the latest close handler without re-subscribing the key listener every render.
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!open) return
    const panel = panelRef.current
    // Remember what was focused before the dialog opened, then move focus into it.
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null
    if (panel) panel.focus()
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab' || !panel) return
      // Trap Tab inside the dialog.
      const focusables = getFocusable(panel)
      if (focusables.length === 0) return
      const first = focusables[0]!
      const last = focusables[focusables.length - 1]!
      const active = document.activeElement
      if (event.shiftKey) {
        if (active === first || !panel.contains(active)) {
          event.preventDefault()
          last.focus()
        }
      } else if (active === last || !panel.contains(active)) {
        event.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', handleKey)
    // Lock background scroll while the dialog is open.
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', handleKey)
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus()
    }
  }, [open])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <div className="absolute inset-0 bg-basic/30 backdrop-blur-sm" onClick={onClose} />
      <div
        ref={panelRef}
        tabIndex={-1}
        className={`relative max-h-[92vh] supports-[height:100dvh]:max-h-[92dvh] w-full overflow-y-auto rounded-t-card border border-gold/50 bg-white/70 text-basic shadow-card focus:outline-none sm:rounded-card ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'}`}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gold/30 bg-white/80 px-5 py-4 backdrop-blur">
          <h2 id={titleId} className="text-base font-bold text-basic">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.closeDialog')}
            className="rounded-lg p-1.5 text-basic/50 transition hover:bg-basic/5 hover:text-basic"
          >
            <X className="size-5" />
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- Form controls

// Paper input: translucent white fill, ink hairline, gold focus ring.
export const inputClassName =
  'w-full rounded-control border-[1.5px] border-basic/20 bg-white/50 px-3.5 py-2.5 text-sm text-basic transition placeholder:text-basic/50 focus:border-gold focus:outline-none focus:ring-4 focus:ring-gold/18 disabled:opacity-60'

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  const { className = '', ...rest } = props
  return <input className={`${inputClassName} ${className}`} {...rest} />
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const { className = '', rows = 3, ...rest } = props
  return <textarea rows={rows} className={`${inputClassName} ${className}`} {...rest} />
}

interface FieldProps {
  label: string
  hint?: ReactNode
  error?: string | null
  children: ReactNode
}

export function Field({ label, hint, error, children }: FieldProps) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-basic/85">{label}</span>
      {children}
      {hint && !error ? <span className="mt-1 block text-xs text-basic/60">{hint}</span> : null}
      {error ? (
        <span className="mt-1 inline-flex rounded-md bg-error/15 px-2 py-0.5 text-xs font-bold text-basic">
          {error}
        </span>
      ) : null}
    </label>
  )
}

interface SegmentedOption<T extends string> {
  value: T
  label: string
}

interface SegmentedProps<T extends string> {
  options: SegmentedOption<T>[]
  value: T
  onChange: (value: T) => void
  ariaLabel?: string
}

/** Pill toggle — paper track, ink-stamp active pill (guest's `.seg` shape).
 *  ARIA radiogroup with roving tabindex: exactly one option is selected, and
 *  arrow keys / Home / End move both selection and focus. */
export function Segmented<T extends string>({ options, value, onChange, ariaLabel }: SegmentedProps<T>) {
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([])
  // `value` is always one of `options` at every call site (controlled), so this never lands on -1.
  const selected = options.findIndex((option) => option.value === value)

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    let next: number | null = null
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (selected + 1) % options.length
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (selected - 1 + options.length) % options.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = options.length - 1
    if (next === null) return
    event.preventDefault()
    onChange(options[next]!.value)
    buttonRefs.current[next]?.focus()
  }

  return (
    <div role="radiogroup" aria-label={ariaLabel} onKeyDown={handleKeyDown} className="inline-flex flex-wrap gap-1 rounded-full bg-basic/10 p-1">
      {options.map((option, index) => (
        <button
          key={option.value}
          ref={(el) => { buttonRefs.current[index] = el }}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          tabIndex={value === option.value ? 0 : -1}
          className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
            value === option.value ? 'bg-basic text-cream' : 'text-basic/60 hover:text-basic'
          }`}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------- Badges

const claimStatusMeta: Record<ClaimStatus, { labelKey: TextKey; className: string }> = {
  // Ink-stamp badges — solid fills solve the contrast problem of -300 text on paper.
  pending: { labelKey: 'badge.statusPending', className: 'bg-amber-400/70 text-basic' },
  stored: { labelKey: 'badge.statusStored', className: 'bg-gold text-basic' },
  collected: { labelKey: 'badge.statusCollected', className: 'bg-sky-400/70 text-basic' },
  unclaimed: { labelKey: 'badge.statusUnclaimed', className: 'bg-error text-basic' },
}

export function StatusBadge({ status }: { status: ClaimStatus }) {
  const { t } = useI18n()
  const meta = claimStatusMeta[status]
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${meta.className}`}>
      {t(meta.labelKey)}
    </span>
  )
}

export function EventStatusBadge({ status }: { status: EventStatus }) {
  const { t } = useI18n()
  if (status === 'open') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/70 px-2.5 py-1 text-xs font-bold text-basic">
        <span className="size-2 animate-pulse rounded-full bg-emerald-600" />
        {t('badge.eventLive')}
      </span>
    )
  }
  if (status === 'draft') {
    return (
      <span className="inline-flex items-center rounded-full bg-basic/10 px-2.5 py-1 text-xs font-bold text-basic/60">
        {t('badge.eventDraft')}
      </span>
    )
  }
  return (
    <span className="inline-flex items-center rounded-full bg-basic/15 px-2.5 py-1 text-xs font-bold text-basic/70">
      {t('badge.eventClosed')}
    </span>
  )
}

export function SourceBadge({ source }: { source: ClaimSource }) {
  const { t } = useI18n()
  return (
    <span className="inline-flex items-center rounded-full bg-basic/10 px-2.5 py-1 text-xs font-semibold text-basic/60">
      {source === 'guest' ? t('badge.sourceGuest') : t('badge.sourceCounter')}
    </span>
  )
}

// ---------------------------------------------------------------- Feedback

/** Paper notice — salmon wash with ink text, matching Field's error treatment. */
export function ErrorBanner({ message, children }: { message: string; children?: ReactNode }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-2xl border border-error/40 bg-error/15 px-4 py-3 text-sm text-basic">
      <AlertTriangle className="size-5 shrink-0" />
      <span className="min-w-0 flex-1 font-medium">{message}</span>
      {children}
    </div>
  )
}

/** Paper notice — emerald wash, ink text, green check (matches the DropoffPage success panel). */
export function SuccessBanner({ message, onDismiss }: { message: string; onDismiss?: () => void }) {
  const { t } = useI18n()
  return (
    <div role="status" className="flex items-center gap-3 rounded-2xl border border-emerald-600/30 bg-emerald-400/15 px-4 py-3 text-sm font-medium text-basic">
      <CircleCheck className="size-5 shrink-0 text-emerald-600" />
      <span className="min-w-0 flex-1">{message}</span>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label={t('common.dismiss')}
          className="shrink-0 rounded-lg p-1.5 text-basic/50 transition hover:bg-basic/5 hover:text-basic"
        >
          <X className="size-4" />
        </button>
      ) : null}
    </div>
  )
}

export function LoadingPanel({ label }: { label?: string }) {
  const { t } = useI18n()
  return (
    <div className="flex items-center justify-center gap-3 rounded-2xl border border-basic/12 bg-white/50 p-10 text-sm font-medium text-basic/60">
      <Loader2 className="size-5 animate-spin text-basic/50" />
      {label ?? t('common.loading')}
    </div>
  )
}

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description?: ReactNode
  action?: ReactNode
}

/** Dashed "empty ticket" outline on paper. */
export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-basic/15 bg-white/50 px-6 py-12 text-center">
      <div className="flex size-12 items-center justify-center rounded-2xl bg-basic text-gold">
        <Icon className="size-6" />
      </div>
      <h3 className="mt-3 text-base font-bold text-basic">{title}</h3>
      {description ? <p className="mt-1 max-w-sm text-sm text-basic/60">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}

// ---------------------------------------------------------------- Layout

/** Paper ledger card: translucent sheet, ink hairline, soft shadow, entrance animation. */
export function Card({ className = '', children }: { className?: string; children: ReactNode }) {
  return (
    <section
      className={`animate-card-in rounded-card border border-basic/12 bg-white/60 text-basic shadow-card ${className}`}
    >
      {children}
    </section>
  )
}

interface PageHeaderProps {
  title: string
  description?: ReactNode
  actions?: ReactNode
}

/** Sits directly on the cream page background — dark text, gold ledger rule under the title. */
export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight text-basic">{title}</h1>
        <div className="mt-2 h-0.5 w-12 rounded-full bg-gold" />
        {description ? <p className="mt-2 text-sm text-basic/60">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  )
}

/** Layout-matched stand-in for PageHeader while the title's data is on its way —
 *  no readable text, so a literal title never flashes before the real one. */
export function HeaderSkeleton() {
  return (
    <div className="mb-6 animate-pulse" aria-hidden>
      <div className="h-8 w-64 max-w-full rounded-lg bg-basic/10" />
      <div className="mt-2 h-0.5 w-12 rounded-full bg-gold/40" />
      <div className="mt-2 h-5 w-56 max-w-full rounded bg-basic/10" />
    </div>
  )
}

// ---------------------------------------------------------------- Dialogs

interface ConfirmDialogProps {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  message: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean
  busy?: boolean
  /** Failure text for the confirm action, shown inside the dialog (never behind the overlay). */
  error?: string | null
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel,
  cancelLabel,
  danger = false,
  busy = false,
  error,
}: ConfirmDialogProps) {
  const { t } = useI18n()
  // Busy-safe close: backdrop, Escape and the X all funnel through onClose — gate them
  // so a mid-mutation dismiss can't hide the outcome rendered inside this dialog.
  return (
    <Modal open={open} onClose={() => { if (!busy) onClose() }} title={title}>
      <p className="text-sm leading-relaxed text-basic/70">{message}</p>
      {error ? (
        <div className="mt-3">
          <ErrorBanner message={error} />
        </div>
      ) : null}
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="outline" onClick={onClose} disabled={busy}>
          {cancelLabel ?? t('common.cancel')}
        </Button>
        <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} loading={busy}>
          {confirmLabel ?? t('common.confirm')}
        </Button>
      </div>
    </Modal>
  )
}
