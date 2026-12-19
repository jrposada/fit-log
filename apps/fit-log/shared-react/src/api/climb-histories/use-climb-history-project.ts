import { mutation } from '@jrposada/client-api/mutation';
import { useAuth } from '@jrposada/client-auth/use-auth';
import { ApiResponse } from '@jrposada/contract/api-response';
import {
  ClimbHistoryProjectRequest,
  ClimbHistoryProjectResponse,
} from '@jrposada/fit-log-shared/models/climb-histories/climb-histories-project';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';

import { getEnvVariable } from '../../infrastructure/get-env-variable';

type UseClimbHistoryProjectParams = {
  onError?: (message: string) => void;
  onSuccess?: () => void;
};

function useClimbHistoryProject({
  onError,
  onSuccess,
}: UseClimbHistoryProjectParams = {}) {
  const client = useQueryClient();
  const apiBaseUrl = getEnvVariable('PUBLIC_API_BASE_URL');
  const { getToken, refreshToken, logout } = useAuth();

  return useMutation<
    ClimbHistoryProjectResponse['climbHistory'],
    string,
    ClimbHistoryProjectRequest,
    unknown
  >({
    mutationFn: mutation({
      refreshToken,
      logout,
      fn: async (data) => {
        const response = await axios.put<
          ApiResponse<ClimbHistoryProjectResponse>
        >(`${apiBaseUrl}/climb-histories/project`, data, {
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
      console.error('Failed to toggle project:', JSON.stringify(message));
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

export { useClimbHistoryProject };
