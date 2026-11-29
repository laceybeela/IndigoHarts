import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@indigo-harts/hooks';
import { getUsers, getEmployees, getUserById, updateUser } from '@indigo-harts/services';
import type { UpdateUser } from '@indigo-harts/types';

const STALE_TIME = 2 * 60 * 1000;

export function useEmployees(includeInactive = false) {
  const { client } = useAuth();
  return useQuery({
    queryKey: ['employees', { includeInactive }],
    queryFn: () =>
      includeInactive ? getUsers(client, false) : getEmployees(client),
    staleTime: STALE_TIME,
  });
}

export function useAllUsers(activeOnly = true) {
  const { client } = useAuth();
  return useQuery({
    queryKey: ['users', { activeOnly }],
    queryFn: () => getUsers(client, activeOnly),
    staleTime: STALE_TIME,
  });
}

export function useCreateEmployee() {
  const { session } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: { name: string; email: string; phone?: string; password: string }) => {
      const res = await fetch('/api/create-employee', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session?.access_token}`,
        },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Failed to create employee');
      return result;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employees'] });
      qc.invalidateQueries({ queryKey: ['users'] });
    },
  });
}

export function useEmployee(id: string) {
  const { client } = useAuth();
  return useQuery({
    queryKey: ['employees', id],
    queryFn: () => getUserById(client, id),
    staleTime: STALE_TIME,
    enabled: !!id,
  });
}

export function useUpdateEmployee() {
  const { client } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateUser }) =>
      updateUser(client, id, data),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ['employees'] });
      qc.invalidateQueries({ queryKey: ['employees', variables.id] });
      qc.invalidateQueries({ queryKey: ['users'] });
    },
  });
}

export function useToggleEmployee() {
  const { client } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      updateUser(client, id, { is_active: isActive }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employees'] });
      qc.invalidateQueries({ queryKey: ['users'] });
    },
  });
}
