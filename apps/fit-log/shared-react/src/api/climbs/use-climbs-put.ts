import { ApiResponse } from '@jrposada/api/api-response';
import { mutation } from '@jrposada/api/client/mutation';
import { useAuth } from '@jrposada/auth/client/use-auth';
import {
  ClimbsPutRequest,
  ClimbsPutResponse,
} from '@jrposada/fit-log-shared/models/climbs/climbs-put';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';

import { getEnvVariable } from '../../infrastructure/get-env-variable';

type UseClimbsPutParams = {
  onError?: (message: string) => void;
  onSuccess?: () => void;
};

function useClimbsPut({ onError, onSuccess }: UseClimbsPutParams = {}) {
  const client = useQueryClient();
  const apiBaseUrl = getEnvVariable('PUBLIC_API_BASE_URL');
  const { getToken, refreshToken, logout } = useAuth();

  return useMutation<
    ClimbsPutResponse['climb'],
    string,
    ClimbsPutRequest,
    unknown
  >({
    mutationFn: mutation({
      refreshToken,
      logout,
      fn: async (climb) => {
        const response = await axios.put<ApiResponse<ClimbsPutResponse>>(
          `${apiBaseUrl}/climbs`,
          climb,
          {
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${getToken()}`,
            },
          }
        );

        if (!response.data.success) {
          throw new Error('Api error');
        }

        return response.data.data.climb;
      },
    }),
    onError: (message) => {
      console.error('Failed to put climb:', JSON.stringify(message));
      onError?.(message);
    },
    onSuccess: () => {
      client.invalidateQueries({
        queryKey: ['climbs'],
      });
      onSuccess?.();
    },
  });
}

export { useClimbsPut };
