import { useState } from 'react';
import { View, Text, ScrollView, Alert, Image, Dimensions, Pressable } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useCleaningJob, useUpdateJobStatus, useDeclineJob, useAuth } from '@indigo-harts/hooks';
import { getPropertyPhotoUrl } from '@indigo-harts/services';
import { JobStatus, type JobChecklistItem } from '@indigo-harts/types';
import ImageViewing from 'react-native-image-viewing';
import {
  ScreenHeader,
  Card,
  Button,
  StatusBadge,
  ChecklistItem,
  LoadingSpinner,
} from '@/components/ui';
import { useToggleChecklistItem } from '@/hooks/use-toggle-checklist-item';

function formatDateTime(dateStr: string | null) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatDate(dateStr: string) {
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function InfoRow({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null;
  return (
    <View className="flex-row items-start justify-between py-1.5">
      <Text className="font-poppins-medium text-sm text-gray-500">{label}</Text>
      <Text className="ml-4 flex-1 text-right font-poppins-regular text-sm text-gray-800">
        {value}
      </Text>
    </View>
  );
}

const PHOTO_SIZE = Dimensions.get('window').width * 0.6;

export default function JobDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: job, isLoading } = useCleaningJob(id);
  const { client } = useAuth();
  const updateStatus = useUpdateJobStatus();
  const decline = useDeclineJob();
  const toggleItem = useToggleChecklistItem();
  const [lightboxVisible, setLightboxVisible] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  if (isLoading || !job) return <LoadingSpinner />;

  const property = job.property;
  const photos = (property?.photos ?? []) as Array<{ id: string; storage_path: string; caption?: string | null }>;
  const checklists = (job.job_checklists ?? []) as Array<{ id: string; checklist_name: string; items: JobChecklistItem[] }>;
  const isInProgress = job.status === JobStatus.InProgress;

  const handleStatusAction = () => {
    if (job.status === JobStatus.Assigned) {
      updateStatus.mutate({ id: job.id, status: JobStatus.Accepted });
    } else if (job.status === JobStatus.Accepted) {
      updateStatus.mutate({ id: job.id, status: JobStatus.InProgress });
    } else if (job.status === JobStatus.InProgress) {
      Alert.alert(
        'Mark Complete',
        'Are you sure you want to mark this job as complete?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Complete',
            onPress: () =>
              updateStatus.mutate({ id: job.id, status: JobStatus.Completed }),
          },
        ]
      );
    }
  };

  const handleDecline = () => {
    Alert.alert(
      'Decline Job',
      'Are you sure you want to decline this job? The admin will be notified.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Decline',
          style: 'destructive',
          onPress: () => decline.mutate({ id: job.id }),
        },
      ]
    );
  };

  const statusAction = {
    [JobStatus.Assigned]: { title: 'Accept Job', variant: 'primary' as const },
    [JobStatus.Accepted]: { title: 'Start Cleaning', variant: 'accent' as const },
    [JobStatus.InProgress]: { title: 'Mark Complete', variant: 'primary' as const },
    [JobStatus.Completed]: null,
    [JobStatus.Declined]: null,
  };

  const action = statusAction[job.status as JobStatus];
  const canDecline = job.status === JobStatus.Assigned;

  return (
    <View className="flex-1 bg-warm-white">
      <ScreenHeader title="Job Details" showBack />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        {/* Status Action */}
        {action ? (
          <View className={canDecline ? 'gap-2' : ''}>
            <Button
              title={action.title}
              variant={action.variant}
              onPress={handleStatusAction}
              loading={updateStatus.isPending}
              fullWidth
            />
            {canDecline && (
              <Button
                title="Decline Job"
                variant="ghost"
                onPress={handleDecline}
                loading={decline.isPending}
                fullWidth
              />
            )}
          </View>
        ) : job.status === JobStatus.Completed ? (
          <View className="items-center rounded-[16px] bg-green-50 px-4 py-4">
            <Text className="text-2xl">✅</Text>
            <Text className="mt-1 font-poppins-semibold text-base text-green-700">
              Job Completed
            </Text>
          </View>
        ) : (
          <View className="items-center rounded-[16px] bg-red-50 px-4 py-4">
            <Text className="mt-1 font-poppins-semibold text-base text-red-700">
              Job Declined
            </Text>
          </View>
        )}

        {/* Same-Day Turnover Badge */}
        {(job as Record<string, unknown>).is_same_day_turnover && (() => {
          const checkoutTime = (job as Record<string, unknown>).checkout_time as string | null;
          const checkinTime = (job as Record<string, unknown>).checkin_time as string | null;
          return (
            <View className="mt-4 items-center rounded-[12px] bg-orange-50 px-4 py-2.5">
              <Text className="font-poppins-semibold text-sm text-orange-700">
                Same-Day Turnover
              </Text>
              {(checkoutTime || checkinTime) && (
                <Text className="mt-1 font-poppins-regular text-xs text-orange-600">
                  {checkoutTime
                    ? `Checkout: ${new Date(`1970-01-01T${checkoutTime}`).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`
                    : ''}
                  {checkoutTime && checkinTime ? '  ·  ' : ''}
                  {checkinTime
                    ? `Check-in: ${new Date(`1970-01-01T${checkinTime}`).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`
                    : ''}
                </Text>
              )}
            </View>
          );
        })()}

        {/* Job Info */}
        <Card className="mt-4">
          <View className="mb-3 flex-row items-center justify-between">
            <Text className="font-poppins-semibold text-base text-gray-900">
              Job Info
            </Text>
            <StatusBadge status={job.status} />
          </View>
          <InfoRow label="Scheduled" value={formatDate(job.scheduled_date)} />
          <InfoRow label="Accepted" value={formatDateTime(job.accepted_at)} />
          <InfoRow label="Started" value={formatDateTime(job.started_at)} />
          <InfoRow label="Completed" value={formatDateTime(job.completed_at)} />
        </Card>

        {/* Property Info */}
        {property && (
          <Card className="mt-4">
            <Text className="mb-3 font-poppins-semibold text-base text-gray-900">
              Property
            </Text>
            <InfoRow label="Name" value={property.name} />
            <InfoRow label="Address" value={property.address} />
            <InfoRow
              label="Beds / Baths"
              value={`${property.bedrooms} bed · ${property.bathrooms} bath`}
            />
            <InfoRow label="Entry Code" value={property.entry_code} />
            <InfoRow label="Lockbox Code" value={property.lockbox_code} />
            {property.wifi_name && (
              <InfoRow
                label="WiFi"
                value={`${property.wifi_name} / ${property.wifi_password ?? ''}`}
              />
            )}
            {property.notes && (
              <View className="mt-2 rounded-[8px] bg-sage-50 p-3">
                <Text className="font-poppins-medium text-xs text-sage-700">
                  Notes
                </Text>
                <Text className="mt-1 font-poppins-regular text-sm text-gray-700">
                  {property.notes}
                </Text>
              </View>
            )}
          </Card>
        )}

        {/* Property Photos */}
        {photos.length > 0 && (
          <Card className="mt-4">
            <Text className="mb-3 font-poppins-semibold text-base text-gray-900">
              Property Photos
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 12 }}
            >
              {photos.map((photo, index) => (
                <Pressable
                  key={photo.id}
                  onPress={() => {
                    setLightboxIndex(index);
                    setLightboxVisible(true);
                  }}
                >
                  <Image
                    source={{ uri: getPropertyPhotoUrl(client, photo.storage_path) }}
                    style={{ width: PHOTO_SIZE, height: PHOTO_SIZE, borderRadius: 12 }}
                    resizeMode="cover"
                  />
                  {photo.caption && (
                    <Text className="mt-1 font-poppins-regular text-xs text-gray-500">
                      {photo.caption}
                    </Text>
                  )}
                </Pressable>
              ))}
            </ScrollView>
          </Card>
        )}

        <ImageViewing
          images={photos.map((p) => ({ uri: getPropertyPhotoUrl(client, p.storage_path) }))}
          imageIndex={lightboxIndex}
          visible={lightboxVisible}
          onRequestClose={() => setLightboxVisible(false)}
        />

        {/* Checklists */}
        {checklists.map((checklist) => {
          const items = checklist.items ?? [];
          const completedCount = items.filter((i) => i.is_completed).length;

          return (
            <Card key={checklist.id} className="mt-4">
              <View className="mb-2 flex-row items-center justify-between">
                <Text className="font-poppins-semibold text-base text-gray-900">
                  {checklist.checklist_name}
                </Text>
                <Text className="font-poppins-medium text-xs text-gray-500">
                  {completedCount}/{items.length}
                </Text>
              </View>

              {/* Progress bar */}
              <View className="mb-3 h-1.5 overflow-hidden rounded-full bg-gray-100">
                <View
                  className="h-full rounded-full bg-sage-500"
                  style={{
                    width: items.length
                      ? `${(completedCount / items.length) * 100}%`
                      : '0%',
                  }}
                />
              </View>

              {items.map((item) => (
                <ChecklistItem
                  key={item.id}
                  taskName={item.task_name}
                  isCompleted={item.is_completed}
                  disabled={!isInProgress}
                  onToggle={() =>
                    toggleItem.mutate({
                      itemId: item.id,
                      completed: !item.is_completed,
                    })
                  }
                />
              ))}
            </Card>
          );
        })}
      </ScrollView>
    </View>
  );
}
