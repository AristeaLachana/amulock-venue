/**
 * Fetch client for the Amulock API.
 *
 * - Attaches the Clerk session token as a Bearer token (set up by TokenBridge in App.tsx).
 * - Normalizes the API's error envelope {"error": "Code", "message": "..."} into ApiError,
 *   including FastAPI 422 validation payloads.
 */

export class ApiError extends Error {
  readonly code: string
  readonly status: number

  constructor(code: string, message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
  }

  /** True when the route itself does not exist (as opposed to a typed API error). */
  get isRouteNotFound(): boolean {
    return this.status === 404 && this.code === 'HttpError404'
  }
}

export function isApiError(value: unknown, code?: string): value is ApiError {
  return value instanceof ApiError && (code === undefined || value.code === code)
}

type TokenGetter = () => Promise<string | null>
let tokenGetter: TokenGetter = async () => null

/** Called once from the React tree to feed Clerk session tokens into requests. */
export function setTokenGetter(getter: TokenGetter): void {
  tokenGetter = getter
}

const BASE_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:5000').replace(/\/+$/, '')

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'
  body?: unknown
}

async function toApiError(response: Response): Promise<ApiError> {
  let code = `HttpError${response.status}`
  let message = response.statusText || 'Request failed'
  try {
    const data: unknown = await response.json()
    if (typeof data === 'object' && data !== null) {
      const record = data as Record<string, unknown>
      if (typeof record.error === 'string') {
        code = record.error
        message = typeof record.message === 'string' && record.message.length > 0 ? record.message : code
      } else if (Array.isArray(record.detail)) {
        code = 'ValidationError'
        const issues = record.detail
          .map((issue) =>
            typeof issue === 'object' && issue !== null && 'msg' in issue
              ? String((issue as { msg: unknown }).msg)
              : null,
          )
          .filter((msg): msg is string => msg !== null)
        message = issues.length > 0 ? issues.join(' · ') : 'Validation failed'
      } else if (typeof record.detail === 'string') {
        message = record.detail
      }
    }
  } catch {
    // Non-JSON body — keep the default message.
  }
  if (response.status === 401) {
    message = 'Your sign-in session expired. Refresh the page and sign in again.'
  }
  if (response.status === 404 && code === 'HttpError404') {
    message = 'Endpoint not found'
  }
  return new ApiError(code, message, response.status)
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {}
  if (options.body !== undefined) headers['content-type'] = 'application/json'

  const token = await tokenGetter()
  if (token) headers['authorization'] = `Bearer ${token}`

  let response: Response
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    })
  } catch {
    throw new ApiError('NetworkError', `Cannot reach the Amulock API at ${BASE_URL}. Is the backend running?`, 0)
  }

  if (!response.ok) throw await toApiError(response)
  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

export const http = {
  get<T>(path: string): Promise<T> {
    return request<T>(path, { method: 'GET' })
  },
  post<T>(path: string, body?: unknown): Promise<T> {
    return request<T>(path, { method: 'POST', body })
  },
  patch<T>(path: string, body?: unknown): Promise<T> {
    return request<T>(path, { method: 'PATCH', body })
  },
  delete<T>(path: string): Promise<T> {
    return request<T>(path, { method: 'DELETE' })
  },
}
