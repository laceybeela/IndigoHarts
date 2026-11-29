'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useAuth, useProperty } from '@indigo-harts/hooks';
import {
  useMonthlyTaskTemplates,
  useCreateMonthlyTaskTemplate,
  useUpdateMonthlyTaskTemplate,
  useDeleteMonthlyTaskTemplate,
} from '@/hooks/use-monthly-tasks';
import { getAllMonthlyTasksWithCompletions } from '@indigo-harts/services';
import { useQuery } from '@tanstack/react-query';
import { PageHeader } from '@/components/ui/page-header';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { toast } from 'sonner';
import { Trash2, GripVertical, Plus, ChevronLeft, ChevronRight, CheckCircle2, Circle } from 'lucide-react';

interface MonthlyTaskTemplate {
  id: string;
  task_name: string;
  description: string | null;
  display_order: number;
  is_active: boolean;
}

interface MonthlyTaskWithCompletion {
  id: string;
  task_name: string;
  description: string | null;
  property: { id: string; name: string } | null;
  completion: {
    id: string;
    completed_at: string;
    completed_by: string;
    completed_by_user: { id: string; name: string } | null;
  } | null;
}

function getCurrentYearMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function formatMonth(yearMonth: string) {
  const [year, month] = yearMonth.split('-');
  const date = new Date(Number(year), Number(month) - 1);
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

function formatCompletionDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function MonthlyTasksPage() {
  const { id: propertyId } = useParams<{ id: string }>();
  const { data: property } = useProperty(propertyId);
  const { client } = useAuth();
  const { data: templates = [], isLoading } = useMonthlyTaskTemplates(propertyId);
  const createTemplate = useCreateMonthlyTaskTemplate();
  const updateTemplate = useUpdateMonthlyTaskTemplate();
  const deleteTemplate = useDeleteMonthlyTaskTemplate();

  const [newTaskName, setNewTaskName] = useState('');
  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [yearMonth, setYearMonth] = useState(getCurrentYearMonth);

  // Fetch completions for the selected month (all properties, then we filter)
  const { data: allTasks = [] } = useQuery({
    queryKey: ['monthly-tasks-all', yearMonth],
    queryFn: () => getAllMonthlyTasksWithCompletions(client, yearMonth),
    staleTime: 2 * 60 * 1000,
  });

  // Filter to this property's tasks
  const propertyTasks = (allTasks as MonthlyTaskWithCompletion[]).filter(
    (t) => t.property?.id === propertyId
  );
  const completedCount = propertyTasks.filter((t) => t.completion).length;

  const goToPrevMonth = () => {
    const [y, m] = yearMonth.split('-').map(Number);
    setYearMonth(m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`);
  };

  const goToNextMonth = () => {
    const [y, m] = yearMonth.split('-').map(Number);
    setYearMonth(m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`);
  };

  const handleAdd = async () => {
    if (!newTaskName.trim()) return;
    try {
      await createTemplate.mutateAsync({
        property_id: propertyId,
        task_name: newTaskName.trim(),
        description: newTaskDesc.trim() || undefined,
        display_order: (templates as MonthlyTaskTemplate[]).length,
      });
      setNewTaskName('');
      setNewTaskDesc('');
      toast.success('Monthly task added');
    } catch {
      toast.error('Failed to add task');
    }
  };

  const handleUpdate = async (id: string) => {
    try {
      await updateTemplate.mutateAsync({
        id,
        propertyId,
        updates: {
          task_name: editName.trim(),
          description: editDesc.trim() || undefined,
        },
      });
      setEditingId(null);
      toast.success('Task updated');
    } catch {
      toast.error('Failed to update task');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteTemplate.mutateAsync({ id, propertyId });
      toast.success('Task removed');
    } catch {
      toast.error('Failed to remove task');
    }
  };

  if (isLoading) return <LoadingSpinner className="min-h-[60vh]" />;

  return (
    <div>
      <PageHeader
        title="Monthly Tasks"
        description={property ? `Recurring tasks for ${property.name}` : 'Manage monthly tasks'}
      />

      {/* This Month's Progress */}
      <Card className="mb-6 max-w-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-gray-900">Completion Status</h3>
          <div className="flex items-center gap-2">
            <button onClick={goToPrevMonth} className="rounded p-1 hover:bg-gray-100">
              <ChevronLeft className="h-4 w-4 text-gray-500" />
            </button>
            <span className="min-w-[140px] text-center text-sm font-medium text-gray-700">
              {formatMonth(yearMonth)}
            </span>
            <button onClick={goToNextMonth} className="rounded p-1 hover:bg-gray-100">
              <ChevronRight className="h-4 w-4 text-gray-500" />
            </button>
          </div>
        </div>

        {propertyTasks.length === 0 ? (
          <p className="py-2 text-center text-sm text-gray-400">
            No tasks for this month.
          </p>
        ) : (
          <>
            {/* Progress bar */}
            <div className="mb-4">
              <div className="mb-1 flex justify-between text-xs text-gray-500">
                <span>{completedCount}/{propertyTasks.length} completed</span>
                <span>{Math.round((completedCount / propertyTasks.length) * 100)}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full bg-sage-500 transition-all"
                  style={{ width: `${(completedCount / propertyTasks.length) * 100}%` }}
                />
              </div>
            </div>

            {/* Task list with completion info */}
            <div className="space-y-2">
              {propertyTasks.map((task) => (
                <div
                  key={task.id}
                  className={`flex items-start gap-3 rounded-lg border px-3 py-2.5 ${
                    task.completion ? 'border-sage-200 bg-sage-50/50' : 'border-gray-200'
                  }`}
                >
                  {task.completion ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-sage-600" />
                  ) : (
                    <Circle className="mt-0.5 h-5 w-5 flex-shrink-0 text-gray-300" />
                  )}
                  <div className="flex-1">
                    <p className={`text-sm font-medium ${task.completion ? 'text-gray-500' : 'text-gray-900'}`}>
                      {task.task_name}
                    </p>
                    {task.completion && (
                      <p className="mt-0.5 text-xs text-sage-600">
                        {task.completion.completed_by_user?.name || 'Unknown'} &middot;{' '}
                        {formatCompletionDate(task.completion.completed_at)}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </Card>

      {/* Manage Tasks */}
      <h3 className="mb-3 max-w-2xl text-sm font-semibold text-gray-900">Manage Task Templates</h3>

      {/* Add new task */}
      <Card className="mb-4 max-w-2xl">
        <div className="flex gap-3">
          <div className="flex-1 space-y-2">
            <input
              type="text"
              value={newTaskName}
              onChange={(e) => setNewTaskName(e.target.value)}
              placeholder="Task name (e.g., Deep clean oven)"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-sage-500 focus:outline-none focus:ring-1 focus:ring-sage-500"
              onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
            />
            <input
              type="text"
              value={newTaskDesc}
              onChange={(e) => setNewTaskDesc(e.target.value)}
              placeholder="Description (optional)"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-sage-500 focus:outline-none focus:ring-1 focus:ring-sage-500"
              onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
            />
          </div>
          <Button
            onClick={handleAdd}
            loading={createTemplate.isPending}
            disabled={!newTaskName.trim()}
            className="self-end"
          >
            <Plus className="mr-1 h-4 w-4" />
            Add
          </Button>
        </div>
      </Card>

      {/* Task template list */}
      <div className="max-w-2xl space-y-2">
        {(templates as MonthlyTaskTemplate[]).length === 0 ? (
          <Card>
            <p className="py-4 text-center text-sm text-gray-400">
              No monthly tasks yet. Add tasks above that need to be completed each month.
            </p>
          </Card>
        ) : (
          (templates as MonthlyTaskTemplate[]).map((template) => (
            <Card key={template.id} className="flex items-start gap-3">
              <GripVertical className="mt-0.5 h-4 w-4 flex-shrink-0 text-gray-300" />
              {editingId === template.id ? (
                <div className="flex-1 space-y-2">
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full rounded border border-gray-300 px-2 py-1 text-sm"
                  />
                  <input
                    type="text"
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    placeholder="Description (optional)"
                    className="w-full rounded border border-gray-300 px-2 py-1 text-sm"
                  />
                  <div className="flex gap-2">
                    <Button
                      onClick={() => handleUpdate(template.id)}
                      loading={updateTemplate.isPending}
                      className="text-xs"
                    >
                      Save
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => setEditingId(null)}
                      className="text-xs"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <div
                    className="flex-1 cursor-pointer"
                    onClick={() => {
                      setEditingId(template.id);
                      setEditName(template.task_name);
                      setEditDesc(template.description || '');
                    }}
                  >
                    <p className="text-sm font-medium text-gray-900">
                      {template.task_name}
                    </p>
                    {template.description && (
                      <p className="mt-0.5 text-xs text-gray-500">{template.description}</p>
                    )}
                  </div>
                  <button
                    onClick={() => handleDelete(template.id)}
                    className="rounded p-1 text-gray-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </>
              )}
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
