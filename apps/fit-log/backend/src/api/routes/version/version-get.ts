import { toRequestHandler } from '@jrposada/backend-core/api/to-request-handler';

import pkg from '../../../../package.json' with { type: 'json' };

const handler = toRequestHandler(async () => {
  const version = pkg.version;

  return {
    statusCode: 200,
    body: { success: true, data: version },
  };
});

export { handler };
