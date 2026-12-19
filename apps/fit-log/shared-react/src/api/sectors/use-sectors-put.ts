import { mutation } from '@jrposada/client-api/mutation';
import { useAuth } from '@jrposada/client-auth/use-auth';
import { ApiResponse } from '@jrposada/contract/api-response';
import {
  SectorsPutRequest,
  SectorsPutResponse,
} from '@jrposada/fit-log-shared/models/sectors/sectors-put';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';

import { getEnvVariable } from '../../infrastructure/get-env-variable';

type UseSectorsPutParams = {
  onError?: (message: string) => void;
  onSuccess?: () => void;
};

function useSectorsPut({ onError, onSuccess }: UseSectorsPutParams = {}) {
  const client = useQueryClient();
  const apiBaseUrl = getEnvVariable('PUBLIC_API_BASE_URL');
  const { getToken, refreshToken, logout } = useAuth();

  return useMutation<
    SectorsPutResponse['sector'],
    string,
    SectorsPutRequest,
    unknown
  >({
    mutationFn: mutation({
      refreshToken,
      logout,
      fn: async (sector) => {
        const response = await axios.put<ApiResponse<SectorsPutResponse>>(
          `${apiBaseUrl}/sectors`,
          sector,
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

        return response.data.data.sector;
      },
    }),
    onError: (message) => {
      console.error('Failed to put sector:', JSON.stringify(message));
      onError?.(message);
    },
    onSuccess: () => {
      client.invalidateQueries({
        queryKey: ['sectors'],
      });
      onSuccess?.();
    },
  });
}

export { useSectorsPut };
