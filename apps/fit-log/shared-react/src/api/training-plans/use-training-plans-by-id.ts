import { query } from '@jrposada/client-api/query';
import { useAuth } from '@jrposada/client-auth/use-auth';
import { ApiResponse } from '@jrposada/contract/api-response';
import { TrainingPlansGetByIdResponse } from '@jrposada/fit-log-shared/models/training-plans/training-plans-get-by-id';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';

import { getEnvVariable } from '../../infrastructure/get-env-variable';

type UseTrainingPlansById = {
  id: string | undefined;
};

function useTrainingPlansById({ id }: UseTrainingPlansById) {
  const apiBaseUrl = getEnvVariable('PUBLIC_API_BASE_URL');
  const { getToken, refreshToken, logout } = useAuth();

  return useQuery({
    queryKey: ['training-plans', { id }],
    queryFn: query({
      refreshToken,
      logout,
      fn: async () => {
        const response = await axios.get<
          ApiResponse<TrainingPlansGetByIdResponse>
        >(`${apiBaseUrl}/training-plans/${encodeURIComponent(id!)}`, {
          headers: {
            Authorization: `Bearer ${getToken()}`,
          },
        });

        if (!response.data.success) {
          throw new Error('Api error');
        }

        return response.data.data.trainingPlan;
      },
    }),
    enabled: !!id,
  });
}

export { useTrainingPlansById };
