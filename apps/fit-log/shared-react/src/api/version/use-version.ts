import { query } from '@jrposada/client-api/query';
import { ApiResponse } from '@jrposada/contract/api-response';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';

import { getEnvVariable } from '../../infrastructure/get-env-variable';

export function useVersion() {
  const apiBaseUrl = getEnvVariable('PUBLIC_API_BASE_URL');

  return useQuery({
    queryKey: ['version'],
    queryFn: query({
      defaultResponse: '',
      fn: async () => {
        const response = await axios.get<ApiResponse<string>>(
          `${apiBaseUrl}/version`
        );

        if (!response.data.success) {
          throw new Error('Api error');
        }

        return response.data.data;
      },
    }),
  });
}
