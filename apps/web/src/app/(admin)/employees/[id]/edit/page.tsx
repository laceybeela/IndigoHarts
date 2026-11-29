'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { updateUserSchema } from '@indigo-harts/types';
import { useEmployee, useUpdateEmployee, useToggleEmployee } from '@/hooks/use-employees';
import { toast } from 'sonner';
import { PageHeader } from '@/components/ui/page-header';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { LoadingSpinner } from '@/components/ui/loading-spinner';

interface EditEmployeeFormValues {
  name: string;
  email: string;
  phone: string;
}

export default function EditEmployeePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: employee, isLoading } = useEmployee(id);
  const updateEmployee = useUpdateEmployee();
  const toggleEmployee = useToggleEmployee();
  const [showDeactivateConfirm, setShowDeactivateConfirm] = useState(false);

  const { control, handleSubmit, reset } = useForm<EditEmployeeFormValues>({
    resolver: zodResolver(
      updateUserSchema.pick({ name: true, email: true, phone: true })
    ),
    values: employee
      ? {
          name: employee.name,
          email: employee.email,
          phone: employee.phone || '',
        }
      : undefined,
  });

  const onSubmit = async (data: EditEmployeeFormValues) => {
    try {
      await updateEmployee.mutateAsync({
        id,
        data: {
          name: data.name,
          email: data.email,
          phone: data.phone || null,
        },
      });
      toast.success('Employee updated');
      router.push('/employees');
    } catch {
      toast.error('Failed to update employee');
    }
  };

  const handleToggleActive = async () => {
    if (!employee) return;
    try {
      await toggleEmployee.mutateAsync({ id, isActive: !employee.is_active });
      toast.success(employee.is_active ? 'Employee deactivated' : 'Employee activated');
      router.push('/employees');
    } catch {
      toast.error('Failed to update employee status');
    }
    setShowDeactivateConfirm(false);
  };

  if (isLoading) return <LoadingSpinner className="min-h-[60vh]" />;
  if (!employee) return <p className="text-gray-500">Employee not found.</p>;

  return (
    <div>
      <PageHeader
        title={`Edit ${employee.name}`}
        description="Update employee information"
      />

      <Card className="max-w-lg">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <FormField control={control} name="name" label="Full Name" />
          <FormField control={control} name="email" label="Email" type="email" />
          <FormField control={control} name="phone" label="Phone" />

          <div className="flex items-center gap-3 pt-4">
            <Button type="submit" loading={updateEmployee.isPending}>
              Save Changes
            </Button>
            <Button type="button" variant="secondary" onClick={() => router.back()}>
              Cancel
            </Button>
          </div>
        </form>
      </Card>

      {/* Deactivate / Activate Section */}
      <Card className="mt-6 max-w-lg border-red-200">
        <h3 className="text-sm font-semibold text-gray-900">
          {employee.is_active ? 'Deactivate Employee' : 'Activate Employee'}
        </h3>
        <p className="mt-1 text-sm text-gray-500">
          {employee.is_active
            ? 'Deactivating will prevent this employee from logging in and receiving job assignments.'
            : 'Reactivating will allow this employee to log in and receive job assignments again.'}
        </p>
        <div className="mt-3">
          {employee.is_active ? (
            <Button
              type="button"
              variant="ghost"
              onClick={() => setShowDeactivateConfirm(true)}
              className="text-red-600 hover:bg-red-50 hover:text-red-700"
            >
              Deactivate Employee
            </Button>
          ) : (
            <Button
              type="button"
              variant="secondary"
              onClick={handleToggleActive}
              loading={toggleEmployee.isPending}
            >
              Activate Employee
            </Button>
          )}
        </div>
      </Card>

      {/* Deactivate Confirmation Dialog */}
      {showDeactivateConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="mx-4 w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-gray-900">
              Deactivate Employee
            </h3>
            <p className="mt-2 text-sm text-gray-600">
              Are you sure you want to deactivate <strong>{employee.name}</strong>?
              They will no longer be able to log in or receive job assignments.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <Button
                variant="ghost"
                onClick={() => setShowDeactivateConfirm(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={handleToggleActive}
                className="bg-red-600 text-white hover:bg-red-700"
              >
                {toggleEmployee.isPending ? 'Deactivating...' : 'Deactivate'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
