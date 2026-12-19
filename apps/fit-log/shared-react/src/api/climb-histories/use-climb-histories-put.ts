import { ApiResponse } from '@jrposada/api/api-response';
import { mutation } from '@jrposada/api/client/mutation';
import { useAuth } from '@jrposada/auth/client/use-auth';
import {
  ClimbHistoriesPutRequest,
  ClimbHistoriesPutResponse,
} from '@jrposada/fit-log-shared/models/climb-histories/climb-histories-put';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';

import { getEnvVariable } from '../../infrastructure/get-env-variable';

type UseClimbHistoriesPutParams = {
  onError?: (message: string) => void;
  onSuccess?: () => void;
};

function useClimbHistoriesPut({
  onError,
  onSuccess,
}: UseClimbHistoriesPutParams = {}) {
  const client = useQueryClient();
  const apiBaseUrl = getEnvVariable('PUBLIC_API_BASE_URL');
  const { getToken, refreshToken, logout } = useAuth();

  return useMutation<
    ClimbHistoriesPutResponse['climbHistory'],
    string,
    ClimbHistoriesPutRequest,
    unknown
  >({
    mutationFn: mutation({
      refreshToken,
      logout,
      fn: async (climbHistory) => {
        const response = await axios.put<
          ApiResponse<ClimbHistoriesPutResponse>
        >(`${apiBaseUrl}/climb-histories`, climbHistory, {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${getToken()}`,
          },
        });

        if (!response.data.success) {
          throw new Error('Api error');
        }

        return response.data.data.climbHistory;
      },
    }),
    onError: (message) => {
      console.error('Failed to put climb history:', JSON.stringify(message));
      onError?.(message);
    },
    onSuccess: () => {
      client.invalidateQueries({
        queryKey: ['climb-histories'],
      });
      client.invalidateQueries({
        queryKey: ['climbs', 'search'],
      });
      onSuccess?.();
    },
  });
}

export { useClimbHistoriesPut };
