import { ApiResponse } from '@jrposada/api/api-response';
import { mutation } from '@jrposada/api/client/mutation';
import { useAuth } from '@jrposada/auth/client/use-auth';
import {
  ClimbsDeleteParams,
  ClimbsDeleteResponse,
} from '@jrposada/fit-log-shared/models/climbs/climbs-delete';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';

import { getEnvVariable } from '../../infrastructure/get-env-variable';

type UseClimbsDeleteParams = {
  onError?: (message: string) => void;
  onSuccess?: () => void;
};

function useClimbsDelete({ onError, onSuccess }: UseClimbsDeleteParams = {}) {
  const client = useQueryClient();
  const apiBaseUrl = getEnvVariable('PUBLIC_API_BASE_URL');
  const { getToken, refreshToken, logout } = useAuth();

  return useMutation<ClimbsDeleteResponse, string, ClimbsDeleteParams, unknown>(
    {
      mutationFn: mutation({
        refreshToken,
        logout,
        fn: async ({ id }) => {
          const response = await axios.delete<
            ApiResponse<ClimbsDeleteResponse>
          >(`${apiBaseUrl}/climbs/${encodeURIComponent(id)}`, {
            headers: {
              Authorization: `Bearer ${getToken()}`,
            },
          });

          if (!response.data.success) {
            throw new Error('Api error');
          }

          return response.data.data;
        },
      }),
      onError: (message) => {
        onError?.(message);
      },
      onSuccess: () => {
        client.invalidateQueries({
          queryKey: ['climbs'],
        });
        onSuccess?.();
      },
    }
  );
}

export { useClimbsDelete };
