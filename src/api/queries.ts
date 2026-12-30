import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import { api, fetchAllPages, FETCH_ALL_PAGE_SIZE } from './amulock'
import { isApiError } from './client'
import type { Claim, ClaimListParams, CreateEventInput, CreatePositionsInput, CreateStaffClaimInput, UpdateEventInput, Venue } from './types'

export function useVenue() {
  return useQuery({
    queryKey: ['venue'],
    queryFn: async () => {
      try {
        return await api.getVenueMe()
      } catch (error) {
        // Venue is provisioned by the Clerk user.created webhook; it may not exist yet.
        if (isApiError(error) && error.status === 404) return null
        throw error
      }
    },
  })
}

export function useEvents() {
  return useQuery({
    queryKey: ['events'],
    // Every event, not just the first page — pickup resolves labels for claims of any event.
    queryFn: () => fetchAllPages((page) => api.listEvents({ page, pageSize: FETCH_ALL_PAGE_SIZE })),
  })
}

export function useEvent(eventId: string | undefined, pollMs?: number) {
  return useQuery({
    queryKey: ['event', eventId],
    queryFn: () => api.getEvent(eventId as string),
    enabled: Boolean(eventId),
    refetchInterval: pollMs,
  })
}

/** The open event, or null when the cloakroom is closed. */
export function useCurrentEvent(pollMs = 12000) {
  return useQuery({
    queryKey: ['currentEvent'],
    queryFn: async () => {
      try {
        return await api.getCurrentEvent()
      } catch (error) {
        if (isApiError(error, 'EventNotOpenError')) return null
        throw error
      }
    },
    refetchInterval: pollMs,
  })
}

export function usePositions(pollMs?: number) {
  return useQuery({ queryKey: ['positions'], queryFn: () => api.listPositions(), refetchInterval: pollMs })
}

/** One page of claims — see {@link useAllClaims} for the complete set. */
export function useClaims(params: ClaimListParams, pollMs?: number) {
  return useQuery({
    queryKey: ['claims', params],
    queryFn: () => api.listClaims(params),
    refetchInterval: pollMs,
  })
}

/** Filter and order of a claims list, without the paging fields. */
type ClaimListFilter = Omit<ClaimListParams, 'page' | 'pageSize'>

/**
 * Every claim matching the filter, fetching all pages. The API returns a plain array
 * with no total, so a short page is the only "last page" signal — a single page would
 * silently truncate occupancy, queues and counts.
 */
export function useAllClaims(filter: ClaimListFilter, opts?: { pollMs?: number; enabled?: boolean }) {
  // Keyed like a page-1 query of the full page size so it lives in the same ['claims']
  // family and is invalidated/removed together with the rest.
  const params: ClaimListParams = { ...filter, page: 1, pageSize: FETCH_ALL_PAGE_SIZE }
  return useQuery({
    queryKey: ['claims', params],
    queryFn: () => fetchAllPages((page) => api.listClaims({ ...params, page })),
    enabled: opts?.enabled ?? true,
    refetchInterval: opts?.pollMs,
  })
}

/** Map of positionId → the stored claim occupying it, for one event. */
export function buildOccupancyMap(claims: Claim[] | undefined): Map<string, Claim> {
  const map = new Map<string, Claim>()
  for (const claim of claims ?? []) {
    if (claim.status === 'stored' && claim.position) map.set(claim.position.id, claim)
  }
  return map
}

/** Positions + live occupancy of an event, for the counter screens. */
export function useOccupancy(eventId: string | null | undefined, pollMs = 5000) {
  const positions = usePositions(pollMs)
  // Every stored claim of the event, all pages: a truncated page would make occupied
  // positions look free.
  const claims = useAllClaims(
    { eventId: eventId ?? undefined, status: 'stored', sortBy: 'createdAt', sortOrder: 'asc' },
    { enabled: Boolean(eventId), pollMs },
  )
  const occupiedBy = useMemo(() => buildOccupancyMap(claims.data), [claims.data])
  const freePositions = useMemo(
    () => (positions.data ?? []).filter((position) => position.isActive && !occupiedBy.has(position.id)),
    [positions.data, occupiedBy],
  )
  return { positions, claims, occupiedBy, freePositions }
}

