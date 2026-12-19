/**
 * An error the API turns into a response with `status`, and `data` as the
 * response body's `data`. Extend it for errors with their own status code.
 */
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly data?: unknown
  ) {
    super(message);
  }
}

export default HttpError;
