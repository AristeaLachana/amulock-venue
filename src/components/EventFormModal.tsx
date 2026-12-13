import { useEffect, useState, type FormEvent } from 'react'
import { isApiError } from '../api/client'
import { useCreateEvent, useUpdateEvent } from '../api/queries'
import type { Event } from '../api/types'
import { useI18n } from '../i18n'
import { fromDatetimeLocal, toDatetimeLocal } from '../utils'
import { Button, ErrorBanner, Field, Input, Modal, Textarea } from './ui'

interface EventFormModalProps {
  open: boolean
  onClose: () => void
  /** Pass null to create a new event. */
  event: Event | null
}

/** Create or edit an event (name, start time, guest-facing offer text). */
export function EventFormModal({ open, onClose, event }: EventFormModalProps) {
  const create = useCreateEvent()
  const update = useUpdateEvent()
  const { t } = useI18n()
  const [name, setName] = useState('')
  const [startsAt, setStartsAt] = useState('')
  const [offerText, setOfferText] = useState('')
  const [nameError, setNameError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setName(event?.name ?? '')
    setStartsAt(event ? toDatetimeLocal(new Date(event.startsAt)) : toDatetimeLocal())
    setOfferText(event?.offerText ?? '')
    setNameError(null)
    create.reset()
    update.reset()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset form when the dialog opens
  }, [open, event])

  const busy = create.isPending || update.isPending
  const mutationError = create.isError ? create.error : update.isError ? update.error : null

  function eventErrorText(error: unknown): string {
    if (!isApiError(error)) return t('claimErrors.fallback')
    if (error.code === 'EventWrongStateError') return t('err.eventClosedEdit')
    if (error.code === 'ValidationError') return error.message
    return error.message
  }

  function handleClose() {
    create.reset()
    update.reset()
    onClose()
  }

  function handleSubmit(formEvent: FormEvent) {
    formEvent.preventDefault()
    const trimmedName = name.trim()
    if (trimmedName.length < 1 || trimmedName.length > 120) {
      setNameError(t('eventForm.nameError'))
      return
    }
    setNameError(null)
    const input = {
      name: trimmedName,
      startsAt: fromDatetimeLocal(startsAt),
      offerText: offerText.trim() || null,
    }
    if (event) {
      update.mutate({ eventId: event.id, input }, { onSuccess: handleClose })
    } else {
      create.mutate(input, { onSuccess: handleClose })
    }
  }

  return (
    <Modal open={open} onClose={handleClose} title={event ? t('eventForm.editTitle') : t('eventForm.newTitle')}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label={t('eventForm.name')} error={nameError}>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('eventForm.namePlaceholder')}
            maxLength={120}
            autoFocus
          />
        </Field>
        <Field label={t('eventForm.startsAt')} hint={t('eventForm.startsAtHint')}>
          <Input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
        </Field>
        <Field label={t('eventForm.offerText')} hint={t('eventForm.offerHint')}>
          <Textarea
            value={offerText}
            onChange={(e) => setOfferText(e.target.value)}
            maxLength={500}
            placeholder={t('eventForm.offerPlaceholder')}
          />
        </Field>
        {mutationError ? <ErrorBanner message={eventErrorText(mutationError)} /> : null}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={handleClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" loading={busy}>
            {event ? t('eventForm.saveChanges') : t('events.createEvent')}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
