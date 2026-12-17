import { HttpErrorResponse } from '@angular/common/http';

/**
 * Status codes that mean the backend itself did not answer:
 * - `0`: the browser reached no server at all (for example without the dev proxy).
 * - `502`, `503`, `504`: a server in between (the dev proxy of `ng serve`, later a reverse proxy)
 *   could not reach the backend. The backend never sends these codes itself.
 */
const UNREACHABLE_STATUSES = [0, 502, 503, 504];

/**
 * Returns a message for the user from a failed request.
 *
 * The backend answers errors with a `ProblemDetail` body (RFC 9457) whose `detail` explains the
 * problem, so that text is shown when it exists.
 */
export function problemMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    const detail = (error.error as { detail?: unknown } | null)?.detail;
    if (typeof detail === 'string' && detail !== '') {
      return detail;
    }
    if (UNREACHABLE_STATUSES.includes(error.status)) {
      return 'The server cannot be reached. Check that the backend is running.';
    }
    return `The request failed (${error.status}).`;
  }
  return 'An unexpected error occurred.';
}

/** `true` if the request failed because the resource does not exist. */
export function isNotFound(error: unknown): boolean {
  return error instanceof HttpErrorResponse && error.status === 404;
}
