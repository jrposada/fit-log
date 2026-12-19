import type {
  SectorsDeleteParams,
  SectorsDeleteResponse,
} from '@jrposada/fit-log-shared/models/sectors/sectors-delete';
import { assert } from '@jrposada/fit-log-shared/utils/assert';
import { toRequestHandler } from '@jrposada/http-server/to-request-handler';

import { deleteSector } from '../../../services/sector.ts';

const handler = toRequestHandler<SectorsDeleteResponse, SectorsDeleteParams>(
  async (request) => {
    assert(request.user, { msg: 'Unauthorized' });

    const { id } = request.params;

    await deleteSector(request.user, id);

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
