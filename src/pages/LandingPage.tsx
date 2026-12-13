/**
 * Public landing page for venue owners — the story is the guest flow.
 *
 * Dark hero + footer, cream body with dark surface feature cards; the whole
 * page uses only the existing token palette (bg-basic / bg-surface / bg-cream,
 * text-gold / text-cream, rounded-card / rounded-control, shadow-glow).
 * Mockups are pure CSS + one real (scannable) QR — see components/landing/mockups.tsx.
 */
import {
  ArrowLeftRight,
  CalendarDays,
  CircleCheck,
  LayoutGrid,
  Lock,
  QrCode,
  StickyNote,
  WifiOff,
  type LucideIcon,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { ConsoleMockup, PhoneMockup } from '../components/landing/mockups'
import { Button } from '../components/ui'
import { LangToggle, useI18n, type TextKey } from '../i18n'

// ---------------------------------------------------------------- content

const HOW_STEPS: { titleKey: TextKey; bodyKey: TextKey }[] = [
  { titleKey: 'landing.step1Title', bodyKey: 'landing.step1Body' },
  { titleKey: 'landing.step2Title', bodyKey: 'landing.step2Body' },
  { titleKey: 'landing.step3Title', bodyKey: 'landing.step3Body' },
]

const FEATURES: { icon: LucideIcon; titleKey: TextKey; bodyKey: TextKey; wide?: boolean }[] = [
  { icon: LayoutGrid, titleKey: 'landing.featureOccupancyTitle', bodyKey: 'landing.featureOccupancyBody' },
  { icon: WifiOff, titleKey: 'landing.featureOfflineTitle', bodyKey: 'landing.featureOfflineBody' },
  { icon: CalendarDays, titleKey: 'landing.featureEventsTitle', bodyKey: 'landing.featureEventsBody' },
  { icon: StickyNote, titleKey: 'landing.featureNotesTitle', bodyKey: 'landing.featureNotesBody' },
  { icon: ArrowLeftRight, titleKey: 'landing.featureMoveTitle', bodyKey: 'landing.featureMoveBody' },
  { icon: QrCode, titleKey: 'landing.featureQrTitle', bodyKey: 'landing.featureQrBody' },
  { icon: Lock, titleKey: 'landing.featurePrivacyTitle', bodyKey: 'landing.featurePrivacyBody', wide: true },
]

const CONSOLE_BULLETS: TextKey[] = [
  'landing.consoleBullet1',
  'landing.consoleBullet2',
  'landing.consoleBullet3',
]

/** Outline-style CTA for dark sections — the light-theme outline variant needs adapting. */
function GhostLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <Link
      to={to}
      className="inline-flex h-12 items-center justify-center rounded-control border border-cream/25 px-6 text-base font-semibold text-cream/80 transition-all hover:border-gold hover:text-gold active:scale-[.98]"
    >
      {children}
    </Link>
  )
}

// ---------------------------------------------------------------- sections

function LandingHeader() {
  const { t } = useI18n()
  return (
    <header className="sticky top-0 z-40 border-b border-gold/25 bg-basic/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 md:px-8">
        <Link to="/" className="flex items-center gap-3">
          <img src="/logo-mark.png" alt="" className="h-8 w-auto" />
          <span className="hidden text-lg font-extrabold tracking-wide text-gold sm:inline">Amulock</span>
        </Link>
        <div className="flex items-center gap-3">
          <LangToggle onDark />
          <Link to="/sign-up">
            <Button>{t('landing.headerCta')}</Button>
          </Link>
        </div>
      </div>
    </header>
  )
}

function Hero() {
  const { t } = useI18n()
  return (
    <section className="bg-basic">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-14 md:grid-cols-2 md:px-8 md:pb-24 md:pt-20">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-gold">
            {t('landing.heroEyebrow')}
          </p>
          <h1 className="mt-4 text-4xl font-extrabold leading-tight tracking-tight text-cream md:text-5xl">
            {t('landing.heroTitle')}
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-cream/60 md:text-lg">
            {t('landing.heroSub')}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/sign-up">
              <Button size="lg">{t('landing.heroPrimary')}</Button>
            </Link>
            <GhostLink to="/sign-in">{t('landing.heroSecondary')}</GhostLink>
          </div>
        </div>
        <div className="flex justify-center md:justify-end">
          <PhoneMockup />
        </div>
      </div>
    </section>
  )
}

