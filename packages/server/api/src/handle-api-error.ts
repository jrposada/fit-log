import type { ApiResponse } from '@jrposada/contract/api-response';
import Logger from '@jrposada/server-logger/logger';
import type { Response } from 'express';

import { HttpError } from './errors/http-error.ts';

export function handleApiError<TError = unknown>(error: TError, res: Response) {
  Logger.error('API Error:', error);

  let status = 500;
  const body: ApiResponse<unknown> = {
    data: undefined,
    success: false,
  };

  if (error instanceof HttpError) {
    status = error.status;
    body.data = error.data;
  }

  res.status(status).json(body);
}