function useInvalidations() {
  const queryClient = useQueryClient()
  return {
    invalidateVenue: () => queryClient.invalidateQueries({ queryKey: ['venue'] }),
    invalidateEvents: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] })
      queryClient.invalidateQueries({ queryKey: ['event'] })
      queryClient.invalidateQueries({ queryKey: ['currentEvent'] })
    },
    invalidateClaims: () => queryClient.invalidateQueries({ queryKey: ['claims'] }),
    invalidatePositions: () => queryClient.invalidateQueries({ queryKey: ['positions'] }),
  }
}

export function useUpdateVenueName() {
  const queryClient = useQueryClient()
  const { invalidateVenue } = useInvalidations()
  return useMutation({
    mutationFn: (name: string) => api.updateVenueName(name),
    // Optimistic: every rename surface (account details row, QR poster,
    // dashboard greeting) shows the new name immediately; rolled back on error.
    onMutate: async (name) => {
      await queryClient.cancelQueries({ queryKey: ['venue'] })
      const previous = queryClient.getQueryData<Venue | null>(['venue'])
      if (previous) queryClient.setQueryData<Venue | null>(['venue'], { ...previous, name })
      return { previous }
    },
    onError: (_error, _name, context) => {
      if (context?.previous) queryClient.setQueryData<Venue | null>(['venue'], context.previous)
    },
    // Server value wins once the round-trip settles (and re-fetches after an error).
    onSettled: invalidateVenue,
  })
}

export function useCreateEvent() {
  const { invalidateEvents } = useInvalidations()
  return useMutation({ mutationFn: (input: CreateEventInput) => api.createEvent(input), onSuccess: invalidateEvents })
}

export function useUpdateEvent() {
  const { invalidateEvents } = useInvalidations()
  return useMutation({
    mutationFn: ({ eventId, input }: { eventId: string; input: UpdateEventInput }) => api.updateEvent(eventId, input),
    onSuccess: invalidateEvents,
  })
}

export function useOpenEvent() {
  const { invalidateEvents } = useInvalidations()
  return useMutation({ mutationFn: (eventId: string) => api.openEvent(eventId), onSuccess: invalidateEvents })
}

export function useCloseEvent() {
  const { invalidateEvents, invalidateClaims } = useInvalidations()
  return useMutation({
    mutationFn: (eventId: string) => api.closeEvent(eventId),
    onSuccess: () => {
      invalidateEvents()
      invalidateClaims()
    },
  })
}

export function useDeleteEvent() {
  const queryClient = useQueryClient()
  const { invalidateEvents } = useInvalidations()
  return useMutation({
    mutationFn: (eventId: string) => api.deleteEvent(eventId),
    onSuccess: (_deleted, eventId) => {
      // Gone for good: drop its cached detail and claims instead of refetching a 404
      // when the browser's Back button lands on the dead URL.
      queryClient.removeQueries({ queryKey: ['event', eventId] })
      // Claims queries key on a params object, so match the event inside it.
      queryClient.removeQueries({
        predicate: (query) => {
          const [scope, params] = query.queryKey as [string, ClaimListParams | undefined]
          return scope === 'claims' && params?.eventId === eventId
        },
      })
      invalidateEvents()
    },
  })
}

export function useCreatePositions() {
  const { invalidatePositions } = useInvalidations()
  return useMutation({
    mutationFn: (input: CreatePositionsInput) => api.createPositions(input),
    onSuccess: invalidatePositions,
  })
}

export function useUpdatePosition() {
  const { invalidatePositions } = useInvalidations()
  return useMutation({
    mutationFn: ({ positionId, isActive }: { positionId: string; isActive: boolean }) =>
      api.updatePosition(positionId, isActive),
    onSuccess: invalidatePositions,
  })
}

export function useCreateStaffClaim() {
  const { invalidateClaims } = useInvalidations()
  return useMutation({ mutationFn: (input: CreateStaffClaimInput) => api.createStaffClaim(input), onSuccess: invalidateClaims })
}

export function useStoreClaim() {
  const { invalidateClaims } = useInvalidations()
  return useMutation({
    mutationFn: ({ claimId, positionId }: { claimId: string; positionId?: string | null }) =>
      api.storeClaim(claimId, positionId),
    onSuccess: invalidateClaims,
  })
}

export function useCollectClaim() {
  const { invalidateClaims } = useInvalidations()
  return useMutation({ mutationFn: (claimId: string) => api.collectClaim(claimId), onSuccess: invalidateClaims })
}

export function useMoveClaim() {
  const { invalidateClaims } = useInvalidations()
  return useMutation({
    mutationFn: ({ claimId, positionId }: { claimId: string; positionId: string }) => api.moveClaim(claimId, positionId),
    onSuccess: invalidateClaims,
  })
}
