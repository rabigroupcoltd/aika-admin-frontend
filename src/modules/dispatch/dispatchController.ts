import { useQuery, useQueryClient } from '@tanstack/react-query';
import AxiosWithToken from '@/constants/api_management/MyHttpHelperWithToken';
import useApiManager, { type ApiResponse } from '@/constants/mainController';
import { ORDERS_QUERY_KEY } from '@/modules/orders/ordersController';
import { parseApiError } from '@/utils/parseApiError';
import type { AssignableRiders, AssignOrderVariables, ReassignOrderVariables, UnassignedOrder } from './type';

export const DISPATCH_QUERY_KEY = 'dispatch';

/** Orders with no rider. Polled so a stuck order surfaces quickly. */
export const useGetUnassignedOrdersManager = ({
  enabled = true,
  refetchInterval = 15_000,
}: { enabled?: boolean; refetchInterval?: number } = {}) => {
  return useQuery({
    queryKey: [DISPATCH_QUERY_KEY, 'unassigned'],
    queryFn: async () => {
      try {
        const response = await AxiosWithToken.get<ApiResponse<UnassignedOrder[]>>('/admin/dispatch/unassigned');
        return response.data.data;
      } catch (error) {
        throw new Error(parseApiError(error));
      }
    },
    enabled,
    refetchInterval,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
  });
};

export const useGetAssignableRidersManager = ({
  orderId,
  enabled = true,
}: {
  orderId: string | null;
  enabled?: boolean;
}) => {
  return useQuery({
    queryKey: [DISPATCH_QUERY_KEY, 'riders', orderId],
    queryFn: async () => {
      try {
        const response = await AxiosWithToken.get<ApiResponse<AssignableRiders>>(
          `/admin/dispatch/orders/${orderId}/riders`,
        );
        return response.data.data;
      } catch (error) {
        throw new Error(parseApiError(error));
      }
    },
    enabled: enabled && Boolean(orderId),
    refetchInterval: 20_000,
  });
};

export const AssignOrderManager = () => {
  const queryClient = useQueryClient();
  const { callApi, isLoading } = useApiManager<unknown, Error, AssignOrderVariables>({
    endpoint: ({ orderId }: AssignOrderVariables) => `/admin/dispatch/orders/${orderId}/assign`,
    getBody: ({ driverId, confirmWarnings }: AssignOrderVariables) => ({ driverId, confirmWarnings }),
    method: 'POST',
    showSuccessToast: true,
    showErrorToast: false,
  });

  const assignOrder = async (details: AssignOrderVariables) => {
    const result = await callApi(details);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: [DISPATCH_QUERY_KEY] }),
      queryClient.invalidateQueries({ queryKey: [ORDERS_QUERY_KEY] }),
      queryClient.invalidateQueries({ queryKey: ['admin'] }),
    ]);
    return result.data;
  };

  return { assignOrder, isLoading };
};

/** Move an order a rider holds (not picked up yet) to another rider. */
export const ReassignOrderManager = () => {
  const queryClient = useQueryClient();
  const { callApi, isLoading } = useApiManager<unknown, Error, ReassignOrderVariables>({
    endpoint: ({ orderId }: ReassignOrderVariables) => `/admin/dispatch/orders/${orderId}/reassign`,
    getBody: ({ driverId, confirmWarnings, reason }: ReassignOrderVariables) => ({
      driverId,
      confirmWarnings,
      reason: reason?.trim() || undefined,
    }),
    method: 'POST',
    showSuccessToast: true,
    showErrorToast: false,
  });

  const reassignOrder = async (details: ReassignOrderVariables) => {
    const result = await callApi(details);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: [DISPATCH_QUERY_KEY] }),
      queryClient.invalidateQueries({ queryKey: [ORDERS_QUERY_KEY] }),
      queryClient.invalidateQueries({ queryKey: ['admin'] }),
    ]);
    return result.data;
  };

  return { reassignOrder, isLoading };
};
