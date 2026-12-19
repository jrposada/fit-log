import { ApiErrorCode } from '@jrposada/fit-log-shared/models/api-error-code';
import type { RelatedEntityRequired } from '@jrposada/fit-log-shared/models/errors/related-entity-required';
import { HttpError } from '@jrposada/http-server/errors/http-error';

export class RelatedEntityRequiredError extends HttpError {
  constructor(
    public readonly entity: string,
    public readonly forcible: boolean = true,
    message?: string
  ) {
    super(428, message ?? `Related entity required: ${entity}`, {
      code: ApiErrorCode.RelatedEntityRequired,
      entity,
      forcible,
    } satisfies RelatedEntityRequired);
  }
}

export default RelatedEntityRequiredError;
