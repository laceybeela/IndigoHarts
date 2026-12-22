'use client';

import { useRouter } from 'next/navigation';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createCleaningJobSchema } from '@indigo-harts/types';
import { useProperties, useCreateJob, useAuth } from '@indigo-harts/hooks';
import { useEmployees } from '@/hooks/use-employees';
import { toast } from 'sonner';
import { PageHeader } from '@/components/ui/page-header';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import type { CreateCleaningJob, Property, User } from '@indigo-harts/types';

export default function NewJobPage() {
  const router = useRouter();
  const { data: properties = [] } = useProperties();
  const { data: employees = [] } = useEmployees();
  const { client } = useAuth();
  const createJob = useCreateJob();

  const { control, handleSubmit, watch } = useForm<CreateCleaningJob>({
    resolver: zodResolver(createCleaningJobSchema),
    defaultValues: {
      property_id: '',
      assigned_employee_id: null,
      scheduled_date: '',
      is_same_day_turnover: false,
      checkout_time: null,
      checkin_time: null,
    },
  });

  const isTurnover = watch('is_same_day_turnover');

  const onSubmit = async (data: CreateCleaningJob) => {
    try {
      await createJob.mutateAsync(data);
      toast.success('Job created (checklists copied from templates)');

      // Send push notification to assigned employee
      if (data.assigned_employee_id) {
        const property = (properties as Property[]).find(
          (p) => p.id === data.property_id
        );
        client.functions
          .invoke('send-push-notification', {
            body: {
              userId: data.assigned_employee_id,
              title: 'New Job Assigned',
              body: `You have a new cleaning job${property ? ` at ${property.name}` : ''} on ${data.scheduled_date}`,
              data: { type: 'job_assigned' },
            },
          })
          .catch(() => {
            // Push notification failure shouldn't block the flow
          });
      }

      router.push('/jobs');
    } catch {
      toast.error('Failed to create job');
    }
  };

  return (
    <div>
      <PageHeader title="New Job" />

      <Card className="max-w-lg">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={control}
            name="property_id"
            label="Property"
            type="select"
            placeholder="Select a property"
            options={(properties as Property[]).map((p) => ({
              value: p.id,
              label: p.name,
            }))}
          />
          <FormField
            control={control}
            name="assigned_employee_id"
            label="Assign Employee (optional)"
            type="select"
            placeholder="Unassigned"
            options={(employees as User[]).map((e) => ({
              value: e.id,
              label: e.name,
            }))}
          />
          <FormField
            control={control}
            name="scheduled_date"
            label="Scheduled Date"
            type="date"
          />

          <Controller
            control={control}
            name="is_same_day_turnover"
            render={({ field }) => (
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={field.value ?? false}
                  onChange={(e) => field.onChange(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-sage-600 focus:ring-sage-500"
                />
                <span className="text-sm font-medium text-gray-700">
                  Same-Day Turnover
                </span>
              </label>
            )}
          />

          {isTurnover && (
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={control}
                name="checkout_time"
                label="Checkout Time"
                type="time"
              />
              <FormField
                control={control}
                name="checkin_time"
                label="Check-in Time"
                type="time"
              />
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <Button type="submit" loading={createJob.isPending}>
              Create Job
            </Button>
            <Button type="button" variant="secondary" onClick={() => router.back()}>
              Cancel
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
