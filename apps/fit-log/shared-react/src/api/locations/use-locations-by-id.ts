import { query } from '@jrposada/client-api/query';
import { useAuth } from '@jrposada/client-auth/use-auth';
import { ApiResponse } from '@jrposada/contract/api-response';
import { LocationsGetByIdResponse } from '@jrposada/fit-log-shared/models/locations/locations-get-by-id';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';

import { getEnvVariable } from '../../infrastructure/get-env-variable';

type UseLocationsById = {
  id: string | undefined;
};

function useLocationsById({ id }: UseLocationsById) {
  const apiBaseUrl = getEnvVariable('PUBLIC_API_BASE_URL');
  const { getToken, refreshToken, logout } = useAuth();

  return useQuery({
    queryKey: ['locations', { id }],
    queryFn: query({
      refreshToken,
      logout,
      fn: async () => {
        const response = await axios.get<ApiResponse<LocationsGetByIdResponse>>(
          `${apiBaseUrl}/locations/${encodeURIComponent(id!)}`,
          {
            headers: {
              Authorization: `Bearer ${getToken()}`,
            },
          }
        );

        if (!response.data.success) {
          throw new Error('Api error');
        }

        return response.data.data.location;
      },
    }),
    enabled: !!id,
  });
}

export { useLocationsById };
