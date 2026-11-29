import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@indigo-harts/hooks';
import {
  getMonthlyTaskTemplates,
  createMonthlyTaskTemplate,
  updateMonthlyTaskTemplate,
  deleteMonthlyTaskTemplate,
  getMonthlyTaskCompletions,
} from '@indigo-harts/services';

const STALE_TIME = 2 * 60 * 1000;

export function useMonthlyTaskTemplates(propertyId: string, includeInactive = false) {
  const { client } = useAuth();
  return useQuery({
    queryKey: ['monthly-task-templates', propertyId, { includeInactive }],
    queryFn: () => getMonthlyTaskTemplates(client, propertyId, includeInactive),
    staleTime: STALE_TIME,
    enabled: !!propertyId,
  });
}

export function useCreateMonthlyTaskTemplate() {
  const { client } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { property_id: string; task_name: string; description?: string; display_order?: number }) =>
      createMonthlyTaskTemplate(client, data),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ['monthly-task-templates', variables.property_id] });
    },
  });
}

export function useUpdateMonthlyTaskTemplate() {
  const { client } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      propertyId,
      updates,
    }: {
      id: string;
      propertyId: string;
      updates: { task_name?: string; description?: string; display_order?: number; is_active?: boolean };
    }) => updateMonthlyTaskTemplate(client, id, updates),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ['monthly-task-templates', variables.propertyId] });
    },
  });
}

export function useDeleteMonthlyTaskTemplate() {
  const { client } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, propertyId }: { id: string; propertyId: string }) =>
      deleteMonthlyTaskTemplate(client, id),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ['monthly-task-templates', variables.propertyId] });
    },
  });
}

export function useMonthlyTaskCompletions(yearMonth: string, propertyId?: string) {
  const { client } = useAuth();
  return useQuery({
    queryKey: ['monthly-task-completions', yearMonth, propertyId],
    queryFn: () => getMonthlyTaskCompletions(client, yearMonth, propertyId),
    staleTime: STALE_TIME,
    enabled: !!yearMonth,
  });
}
