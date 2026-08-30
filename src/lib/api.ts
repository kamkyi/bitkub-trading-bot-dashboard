/**
 * HTTP client for the trading API.
 *
 * Authentication uses an HttpOnly session cookie, so no token is ever stored in
 * localStorage or held in JavaScript memory. Because the cookie is sent
 * automatically, every mutating request must echo the CSRF token from the
 * readable companion cookie — which only same-origin code can do.
 *
 * All requests are same-origin: nginx proxies /api to the backend in production
 * and Vite proxies it in development.
 */

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details: Record<string, unknown>

  constructor(status: number, code: string, message: string, details: Record<string, unknown> = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }

  /** Field-level validation messages, when the backend supplied them. */
  get fieldErrors(): { field: string; message: string }[] {
    const errors = this.details?.errors
    return Array.isArray(errors) ? (errors as { field: string; message: string }[]) : []
  }

  get isAuthError(): boolean {
    return this.status === 401
  }
}

const CSRF_COOKIE = 'bkb_csrf'
const CSRF_HEADER = 'X-CSRF-Token'

function readCsrfToken(): string | null {
  const match = document.cookie.split('; ').find((row) => row.startsWith(`${CSRF_COOKIE}=`))
  return match ? decodeURIComponent(match.slice(CSRF_COOKIE.length + 1)) : null
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
}

/** Broadcast on 401 so the app can drop to the sign-in screen from anywhere. */
export const UNAUTHORIZED_EVENT = 'bkb:unauthorized'

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const method = options.method ?? 'GET'
  const headers: Record<string, string> = { Accept: 'application/json' }

  if (options.body !== undefined) headers['Content-Type'] = 'application/json'

  if (method !== 'GET') {
    const token = readCsrfToken()
    if (token) headers[CSRF_HEADER] = token
  }

  const response = await fetch(`/api${path}`, {
    method,
    headers,
    credentials: 'same-origin',
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    signal: options.signal,
  })

  if (response.status === 204) return undefined as T

  const text = await response.text()
  let payload: unknown = null
  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = { message: text }
    }
  }

  if (!response.ok) {
    const body = (payload ?? {}) as {
      error?: string
      message?: string
      details?: Record<string, unknown>
    }
    if (response.status === 401) {
      window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT))
    }
    throw new ApiError(
      response.status,
      body.error ?? 'error',
      body.message ?? `Request failed with status ${response.status}`,
      body.details ?? {},
    )
  }

  return payload as T
}

export const api = {
  get: <T,>(path: string, signal?: AbortSignal) => request<T>(path, { method: 'GET', signal }),
  post: <T,>(path: string, body?: unknown) => request<T>(path, { method: 'POST', body }),
  put: <T,>(path: string, body?: unknown) => request<T>(path, { method: 'PUT', body }),
  del: <T,>(path: string) => request<T>(path, { method: 'DELETE' }),
}

/** Absolute URL for a file download served by the API. */
export function downloadUrl(path: string): string {
  return `/api${path}`
}
