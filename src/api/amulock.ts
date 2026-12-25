import { http } from './client'
import type {
  Claim,
  ClaimListParams,
  CreateEventInput,
  CreatePositionsInput,
  CreateStaffClaimInput,
  Event,
  EventListParams,
  Position,
  SearchClaimsInput,
  UpdateEventInput,
  Venue,
} from './types'

// Token boundaries: don't match inside a longer token-like run, so a prefix
// of a longer token can never be extracted by mistake.
const TOKEN_REGEX = /(?<![A-Za-z0-9_-])[vc]_[A-Za-z0-9_-]{22}(?![A-Za-z0-9_-])/

/**
 * Pull an Amulock token (guest claim QR or venue QR) out of raw scanned or typed text.
 * Handles both bare tokens and URLs that embed one.
 */
export function extractToken(text: string): string | null {
  const match = text.trim().match(TOKEN_REGEX)
  return match ? match[0] ?? null : null
}

/** Page size {@link fetchAllPages} always requests — a shorter response page is the last one. */
export const FETCH_ALL_PAGE_SIZE = 100

/** Build a query string from the defined entries; the API's query aliases are camelCase. */
function buildQuery(params: object): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) search.set(key, String(value))
  }
  const query = search.toString()
  return query ? `?${query}` : ''
}

/**
 * Fetch every page of a paginated list endpoint. The API returns a plain array with
 * no total, so a short page is the only "last page" signal; maxPages caps the worst case.
 */
export async function fetchAllPages<T>(fetchPage: (page: number) => Promise<T[]>, maxPages = 10): Promise<T[]> {
  const all: T[] = []
  for (let page = 1; page <= maxPages; page += 1) {
    const items = await fetchPage(page)
    all.push(...items)
    if (items.length < FETCH_ALL_PAGE_SIZE) break
  }
  return all
}

export const api = {
  // Venue
  getVenueMe: () => http.get<Venue>('/api/v1/venue/me'),
  updateVenueName: (name: string) => http.patch<Venue>('/api/v1/venue/me', { name }),

  // Events
  listEvents: (params: EventListParams) => http.get<Event[]>(`/api/v1/venue/events${buildQuery(params)}`),
  createEvent: (input: CreateEventInput) => http.post<Event>('/api/v1/venue/events', input),
  getCurrentEvent: () => http.get<Event>('/api/v1/venue/events/current'),
  getEvent: (eventId: string) => http.get<Event>(`/api/v1/venue/events/${eventId}`),
  updateEvent: (eventId: string, input: UpdateEventInput) => http.patch<Event>(`/api/v1/venue/events/${eventId}`, input),
  openEvent: (eventId: string) => http.post<Event>(`/api/v1/venue/events/${eventId}/open`),
  closeEvent: (eventId: string) => http.post<Event>(`/api/v1/venue/events/${eventId}/close`),
  /** Deletes a draft, or a closed event that holds no claims. Returns 204. */
  deleteEvent: (eventId: string) => http.delete<void>(`/api/v1/venue/events/${eventId}`),

  // Positions
  listPositions: () => http.get<Position[]>('/api/v1/venue/positions'),
  createPositions: (input: CreatePositionsInput) => http.post<Position[]>('/api/v1/venue/positions', input),
  updatePosition: (positionId: string, isActive: boolean) =>
    http.patch<Position>(`/api/v1/venue/positions/${positionId}`, { isActive }),

  // Claims
  listClaims: (params: ClaimListParams) => http.get<Claim[]>(`/api/v1/venue/claims${buildQuery(params)}`),
  createStaffClaim: (input: CreateStaffClaimInput) => http.post<Claim>('/api/v1/venue/claims', input),
  searchClaims: (input: SearchClaimsInput) => http.post<Claim[]>('/api/v1/venue/claims/search', input),
  /** The claim behind a scanned guest QR. */
  getClaimByToken: (guestToken: string) => http.get<Claim>(`/api/v1/venue/claims/by-token/${encodeURIComponent(guestToken)}`),
  getClaim: (claimId: string) => http.get<Claim>(`/api/v1/venue/claims/${claimId}`),
  /** Drop-off: pending → stored, at the chosen position or the next free one. */
  storeClaim: (claimId: string, positionId?: string | null) =>
    http.post<Claim>(`/api/v1/venue/claims/${claimId}/store`, { positionId: positionId ?? null }),
  /** Pickup: stored or unclaimed → collected. */
  collectClaim: (claimId: string) => http.post<Claim>(`/api/v1/venue/claims/${claimId}/collect`),
  /**
   * Move a stored claim to another free position.
   * NOTE: this endpoint still needs to be added to the backend —
   * the contract is documented in docs/move-endpoint.md.
   */
  moveClaim: (claimId: string, positionId: string) =>
    http.post<Claim>(`/api/v1/venue/claims/${claimId}/move`, { positionId }),
}
