import { Html5Qrcode } from 'html5-qrcode'
import { Camera, CameraOff } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { useI18n, type TFunction } from '../i18n'

interface CameraInfo {
  id: string
  label: string
}

interface QrScannerProps {
  /** Fires with the raw decoded text (URL, bare token, anything). */
  onCode: (decodedText: string) => void
}

function cameraErrorMessage(error: unknown, t: TFunction): string {
  const name = error instanceof Error ? error.name : ''
  const text = String(error)
  if (name === 'NotAllowedError' || /permission/i.test(text)) {
    return t('qr.cameraDenied')
  }
  if (name === 'NotFoundError') return t('qr.cameraNotFound')
  return t('qr.cameraFailed')
}

/**
 * html5-qrcode's stop() and clear() THROW SYNCHRONOUSLY (they are not rejected
 * promises) when the scanner never started or already stopped. An uncaught
 * throw from an effect would unmount the whole React tree, so every call is
 * guarded here.
 */
function safeStop(instance: Html5Qrcode | null): void {
  if (!instance) return
  try {
    instance
      .stop()
      .then(() => {
        try {
          instance.clear()
        } catch {
          // Already cleared or never started — nothing to do.
        }
      })
      .catch(() => {
        // Camera already stopped or never started — nothing to do.
      })
  } catch {
    // stop() throws synchronously when the scanner is not running.
  }
}

/**
 * Camera QR scanner built on html5-qrcode.
 * Deduplicates repeated decodes of the same code and supports switching cameras.
 */
export function QrScanner({ onCode }: QrScannerProps) {
  const { t } = useI18n()
  const rawId = useId()
  const elementId = `qr-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`
  const containerRef = useRef<HTMLDivElement>(null)
  const lastScanRef = useRef<{ text: string; at: number } | null>(null)
  const onCodeRef = useRef(onCode)
  onCodeRef.current = onCode
  // Translations at error time without adding `t` to the camera effect's deps
  // (a language switch must not restart a running camera).
  const tRef = useRef(t)
  tRef.current = t
  const [cameras, setCameras] = useState<CameraInfo[]>([])
  const [cameraIndex, setCameraIndex] = useState(0)
  const [cameraError, setCameraError] = useState<string | null>(null)
  // Bumped by the retry button: re-runs the camera effect without leaving the tab.
  const [attempt, setAttempt] = useState(0)
  // The camera effect must not depend on the `cameras` array identity: the list
  // resolves after the camera already started (with the facingMode fallback),
  // and re-running the effect would visibly restart the stream.
  const camerasRef = useRef<CameraInfo[]>([])
  camerasRef.current = cameras

  useEffect(() => {
    Html5Qrcode.getCameras()
      .then((list) => setCameras(list.map((camera) => ({ id: camera.id, label: camera.label }))))
      .catch(() => setCameras([]))
  }, [])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    // A fresh host element per effect run: html5-qrcode injects its video and
    // canvas into this element, and a clean host avoids collisions between
    // restarts (StrictMode remounts, camera switches).
    container.replaceChildren()
    const host = document.createElement('div')
    host.id = elementId
    container.appendChild(host)
    setCameraError(null)

    let stopped = false
    let instance: Html5Qrcode | null = null
    try {
      instance = new Html5Qrcode(elementId, { verbose: false })
      const cameraList = camerasRef.current
      const camera =
        cameraList.length > 0 ? cameraList[cameraIndex % cameraList.length]!.id : ({ facingMode: 'environment' } as const)
      instance
        .start(
          camera,
          { fps: 10, qrbox: { width: 220, height: 220 } },
          (decodedText) => {
            const now = Date.now()
            const last = lastScanRef.current
            if (last && last.text === decodedText && now - last.at < 2500) return
            lastScanRef.current = { text: decodedText, at: now }
            onCodeRef.current(decodedText)
          },
          () => {
            // Per-frame decode failures are noisy and expected — ignore them.
          },
        )
        .then(() => {
          if (stopped) {
            // start() resolved after cleanup already ran — shut the camera down.
            safeStop(instance)
            return
          }
          setCameraError(null)
        })
        .catch((error: unknown) => {
          if (stopped) return
          setCameraError(cameraErrorMessage(error, tRef.current))
        })
    } catch (error) {
      setCameraError(cameraErrorMessage(error, tRef.current))
    }

    return () => {
      stopped = true
      safeStop(instance)
      // Let stop() release its DOM first, then drop the host element.
      setTimeout(() => {
        if (host.parentNode === container) container.removeChild(host)
      }, 300)
    }
  }, [cameraIndex, elementId, attempt])

  return (
    <div>
      <div
        ref={containerRef}
        className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-basic [&_video]:h-full [&_video]:w-full [&_video]:object-cover"
      >
        {cameraError && (
          <div className="absolute inset-x-0 bottom-0 flex items-start gap-2 bg-basic/90 px-4 py-3 text-xs font-medium text-error backdrop-blur">
            <CameraOff className="mt-0.5 size-4 shrink-0" />
            <span>{cameraError}</span>
            <button
              type="button"
              onClick={() => setAttempt((a) => a + 1)}
              className="ml-auto shrink-0 rounded-lg px-2.5 py-1.5 font-semibold transition hover:bg-white/10"
            >
              {t('qr.retryCamera')}
            </button>
          </div>
        )}
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-basic/60">{t('qr.hint')}</p>
        {cameras.length > 1 && (
          <button
            type="button"
            onClick={() => setCameraIndex((index) => index + 1)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-basic/55 transition hover:bg-basic/5 hover:text-basic"
          >
            <Camera className="size-4" />
            {t('qr.switchCamera')}
          </button>
        )}
      </div>
    </div>
  )
}
