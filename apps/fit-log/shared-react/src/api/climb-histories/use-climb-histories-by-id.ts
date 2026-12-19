import { query } from '@jrposada/client-api/query';
import { useAuth } from '@jrposada/client-auth/use-auth';
import { ApiResponse } from '@jrposada/contract/api-response';
import { ClimbHistoriesGetByIdResponse } from '@jrposada/fit-log-shared/models/climb-histories/climb-histories-get-by-id';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';

import { getEnvVariable } from '../../infrastructure/get-env-variable';

type UseClimbHistoriesById = {
  id: string | undefined;
};

function useClimbHistoriesById({ id }: UseClimbHistoriesById) {
  const apiBaseUrl = getEnvVariable('PUBLIC_API_BASE_URL');
  const { getToken, refreshToken, logout } = useAuth();

  return useQuery({
    queryKey: ['climb-histories', { id }],
    queryFn: query({
      refreshToken,
      logout,
      fn: async () => {
        const response = await axios.get<
          ApiResponse<ClimbHistoriesGetByIdResponse>
        >(`${apiBaseUrl}/climb-histories/${encodeURIComponent(id!)}`, {
          headers: {
            Authorization: `Bearer ${getToken()}`,
          },
        });

        if (!response.data.success) {
          throw new Error('Api error');
        }

        return response.data.data.climbHistory;
      },
    }),
    enabled: !!id,
  });
}

export { useClimbHistoriesById };
