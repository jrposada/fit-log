import { HttpError } from './http-error.ts';

export class ValidationError extends HttpError {
  constructor(message: string) {
    super(400, message);
  }
}

export default ValidationError;
