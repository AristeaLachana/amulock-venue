/** Types mirroring the Amulock API (http://localhost:5000/docs). */

export type ContactType = 'phone' | 'email'
export type ClaimStatus = 'pending' | 'stored' | 'collected' | 'unclaimed'
export type ClaimSource = 'guest' | 'staff'
export type EventStatus = 'draft' | 'open' | 'closed'
export type SortBy = 'createdAt' | 'storedAt' | 'collectedAt'
export type SortOrder = 'asc' | 'desc'

export interface Position {
  id: string
  zone: string
  number: number
  /** e.g. "B-12", or just "12" for venues without zones. */
  label: string
  isActive: boolean
}

export interface Venue {
  id: string
  name: string
  /** Encode in the venue QR that guests scan. */
  venueToken: string
}

/** The API's placeholder name until the venue is first renamed. */
export const DEFAULT_VENUE_NAME = 'New venue'
/** Max length of Venue.name accepted by the API. */
export const VENUE_NAME_MAX_LENGTH = 120

export interface Event {
  id: string
  name: string
  startsAt: string
  /** Text shown to guests, e.g. a drinks offer. */
  offerText: string | null
  status: EventStatus
  createdAt: string
  openedAt: string | null
  closedAt: string | null
}

/** Query params for GET /api/v1/venue/events. */
export interface EventListParams {
  page: number
  pageSize: number
}

export interface Claim {
  id: string
  eventId: string
  status: ClaimStatus
  source: ClaimSource
  contactType: ContactType
  /** Masked; null once erased. */
  contactHint: string | null
  note: string | null
  position: Position | null
  createdAt: string
  storedAt: string | null
  collectedAt: string | null
}

/** Query params for GET /api/v1/venue/claims (query aliases are camelCase). */
export interface ClaimListParams {
  /** Omit to list claims across every event of the venue. */
  eventId?: string
  status?: ClaimStatus
  source?: ClaimSource
  page: number
  pageSize: number
  sortBy: SortBy
  sortOrder: SortOrder
}

export interface CreateEventInput {
  name: string
  startsAt: string
  offerText?: string | null
}

export interface UpdateEventInput {
  name?: string
  startsAt?: string
  /** Send null to clear. */
  offerText?: string | null
}

export interface CreatePositionsInput {
  zone: string
  fromNumber: number
  toNumber?: number
}

export interface CreateStaffClaimInput {
  contactType: ContactType
  contact: string
  note?: string | null
  /** Store it right away: at positionId if given, else the next free position. */
  store?: boolean
  /** Choosing a position implies storing. */
  positionId?: string | null
}

export interface SearchClaimsInput {
  contactType: ContactType
  contact: string
  /** Omit / null to search every event of the venue. */
  eventId?: string | null
}
