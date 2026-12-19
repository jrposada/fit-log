import { query } from '@jrposada/client-api/query';
import { useAuth } from '@jrposada/client-auth/use-auth';
import { ApiResponse } from '@jrposada/contract/api-response';
import { TrainingSessionsGetResponse } from '@jrposada/fit-log-shared/models/training-sessions/training-sessions-get';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';

import { getEnvVariable } from '../../infrastructure/get-env-variable';

function useTrainingSessionsActive() {
  const apiBaseUrl = getEnvVariable('PUBLIC_API_BASE_URL');
  const { getToken, refreshToken, logout } = useAuth();

  return useQuery<
    TrainingSessionsGetResponse['trainingSessions'][number] | null,
    Error
  >({
    queryKey: ['training-sessions', { active: true }],
    queryFn: query({
      defaultResponse: null,
      refreshToken,
      logout,
      fn: async () => {
        const params = new URLSearchParams();
        params.append('active', 'true');

        const url = `${apiBaseUrl}/training-sessions?${params.toString()}`;
        const response = await axios.get<
          ApiResponse<TrainingSessionsGetResponse>
        >(url, {
          headers: {
            Authorization: `Bearer ${getToken()}`,
          },
        });

        if (!response.data.success) {
          throw new Error('Api error');
        }

        return response.data.data.trainingSessions[0] ?? null;
      },
    }),
  });
}

export { useTrainingSessionsActive };
