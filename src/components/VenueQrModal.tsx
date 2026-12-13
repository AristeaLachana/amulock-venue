import { Check, Copy, Download } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { QRCodeCanvas } from 'qrcode.react'
import type { Venue } from '../api/types'
import { GUEST_APP_URL } from '../guest-app'
import { useI18n } from '../i18n'
import { Button, Modal } from './ui'

interface VenueQrModalProps {
  open: boolean
  onClose: () => void
  venue: Venue
}

/** The venue QR guests scan to open Amulock and create their claim. */
export function VenueQrModal({ open, onClose, venue }: VenueQrModalProps) {
  const { t } = useI18n()
  const qrWrapRef = useRef<HTMLDivElement>(null)
  const [copied, setCopied] = useState(false)
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const qrUrl = `${GUEST_APP_URL}?counter=${encodeURIComponent(venue.venueToken)}`

  // Never leave a pending "copied" reset behind if the page unmounts.
  useEffect(() => () => {
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
  }, [])

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(venue.venueToken)
      setCopied(true)
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
      copyTimerRef.current = setTimeout(() => setCopied(false), 1500)
    } catch {
      // Clipboard unavailable — the token is also shown as text.
    }
  }

  function handleDownload() {
    const canvas = qrWrapRef.current?.querySelector('canvas')
    if (!canvas) return
    const link = document.createElement('a')
    link.href = canvas.toDataURL('image/png')
    link.download = `amulock-qr-${venue.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'venue'}.png`
    link.click()
  }

  return (
    <Modal open={open} onClose={onClose} title={t('venueQr.title')}>
      <div className="flex flex-col items-center gap-5">
        {/* Guest ticket style: white container, 20px radius, black modules. */}
        <div ref={qrWrapRef} className="rounded-[20px] bg-white p-4">
          <QRCodeCanvas value={qrUrl} size={230} bgColor="#ffffff" fgColor="#000000" level="M" />
        </div>
        <div className="text-center">
          <p className="text-base font-bold text-basic">{venue.name}</p>
          <p className="mt-1 max-w-sm text-xs leading-relaxed text-basic/60">{t('venueQr.description')}</p>
        </div>
        <div className="flex items-center gap-2 rounded-control bg-basic px-3 py-2 font-mono text-xs text-cream/70">
          {qrUrl}
          <button
            type="button"
            onClick={handleCopy}
            className="rounded-md p-1.5 text-cream/40 transition hover:bg-white/10 hover:text-cream"
            aria-label={t('venueQr.copyToken')}
          >
            {copied ? <Check className="size-4 text-emerald-400" /> : <Copy className="size-4" />}
          </button>
        </div>
        <Button variant="outline" onClick={handleDownload} className="w-full">
          <Download className="size-4" />
          {t('venueQr.download')}
        </Button>
      </div>
    </Modal>
  )
}
