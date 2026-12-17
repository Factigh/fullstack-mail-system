import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideDefaultClient } from '../api';

/**
 * Providers for component tests: a router and an HTTP client whose requests are caught by
 * Angular's testing backend instead of being sent.
 */
export const testProviders = [
  provideRouter([{ path: '**', children: [] }]),
  provideHttpClient(withInterceptorsFromDi()),
  provideHttpClientTesting(),
  provideDefaultClient({ basePath: '' }),
];
