import { query } from '@jrposada/client-api/query';
import { useAuth } from '@jrposada/client-auth/use-auth';
import { ApiResponse } from '@jrposada/contract/api-response';
import {
  ClimbsSearchQuery,
  ClimbsSearchResponse,
} from '@jrposada/fit-log-shared/models/climbs/climbs-search';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import axios from 'axios';

import { getEnvVariable } from '../../infrastructure/get-env-variable';

function useClimbsSearch({
  grade,
  limit,
  locationId,
  ownerId,
  search,
}: ClimbsSearchQuery = {}) {
  const apiBaseUrl = getEnvVariable('PUBLIC_API_BASE_URL');
  const { getToken, refreshToken, logout } = useAuth();

  return useQuery({
    queryKey: [
      'climbs',
      'search',
      { grade, limit, locationId, ownerId, search },
    ],
    placeholderData: keepPreviousData,
    queryFn: query({
      defaultResponse: [],
      refreshToken,
      logout,
      fn: async () => {
        const params = new URLSearchParams();

        grade?.forEach((g) => params.append('grade', g));
        if (limit) {
          params.append('limit', limit.toString());
        }
        if (locationId) {
          params.append('locationId', locationId);
        }
        if (ownerId) {
          params.append('ownerId', ownerId);
        }
        if (search) {
          params.append('search', search);
        }

        const url = `${apiBaseUrl}/climbs/search${params.toString() ? `?${params.toString()}` : ''}`;
        const response = await axios.get<ApiResponse<ClimbsSearchResponse>>(
          url,
          {
            headers: {
              Authorization: `Bearer ${getToken()}`,
            },
          }
        );

        if (!response.data.success) {
          throw new Error('Api error');
        }

        return response.data.data.climbs;
      },
    }),
  });
}

export { useClimbsSearch };
