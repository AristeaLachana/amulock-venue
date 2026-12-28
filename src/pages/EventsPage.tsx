import { CalendarDays, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { isApiError } from '../api/client'
import { useCloseEvent, useDeleteEvent, useEvents, useOpenEvent } from '../api/queries'
import type { Event } from '../api/types'
import { EventFormModal } from '../components/EventFormModal'
import { Button, Card, ConfirmDialog, EmptyState, ErrorBanner, EventStatusBadge, PageHeader, SuccessBanner } from '../components/ui'
import { useI18n } from '../i18n'
import { deleteEventErrorText, openEventErrorText } from '../messages'
import { formatDateTime, useFlash } from '../utils'

// Interim scale guard: the query still fetches every event; only the rendered list is
// capped — a "Show all" button reveals the rest.
const RENDER_CAP = 50

/** Layout-matched stand-in for the events list while it loads — pulsing rows
 *  instead of a spinner, so the list never pops in unannounced. */
function EventListSkeleton() {
  return (
    <Card className="divide-y divide-basic/10">
      {Array.from({ length: 4 }, (_, index) => (
        <div
          key={index}
          aria-hidden
          className="flex animate-pulse flex-wrap items-center justify-between gap-3 p-4 sm:p-5"
        >
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="h-6 w-20 shrink-0 rounded-full bg-basic/10" />
            <div className="min-w-0">
              <div className="h-4 w-40 max-w-full rounded bg-basic/10" />
              <div className="mt-1 h-3 w-28 rounded bg-basic/10" />
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <div className="h-9 w-20 rounded-control bg-basic/10" />
            <div className="h-9 w-16 rounded-control bg-basic/10" />
          </div>
        </div>
      ))}
    </Card>
  )
}

export function EventsPage() {
  const events = useEvents()
  const openEvent = useOpenEvent()
  const closeEvent = useCloseEvent()
  const deleteEvent = useDeleteEvent()
  const { t } = useI18n()

  const [createOpen, setCreateOpen] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const [editEvent, setEditEvent] = useState<Event | null>(null)
  const [closeTarget, setCloseTarget] = useState<Event | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Event | null>(null)
  const [flash, setFlash] = useFlash()

  const allEvents = events.data ?? []
  const visibleEvents = showAll ? allEvents : allEvents.slice(0, RENDER_CAP)
  const hiddenEvents = allEvents.length - visibleEvents.length

  // A delete from the detail page lands here with its confirmation in router state. Show it
  // once and drop it from history, so a later Back doesn't replay it.
  const location = useLocation()
  const navigate = useNavigate()
  const incomingFlash = (location.state as { flash?: string } | null)?.flash ?? null
  useEffect(() => {
    if (!incomingFlash) return
    setFlash(incomingFlash)
    navigate(location.pathname, { replace: true, state: null })
  }, [incomingFlash, location.pathname, navigate, setFlash])

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('events.title')}
        description={t('events.description')}
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="size-4" />
            {t('events.newEvent')}
          </Button>
        }
      />

      {flash ? <SuccessBanner message={flash} onDismiss={() => setFlash(null)} /> : null}
      {openEvent.isError ? <ErrorBanner message={openEventErrorText(openEvent.error, t)} /> : null}

      {events.isLoading ? (
        <EventListSkeleton />
      ) : events.isError ? (
        <ErrorBanner message={isApiError(events.error) ? events.error.message : t('err.loadEvents')} />
      ) : allEvents.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title={t('events.noEventsTitle')}
          description={t('events.noEventsBody')}
          action={
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="size-4" />
              {t('events.createEvent')}
            </Button>
          }
        />
      ) : (
        <Card className="divide-y divide-basic/10">
          {visibleEvents.map((event) => (
            <div key={event.id} className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
              <Link to={`/events/${event.id}`} className="group flex min-w-0 flex-1 items-center gap-3">
                <EventStatusBadge status={event.status} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-basic/90 group-hover:underline group-hover:decoration-gold">{event.name}</p>
                  <p className="text-xs text-basic/60">{t('events.starts', { when: formatDateTime(event.startsAt) })}</p>
                </div>
              </Link>
              <div className="flex flex-wrap gap-2">
                {event.status === 'draft' ? (
                  <>
                    <Button
                      size="sm"
                      loading={openEvent.isPending && openEvent.variables === event.id}
                      onClick={() =>
                        openEvent.mutate(event.id, {
                          onSuccess: () => setFlash(t('flash.eventLiveNamed', { name: event.name })),
                        })
                      }
                    >
                      {t('events.open')}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setEditEvent(event)}>
                      {t('common.edit')}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setDeleteTarget(event)}>
                      {t('events.delete')}
                    </Button>
                  </>
                ) : event.status === 'open' ? (
                  <>
                    <Button size="sm" variant="danger" onClick={() => setCloseTarget(event)}>
                      {t('events.close')}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setEditEvent(event)}>
                      {t('common.edit')}
                    </Button>
                  </>
                ) : null}
                <Link to={`/events/${event.id}`}>
                  <Button size="sm" variant="ghost">
                    {t('common.view')}
                  </Button>
                </Link>
              </div>
            </div>
          ))}
        </Card>
      )}

      {hiddenEvents > 0 ? (
        <div className="flex justify-center">
          <Button variant="outline" onClick={() => setShowAll(true)}>
            {t('common.showAll', { n: allEvents.length })}
          </Button>
        </div>
      ) : null}

      {/* One modal serves both create (event=null) and edit (event set). */}
      <EventFormModal
        open={createOpen || Boolean(editEvent)}
        onClose={() => {
          setCreateOpen(false)
          setEditEvent(null)
        }}
        event={editEvent}
      />

      <ConfirmDialog
        open={Boolean(closeTarget)}
        onClose={() => setCloseTarget(null)}
        onConfirm={() => {
          const target = closeTarget
          if (!target) return
          closeEvent.mutate(target.id, {
            onSuccess: () => {
              setCloseTarget(null)
              setFlash(t('flash.eventClosedNamed', { name: target.name }))
            },
          })
        }}
        busy={closeEvent.isPending}
        danger
        title={t('confirm.closeTitle')}
        message={t('confirm.closeMessage')}
        confirmLabel={t('confirm.closeButton')}
        error={closeEvent.isError ? (isApiError(closeEvent.error) ? closeEvent.error.message : t('err.closeEvent')) : null}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          setDeleteTarget(null)
          deleteEvent.reset()
        }}
        onConfirm={() => {
          const target = deleteTarget
          if (!target) return
          deleteEvent.mutate(target.id, {
            onSuccess: () => {
              setDeleteTarget(null)
              setFlash(t('flash.eventDeletedNamed', { name: target.name }))
            },
          })
        }}
        busy={deleteEvent.isPending}
        danger
        title={t('confirm.deleteEventTitle')}
        message={t('confirm.deleteEventDraft', { name: deleteTarget?.name ?? '' })}
        confirmLabel={t('confirm.deleteButton')}
        error={deleteEvent.isError ? deleteEventErrorText(deleteEvent.error, t) : null}
      />
    </div>
  )
}
