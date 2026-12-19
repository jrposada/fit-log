import { ApiResponse } from '@jrposada/api/api-response';
import { query } from '@jrposada/api/client/query';
import { useAuth } from '@jrposada/auth/client/use-auth';
import { TrainingPlansGetResponse } from '@jrposada/fit-log-shared/models/training-plans/training-plans-get';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';

import { getEnvVariable } from '../../infrastructure/get-env-variable';

function useTrainingPlans() {
  const apiBaseUrl = getEnvVariable('PUBLIC_API_BASE_URL');
  const { getToken, refreshToken, logout } = useAuth();

  return useQuery({
    queryKey: ['training-plans'],
    queryFn: query<TrainingPlansGetResponse['trainingPlans']>({
      defaultResponse: [],
      refreshToken,
      logout,
      fn: async () => {
        const response = await axios.get<ApiResponse<TrainingPlansGetResponse>>(
          `${apiBaseUrl}/training-plans`,
          {
            headers: {
              Authorization: `Bearer ${getToken()}`,
            },
          }
        );

        if (!response.data.success) {
          throw new Error('Api error');
        }

        return response.data.data.trainingPlans;
      },
    }),
  });
}

export { useTrainingPlans };
