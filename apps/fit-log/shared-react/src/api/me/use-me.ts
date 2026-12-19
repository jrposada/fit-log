import { query } from '@jrposada/client-api/query';
import { useAuth } from '@jrposada/client-auth/use-auth';
import { ApiResponse } from '@jrposada/contract/api-response';
import { MeResponse } from '@jrposada/fit-log-shared/models/auth/me';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';

import { getEnvVariable } from '../../infrastructure/get-env-variable';

function useMe() {
  const apiBaseUrl = getEnvVariable('PUBLIC_API_BASE_URL');
  const { getToken, refreshToken, logout, isAuthenticated } = useAuth();

  return useQuery({
    queryKey: ['me'],
    enabled: isAuthenticated,
    queryFn: query<MeResponse | undefined>({
      defaultResponse: undefined,
      refreshToken,
      logout,

      fn: async () => {
        const response = await axios.get<ApiResponse<MeResponse>>(
          `${apiBaseUrl}/me`,
          {
            headers: {
              Authorization: `Bearer ${getToken()}`,
            },
          }
        );

        if (!response.data.success) {
          throw new Error('Api error');
        }

        return response.data.data;
      },
    }),
  });
}

export { useMe };
