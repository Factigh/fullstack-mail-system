import { HttpErrorResponse } from '@angular/common/http';
import { problemMessage } from './http-errors';

describe('problemMessage', () => {
  const unreachable = 'The server cannot be reached. Check that the backend is running.';

  it('shows the detail of a ProblemDetail response', () => {
    const error = new HttpErrorResponse({ status: 409, error: { detail: 'The email was already sent.' } });
    expect(problemMessage(error)).toBe('The email was already sent.');
  });

  it('reports an unreachable backend when the dev proxy answers 502', () => {
    expect(problemMessage(new HttpErrorResponse({ status: 502, error: '' }))).toBe(unreachable);
  });

  it('reports an unreachable backend when no server answers', () => {
    expect(problemMessage(new HttpErrorResponse({ status: 0 }))).toBe(unreachable);
  });

  it('shows the status code when the response has no detail', () => {
    expect(problemMessage(new HttpErrorResponse({ status: 500, error: null }))).toBe('The request failed (500).');
  });
});
