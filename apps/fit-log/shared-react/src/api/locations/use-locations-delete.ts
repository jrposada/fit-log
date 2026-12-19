import { ApiResponse } from '@jrposada/api/api-response';
import { mutation } from '@jrposada/api/client/mutation';
import { useAuth } from '@jrposada/auth/client/use-auth';
import {
  LocationsDeleteParams,
  LocationsDeleteResponse,
} from '@jrposada/fit-log-shared/models/locations/locations-delete';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';

import { getEnvVariable } from '../../infrastructure/get-env-variable';

type UseLocationsDeleteParams = {
  onError?: (message: string) => void;
  onSuccess?: () => void;
};

function useLocationsDelete({
  onError,
  onSuccess,
}: UseLocationsDeleteParams = {}) {
  const client = useQueryClient();
  const apiBaseUrl = getEnvVariable('PUBLIC_API_BASE_URL');
  const { getToken, refreshToken, logout } = useAuth();

  return useMutation<
    LocationsDeleteResponse,
    string,
    LocationsDeleteParams,
    unknown
  >({
    mutationFn: mutation({
      refreshToken,
      logout,
      fn: async ({ id }) => {
        const response = await axios.delete<
          ApiResponse<LocationsDeleteResponse>
        >(`${apiBaseUrl}/locations/${encodeURIComponent(id)}`, {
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
        queryKey: ['locations'],
      });
      onSuccess?.();
    },
  });
}

export { useLocationsDelete };
