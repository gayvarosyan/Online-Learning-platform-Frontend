import { HttpErrorResponse } from '@angular/common/http';
import { ApiError } from './models';

export function extractErrorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return 'Cannot reach the server. Please check your connection and try again.';
    }
    const body = error.error as ApiError | undefined;
    if (body?.validationErrors) {
      return Object.entries(body.validationErrors)
        .map(([field, message]) => `${field}: ${message}`)
        .join(', ');
    }
    if (error.status >= 500) {
      return 'Something went wrong on our side. Please try again in a moment.';
    }
    if (body?.message) {
      return body.message;
    }
    return 'Your request could not be completed. Please try again.';
  }
  return 'An unexpected error occurred.';
}