function HowItWorks() {
  const { t } = useI18n()
  return (
    <section className="bg-cream py-16 md:py-24">
      <div className="mx-auto max-w-6xl px-4 md:px-8">
        <h2 className="text-3xl font-bold tracking-tight text-basic md:text-4xl">
          {t('landing.howTitle')}
        </h2>
        <div className="mt-2 h-0.5 w-12 rounded-full bg-gold" />
        <p className="mt-3 max-w-xl text-base leading-relaxed text-basic/60">
          {t('landing.howSubtitle')}
        </p>
        <ol className="mt-10 grid gap-5 md:grid-cols-3">
          {HOW_STEPS.map((step, index) => (
            <li
              key={step.titleKey}
              className="rounded-card border border-basic/12 bg-white/60 p-6 shadow-card"
            >
              <span className="flex size-10 items-center justify-center rounded-full bg-basic text-lg font-extrabold text-gold">
                {index + 1}
              </span>
              <h3 className="mt-4 text-lg font-bold text-basic">{t(step.titleKey)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-basic/60">{t(step.bodyKey)}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

function Features() {
  const { t } = useI18n()
  return (
    <section className="bg-cream pb-16 md:pb-24">
      <div className="mx-auto max-w-6xl px-4 md:px-8">
        <h2 className="text-3xl font-bold tracking-tight text-basic md:text-4xl">
          {t('landing.featuresTitle')}
        </h2>
        <div className="mt-2 h-0.5 w-12 rounded-full bg-gold" />
        <p className="mt-3 max-w-xl text-base leading-relaxed text-basic/60">
          {t('landing.featuresSubtitle')}
        </p>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <article
              key={feature.titleKey}
              className={`rounded-card border border-gold/18 bg-surface p-6 text-cream shadow-card ${
                feature.wide ? 'sm:col-span-2 lg:col-span-3' : ''
              }`}
            >
              <div className="flex items-start gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-control bg-gold/15">
                  <feature.icon className="size-5 text-gold" />
                </span>
                <div>
                  <h3 className="text-base font-bold">{t(feature.titleKey)}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-cream/60">{t(feature.bodyKey)}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

function ConsoleSnippet() {
  const { t } = useI18n()
  return (
    <section className="bg-cream pb-16 md:pb-24">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 md:grid-cols-2 md:px-8">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-basic md:text-4xl">
            {t('landing.consoleTitle')}
          </h2>
          <div className="mt-2 h-0.5 w-12 rounded-full bg-gold" />
          <p className="mt-3 max-w-xl text-base leading-relaxed text-basic/60">
            {t('landing.consoleSubtitle')}
          </p>
          <ul className="mt-6 space-y-3">
            {CONSOLE_BULLETS.map((bulletKey) => (
              <li key={bulletKey} className="flex items-start gap-3 text-sm font-medium text-basic/75">
                <CircleCheck className="mt-0.5 size-5 shrink-0 text-gold" aria-hidden />
                {t(bulletKey)}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex justify-center">
          <ConsoleMockup />
        </div>
      </div>
    </section>
  )
}

function CtaBanner() {
  const { t } = useI18n()
  return (
    <section className="bg-basic py-16 md:py-20">
      <div className="mx-auto max-w-3xl px-4 text-center md:px-8">
        <h2 className="text-3xl font-extrabold tracking-tight text-cream md:text-4xl">
          {t('landing.ctaTitle')}
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-cream/60">
          {t('landing.ctaBody')}
        </p>
        <div className="mt-8">
          <Link to="/sign-up">
            <Button size="lg">{t('landing.heroPrimary')}</Button>
          </Link>
        </div>
      </div>
    </section>
  )
}

function LandingFooter() {
  const { t } = useI18n()
  return (
    <footer className="border-t border-cream/10 bg-basic py-10">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 text-center sm:flex-row sm:justify-between sm:text-left md:px-8">
        <div className="flex items-center gap-3">
          <img src="/logo-mark.png" alt="" className="h-7 w-auto" />
          <span className="text-base font-extrabold tracking-wide text-gold">Amulock</span>
        </div>
        <p className="text-sm text-cream/50">{t('landing.footerTagline')}</p>
        <Link
          to="/sign-in"
          className="text-sm font-semibold text-cream/70 transition hover:text-gold"
        >
          {t('landing.heroSecondary')}
        </Link>
      </div>
      <p className="mt-6 text-center text-xs text-cream/30">
        {t('landing.footerCopyright', { year: new Date().getFullYear() })}
      </p>
    </footer>
  )
}

// ---------------------------------------------------------------- page

export function LandingPage() {
  return (
    <div className="bg-cream">
      <LandingHeader />
      <main>
        <Hero />
        <HowItWorks />
        <Features />
        <ConsoleSnippet />
        <CtaBanner />
      </main>
      <LandingFooter />
    </div>
  )
}
