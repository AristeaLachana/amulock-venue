import { CalendarDays, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { isApiError } from '../api/client'
import { useCloseEvent, useEvents, useOpenEvent } from '../api/queries'
import type { Event } from '../api/types'
import { EventFormModal } from '../components/EventFormModal'
import { Button, Card, ConfirmDialog, EmptyState, ErrorBanner, EventStatusBadge, LoadingPanel, PageHeader, SuccessBanner } from '../components/ui'
import { useI18n, type TFunction } from '../i18n'
import { formatDateTime, useFlash } from '../utils'

function openEventErrorText(error: unknown, t: TFunction): string {
  if (isApiError(error, 'EventAlreadyOpenError')) return t('err.eventAlreadyOpen')
  if (isApiError(error, 'EventWrongStateError')) return t('err.eventWrongState')
  return isApiError(error) ? error.message : t('err.openEvent')
}

export function EventsPage() {
  const events = useEvents()
  const openEvent = useOpenEvent()
  const closeEvent = useCloseEvent()
  const { t } = useI18n()

  const [createOpen, setCreateOpen] = useState(false)
  const [editEvent, setEditEvent] = useState<Event | null>(null)
  const [closeTarget, setCloseTarget] = useState<Event | null>(null)
  const [flash, setFlash] = useFlash()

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

      {flash ? <SuccessBanner message={flash} /> : null}
      {openEvent.isError ? <ErrorBanner message={openEventErrorText(openEvent.error, t)} /> : null}
      {closeEvent.isError ? (
        <ErrorBanner message={isApiError(closeEvent.error) ? closeEvent.error.message : t('err.closeEvent')} />
      ) : null}

      {events.isLoading ? (
        <LoadingPanel label={t('events.loadingEvents')} />
      ) : events.isError ? (
        <ErrorBanner message={isApiError(events.error) ? events.error.message : t('err.loadEvents')} />
      ) : (events.data ?? []).length === 0 ? (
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
          {(events.data ?? []).map((event) => (
            <div key={event.id} className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
              <Link to={`/events/${event.id}`} className="group flex min-w-0 flex-1 items-center gap-3">
                <EventStatusBadge status={event.status} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-basic/90 group-hover:underline group-hover:decoration-gold">{event.name}</p>
                  <p className="text-xs text-basic/45">{t('events.starts', { when: formatDateTime(event.startsAt) })}</p>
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

      <EventFormModal open={createOpen} onClose={() => setCreateOpen(false)} event={null} />
      <EventFormModal open={Boolean(editEvent)} onClose={() => setEditEvent(null)} event={editEvent} />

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
      />
    </div>
  )
}
