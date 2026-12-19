import { HttpError } from './http-error.ts';

export class ResourceNotFound extends HttpError {
  constructor(message: string) {
    super(404, message);
  }
}

export default ResourceNotFound;
