import { mutation } from '@jrposada/client-api/mutation';
import { useAuth } from '@jrposada/client-auth/use-auth';
import { ApiResponse } from '@jrposada/contract/api-response';
import {
  ClimbHistoriesDeleteParams,
  ClimbHistoriesDeleteQuery,
  ClimbHistoriesDeleteResponse,
} from '@jrposada/fit-log-shared/models/climb-histories/climb-histories-delete';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';

import { getEnvVariable } from '../../infrastructure/get-env-variable';

type UseClimbHistoriesDeleteParams = {
  onError?: (message: string) => void;
  onSuccess?: () => void;
};

function useClimbHistoriesDelete({
  onError,
  onSuccess,
}: UseClimbHistoriesDeleteParams = {}) {
  const client = useQueryClient();
  const apiBaseUrl = getEnvVariable('PUBLIC_API_BASE_URL');
  const { getToken, refreshToken, logout } = useAuth();

  return useMutation<
    ClimbHistoriesDeleteResponse,
    string,
    ClimbHistoriesDeleteParams & ClimbHistoriesDeleteQuery,
    unknown
  >({
    mutationFn: mutation({
      refreshToken,
      logout,
      fn: async ({ id, tryId }) => {
        const params = new URLSearchParams();
        if (tryId) {
          params.append('tryId', tryId);
        }

        const url = `${apiBaseUrl}/climb-histories/${encodeURIComponent(id)}${params.toString() ? `?${params.toString()}` : ''}`;
        const response = await axios.delete<
          ApiResponse<ClimbHistoriesDeleteResponse>
        >(url, {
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
        queryKey: ['climb-histories'],
      });
      client.invalidateQueries({
        queryKey: ['climbs-search'],
      });
      onSuccess?.();
    },
  });
}

export { useClimbHistoriesDelete };
