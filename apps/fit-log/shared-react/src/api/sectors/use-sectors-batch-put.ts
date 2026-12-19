import { mutation } from '@jrposada/client-api/mutation';
import { useAuth } from '@jrposada/client-auth/use-auth';
import { ApiResponse } from '@jrposada/contract/api-response';
import {
  SectorsBatchPutRequest,
  SectorsBatchPutResponse,
} from '@jrposada/fit-log-shared/models/sectors/sectors-batch-put';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';

import { getEnvVariable } from '../../infrastructure/get-env-variable';

type UseSectorsBatchPutParams = {
  onError?: (message: string) => void;
  onSuccess?: (sectorIds: string[]) => void;
};

function useSectorsBatchPut({
  onError,
  onSuccess,
}: UseSectorsBatchPutParams = {}) {
  const client = useQueryClient();
  const apiBaseUrl = getEnvVariable('PUBLIC_API_BASE_URL');
  const { getToken, refreshToken, logout } = useAuth();

  return useMutation<
    SectorsBatchPutResponse,
    string,
    SectorsBatchPutRequest,
    unknown
  >({
    mutationFn: mutation({
      refreshToken,
      logout,
      fn: async ({ sectors }) => {
        const response = await axios.put<ApiResponse<SectorsBatchPutResponse>>(
          `${apiBaseUrl}/sectors/batch`,
          { sectors },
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

        return response.data.data;
      },
    }),
    onError: (message) => {
      console.error('Failed to batch put sectors:', JSON.stringify(message));
      onError?.(message);
    },
    onSuccess: (data) => {
      client.invalidateQueries({
        queryKey: ['sectors'],
      });
      const sectorIds = data.sectors.map((s) => s.id);
      onSuccess?.(sectorIds);
    },
  });
}

export { useSectorsBatchPut };
