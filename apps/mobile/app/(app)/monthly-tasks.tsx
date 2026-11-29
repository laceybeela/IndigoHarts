import { useState, useMemo, useCallback } from 'react';
import { View, Text, SectionList, Pressable, RefreshControl } from 'react-native';
import { useAuth } from '@indigo-harts/hooks';
import { getAllMonthlyTasksWithCompletions, toggleMonthlyTaskCompletion } from '@indigo-harts/services';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, LoadingSpinner, EmptyState } from '@/components/ui';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

function getCurrentYearMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function formatMonth(yearMonth: string) {
  const [year, month] = yearMonth.split('-');
  const date = new Date(Number(year), Number(month) - 1);
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

interface MonthlyTask {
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

function formatCompletionDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

function TaskItem({
  task,
  yearMonth,
  userId,
}: {
  task: MonthlyTask;
  yearMonth: string;
  userId: string;
}) {
  const { client } = useAuth();
  const qc = useQueryClient();
  const toggle = useMutation({
    mutationFn: () => toggleMonthlyTaskCompletion(client, task.id, yearMonth, userId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['monthly-tasks-all', yearMonth] });
    },
  });

  const isCompleted = !!task.completion;

  const completedByName = task.completion?.completed_by_user?.name;
  const completedAt = task.completion?.completed_at;

  return (
    <Pressable onPress={() => toggle.mutate()}>
      <Card className="mb-2">
        <View className="flex-row items-center gap-3">
          <View
            className={`h-6 w-6 items-center justify-center rounded-full border-2 ${
              isCompleted ? 'border-sage-500 bg-sage-500' : 'border-gray-300'
            }`}
          >
            {isCompleted && (
              <Text className="text-xs font-bold text-white">✓</Text>
            )}
          </View>
          <View className="flex-1">
            <Text
              className={`font-poppins-medium text-sm ${
                isCompleted ? 'text-gray-400 line-through' : 'text-gray-900'
              }`}
            >
              {task.task_name}
            </Text>
            {task.description && !isCompleted && (
              <Text className="mt-0.5 font-poppins-regular text-xs text-gray-500">
                {task.description}
              </Text>
            )}
            {isCompleted && completedByName && (
              <Text className="mt-0.5 font-poppins-regular text-xs text-sage-600">
                {completedByName} · {completedAt ? formatCompletionDate(completedAt) : ''}
              </Text>
            )}
          </View>
        </View>
      </Card>
    </Pressable>
  );
}

export default function MonthlyTasksScreen() {
  const { client, user } = useAuth();
  const insets = useSafeAreaInsets();
  const [yearMonth, setYearMonth] = useState(getCurrentYearMonth);

  const {
    data: tasks,
    isLoading,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ['monthly-tasks-all', yearMonth],
    queryFn: () => getAllMonthlyTasksWithCompletions(client, yearMonth),
    staleTime: 2 * 60 * 1000,
    enabled: !!user,
  });

  // Group tasks by property
  const sections = useMemo(() => {
    if (!tasks?.length) return [];

    const grouped = new Map<string, { title: string; data: MonthlyTask[] }>();
    for (const task of tasks as MonthlyTask[]) {
      const propertyName = task.property?.name || 'Unknown Property';
      const propertyId = task.property?.id || 'unknown';
      if (!grouped.has(propertyId)) {
        grouped.set(propertyId, { title: propertyName, data: [] });
      }
      grouped.get(propertyId)!.data.push(task);
    }

    return Array.from(grouped.values());
  }, [tasks]);

  const onRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  // Navigate months
  const goToPrevMonth = () => {
    const [y, m] = yearMonth.split('-').map(Number);
    const prev = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
    setYearMonth(prev);
  };

  const goToNextMonth = () => {
    const [y, m] = yearMonth.split('-').map(Number);
    const next = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
    setYearMonth(next);
  };

  if (isLoading) return <LoadingSpinner />;

  // Calculate completion stats
  const totalTasks = (tasks as MonthlyTask[] | undefined)?.length || 0;
  const completedTasks = (tasks as MonthlyTask[] | undefined)?.filter((t) => t.completion).length || 0;

  return (
    <View className="flex-1 bg-warm-white">
      <View
        className="border-b border-gray-100 bg-white px-4 pb-3"
        style={{ paddingTop: insets.top + 8 }}
      >
        <Text className="font-poppins-bold text-xl text-gray-900">
          Monthly Tasks
        </Text>

        {/* Month selector */}
        <View className="mt-2 flex-row items-center justify-between">
          <Pressable onPress={goToPrevMonth} className="px-3 py-1">
            <Text className="font-poppins-semibold text-lg text-sage-600">←</Text>
          </Pressable>
          <Text className="font-poppins-semibold text-base text-gray-700">
            {formatMonth(yearMonth)}
          </Text>
          <Pressable onPress={goToNextMonth} className="px-3 py-1">
            <Text className="font-poppins-semibold text-lg text-sage-600">→</Text>
          </Pressable>
        </View>

        {/* Progress */}
        {totalTasks > 0 && (
          <View className="mt-2">
            <Text className="font-poppins-medium text-xs text-gray-500">
              {completedTasks}/{totalTasks} completed
            </Text>
            <View className="mt-1 h-1.5 overflow-hidden rounded-full bg-gray-100">
              <View
                className="h-full rounded-full bg-sage-500"
                style={{ width: `${(completedTasks / totalTasks) * 100}%` }}
              />
            </View>
          </View>
        )}
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TaskItem task={item} yearMonth={yearMonth} userId={user!.id} />
        )}
        renderSectionHeader={({ section }) => (
          <Text className="mb-2 mt-4 font-poppins-semibold text-sm uppercase tracking-wide text-gray-500">
            {section.title}
          </Text>
        )}
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        ListEmptyComponent={
          <EmptyState
            icon="📋"
            title="No Monthly Tasks"
            message="No monthly tasks have been set up yet."
          />
        }
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={onRefresh}
            tintColor="#7D9132"
          />
        }
      />
    </View>
  );
}
