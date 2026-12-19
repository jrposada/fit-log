import { mutation } from '@jrposada/client-api/mutation';
import { useAuth } from '@jrposada/client-auth/use-auth';
import { ApiResponse } from '@jrposada/contract/api-response';
import {
  LocationsPutRequest,
  LocationsPutResponse,
} from '@jrposada/fit-log-shared/models/locations/locations-put';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';

import { getEnvVariable } from '../../infrastructure/get-env-variable';

type UseLocationsPutParams = {
  onError?: (message: string) => void;
  onSuccess?: (location: LocationsPutResponse['location']) => void;
};

function useLocationsPut({ onError, onSuccess }: UseLocationsPutParams = {}) {
  const client = useQueryClient();
  const apiBaseUrl = getEnvVariable('PUBLIC_API_BASE_URL');
  const { getToken, refreshToken, logout } = useAuth();

  return useMutation<
    LocationsPutResponse['location'],
    string,
    LocationsPutRequest,
    unknown
  >({
    mutationFn: mutation({
      refreshToken,
      logout,
      fn: async (location) => {
        const response = await axios.put<ApiResponse<LocationsPutResponse>>(
          `${apiBaseUrl}/locations`,
          location,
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

        return response.data.data.location;
      },
    }),
    onError: (message) => {
      console.error('Failed to put location:', JSON.stringify(message));
      onError?.(message);
    },
    onSuccess: (location) => {
      client.invalidateQueries({
        queryKey: ['locations'],
      });
      onSuccess?.(location);
    },
  });
}

export { useLocationsPut };
