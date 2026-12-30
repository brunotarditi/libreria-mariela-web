import { HttpErrorResponse } from '@angular/common/http';

type ErrorRecord = Record<string, unknown>;

export function extractApiError(err: unknown, fallback: string): string {
  if (typeof err === 'string') {
    return err;
  }

  if (!(err instanceof HttpErrorResponse) && !isErrorRecord(err)) {
    return fallback;
  }

  const responseError = (err as { error?: unknown }).error;
  if (typeof responseError === 'string') {
    return responseError;
  }

  if (isErrorRecord(responseError)) {
    if (typeof responseError['error'] === 'string') {
      return responseError['error'];
    }
    if (typeof responseError['message'] === 'string') {
      return responseError['message'];
    }
  }

  return fallback;
}

function isErrorRecord(value: unknown): value is ErrorRecord {
  return typeof value === 'object' && value !== null;
}
