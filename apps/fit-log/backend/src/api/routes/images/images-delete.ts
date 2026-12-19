import { toRequestHandler } from '@jrposada/backend-core/api/to-request-handler';
import type {
  ImagesDeleteParams,
  ImagesDeleteResponse,
} from '@jrposada/fit-log-shared/models/images/images-delete';
import { assert } from '@jrposada/fit-log-shared/utils/assert';

import { deleteImage } from '../../../services/image.ts';

const handler = toRequestHandler<ImagesDeleteResponse, ImagesDeleteParams>(
  async (request) => {
    assert(request.user, { msg: 'Unauthorized' });

    const { id } = request.params;

    await deleteImage(request.user, id);

    return {
      statusCode: 200,
      body: {
        success: true,
        data: undefined,
      },
    };
  }
);

export { handler };
