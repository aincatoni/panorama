import { useCallback, useLayoutEffect, useMemo, useState } from 'react';
import {
  ActionSheetIOS,
  Alert,
  Image,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { AccessibleButton } from '../../components/AccessibleButton';
import { CategoryChip } from '../../components/CategoryChip';
import { EmptyState } from '../../components/EmptyState';
import { EventCard } from '../../components/EventCard';
import { PermissionRationaleModal } from '../../components/PermissionRationaleModal';
import { SkeletonList } from '../../components/SkeletonList';
import { WeatherBadge } from '../../components/WeatherBadge';
import { appContainer } from '../../composition';
import { TEST_IDS } from '../../constants/testIds';
import { formatEventDetailDateRange } from '../../domain/dateFormat';
import { getErrorMessage, isAppError } from '../../domain/errors';
import { canConfirmGoing, formatAttendeesCount, isEventOwner } from '../../domain/eventRules';
import { useAppTheme } from '../../hooks/useAppTheme';
import { useAuth } from '../../hooks/useAuth';
import {
  useCalendarLinksQuery,
  useConnectGoogleCalendarMutation,
  useExportEventToCalendarMutation,
  useExportEventToGoogleCalendarMutation,
} from '../../hooks/useCalendar';
import { useEventMutations } from '../../hooks/useEventMutation';
import {
  useEventDetailQuery,
  useSimilarEventsQuery,
} from '../../hooks/useEvents';
import { useRsvpOptimistic } from '../../hooks/useRsvpOptimistic';
import { useEventWeatherQuery } from '../../hooks/useWeather';
import { CATEGORY_META, getCategoryStyle } from '../../theme/categories';
import { MIN_TOUCH_TARGET, RADIUS, SPACING } from '../../theme/spacing';
import { TYPOGRAPHY } from '../../theme/typography';
import type { AttendanceStatus } from '../../types/event';

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const eventId = id ?? '';
  const navigation = useNavigation();
  const router = useRouter();
  const { session } = useAuth();
  const { scheme, colors, isDark, fontScale } = useAppTheme();
  const userId = session?.userId ?? '';

  const eventQuery = useEventDetailQuery(eventId);
  const event = eventQuery.data;
  const similarQuery = useSimilarEventsQuery(event);
  const weatherQuery = useEventWeatherQuery(event);
  const rsvpMutation = useRsvpOptimistic(eventId);
  const { cancelMutation, deleteMutation } = useEventMutations();
  const linksQuery = useCalendarLinksQuery();
  const exportCalendarMutation = useExportEventToCalendarMutation();
  const connectGoogleMutation = useConnectGoogleCalendarMutation();
  const exportGoogleCalendarMutation = useExportEventToGoogleCalendarMutation();

  const [calendarFeedback, setCalendarFeedback] = useState<string | null>(null);
  const [calendarError, setCalendarError] = useState<string | null>(null);
  const [rationaleVisible, setRationaleVisible] = useState(false);
  const [permissionBlocked, setPermissionBlocked] = useState(false);

  const isOwner = event ? isEventOwner(event, userId) : false;
  const isLinkedToCalendar = useMemo(
    () =>
      (linksQuery.data ?? []).some(
        (link) => link.provider === 'ios_eventkit' && link.eventId === eventId
      ),
    [linksQuery.data, eventId]
  );
  const isLinkedToGoogleCalendar = useMemo(
    () =>
      (linksQuery.data ?? []).some(
        (link) => link.provider === 'google_calendar' && link.eventId === eventId
      ),
    [linksQuery.data, eventId]
  );

  const handleShare = useCallback(async () => {
    if (!event) {
      return;
    }
    const when = formatEventDetailDateRange(event.startsAt, event.endsAt);
    const where = event.address ?? event.locationName ?? 'Ubicación por confirmar';
    await Share.share({
      title: event.title,
      message: `${event.title}\n${when}\n${where}\n\nOrganizado en Panorama`,
    });
  }, [event]);

  const runCalendarExport = useCallback(async () => {
    if (!event) {
      return;
    }
    setCalendarFeedback(null);
    setCalendarError(null);
    try {
      const result = await exportCalendarMutation.mutateAsync(event);
      void appContainer.haptics.notify('success');
      setCalendarFeedback(
        result.action === 'updated'
          ? 'Actualizado en Calendario iOS.'
          : 'Exportado a Calendario iOS.'
      );
    } catch (err) {
      if (isAppError(err) && err.code === 'PERMISSION_BLOCKED') {
        setPermissionBlocked(true);
        setRationaleVisible(true);
      } else {
        setCalendarError(getErrorMessage(err));
      }
    }
  }, [event, exportCalendarMutation]);

  const handleExportCalendar = useCallback(async () => {
    setCalendarFeedback(null);
    setCalendarError(null);
    try {
      const status = await appContainer.calendarService.getPermissionStatus();
      if (status.granted) {
        await runCalendarExport();
        return;
      }
      setPermissionBlocked(!status.canAskAgain);
      setRationaleVisible(true);
    } catch (err) {
      setCalendarError(getErrorMessage(err));
    }
  }, [runCalendarExport]);

  const handleSyncGoogleCalendar = useCallback(async () => {
    if (!event) {
      return;
    }
    setCalendarFeedback(null);
    setCalendarError(null);
    try {
      const status = await appContainer.googleCalendarAdapter.getConnectionStatus();
      if (!status.connected) {
        await connectGoogleMutation.mutateAsync();
      }
      const result = await exportGoogleCalendarMutation.mutateAsync(event);
      void appContainer.haptics.notify('success');
      setCalendarFeedback(
        result.action === 'updated'
          ? 'Actualizado en Google Calendar.'
          : 'Sincronizado con Google Calendar.'
      );
    } catch (err) {
      setCalendarError(getErrorMessage(err));
    }
  }, [event, connectGoogleMutation, exportGoogleCalendarMutation]);

  const confirmCancelEvent = useCallback(() => {
    if (!event) {
      return;
    }
    Alert.alert(
      'Cancelar panorama',
      'El panorama quedará marcado como cancelado para todos los asistentes.',
      [
        { text: 'Volver', style: 'cancel' },
        {
          text: 'Cancelar panorama',
          style: 'destructive',
          onPress: () => {
            void cancelMutation.mutateAsync(event.id);
          },
        },
      ]
    );
  }, [event, cancelMutation]);

  const confirmDeleteEvent = useCallback(() => {
    if (!event) {
      return;
    }
    Alert.alert(
      'Eliminar panorama',
      'Esta acción eliminará el panorama de forma permanente.',
      [
        { text: 'Volver', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            await deleteMutation.mutateAsync(event.id);
            router.back();
          },
        },
      ]
    );
  }, [event, deleteMutation, router]);

  const openActionSheet = useCallback(() => {
    if (!event) {
      return;
    }

    const calendarOption = isLinkedToCalendar
      ? 'Actualizar en Calendario iOS'
      : 'Exportar a Calendario iOS';
    const googleCalendarOption = isLinkedToGoogleCalendar
      ? 'Actualizar en Google Calendar'
      : 'Sincronizar con Google Calendar';

    if (isOwner) {
      const options = [
        'Editar panorama',
        'Compartir panorama',
        calendarOption,
        googleCalendarOption,
        'Cancelar panorama',
        'Eliminar panorama',
        'Cerrar',
      ];
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options,
          destructiveButtonIndex: 5,
          cancelButtonIndex: 6,
          title: event.title,
        },
        (index) => {
          if (index === 0) {
            router.push(`/event/form?eventId=${event.id}`);
          } else if (index === 1) {
            void handleShare();
          } else if (index === 2) {
            void handleExportCalendar();
          } else if (index === 3) {
            void handleSyncGoogleCalendar();
          } else if (index === 4) {
            confirmCancelEvent();
          } else if (index === 5) {
            confirmDeleteEvent();
          }
        }
      );
      return;
    }

    const options = [
      'Compartir panorama',
      calendarOption,
      googleCalendarOption,
      'Cerrar',
    ];
    ActionSheetIOS.showActionSheetWithOptions(
      {
        options,
        cancelButtonIndex: 3,
        title: event.title,
      },
      (index) => {
        if (index === 0) {
          void handleShare();
        } else if (index === 1) {
          void handleExportCalendar();
        } else if (index === 2) {
          void handleSyncGoogleCalendar();
        }
      }
    );
  }, [
    event,
    isOwner,
    isLinkedToCalendar,
    isLinkedToGoogleCalendar,
    router,
    handleShare,
    handleExportCalendar,
    handleSyncGoogleCalendar,
    confirmCancelEvent,
    confirmDeleteEvent,
  ]);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: event
        ? () => (
            <Pressable
              onPress={openActionSheet}
              testID={TEST_IDS.eventDetail.moreActionsButton}
              accessibilityRole="button"
              accessibilityLabel="Más acciones del panorama"
              style={({ pressed }) => [
                styles.headerAction,
                { opacity: pressed ? 0.6 : 1 },
              ]}
            >
              <Ionicons
                name="ellipsis-horizontal"
                size={22}
                color={colors.textPrimary}
              />
            </Pressable>
          )
        : undefined,
    });
  }, [navigation, event, openActionSheet, colors.textPrimary]);

  if (eventQuery.isLoading) {
    return (
      <ScrollView
        key={`fs-${fontScale}`}
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
      >
        <SkeletonList count={2} />
      </ScrollView>
    );
  }

  if (eventQuery.isError || !event) {
    return (
      <View key={`fs-${fontScale}`} style={[styles.container, styles.centered, { backgroundColor: colors.background }]}>
        <EmptyState
          icon="alert-circle-outline"
          title="No encontramos este panorama"
          description={
            eventQuery.error
              ? getErrorMessage(eventQuery.error)
              : 'Es posible que haya sido eliminado.'
          }
          actionLabel="Volver"
          onAction={() => router.back()}
        />
      </View>
    );
  }

  const categoryMeta = CATEGORY_META[event.category];
  const categoryStyle = getCategoryStyle(event.category, scheme);
  const canGo = canConfirmGoing(event);

  const handleRsvp = (status: AttendanceStatus) => {
    rsvpMutation.mutate(status, {
      onSuccess: () => {
        void appContainer.haptics.notify('success');
      },
    });
  };

  return (
    <ScrollView
      key={`fs-${fontScale}`}
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      {event.coverImageUrl ? (
        <Image
          source={{ uri: event.coverImageUrl }}
          style={styles.cover}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
        />
      ) : (
        <View
          style={[
            styles.cover,
            styles.bannerFallback,
            { backgroundColor: categoryStyle.bannerBg },
          ]}
        >
          <Ionicons name={categoryMeta.icon} size={48} color={categoryStyle.bannerText} />
          <Text style={[TYPOGRAPHY.callout, { color: categoryStyle.bannerText }]}>
            {categoryMeta.label}
          </Text>
        </View>
      )}

      <View style={styles.metaRow}>
        <CategoryChip category={event.category} compact />
        {event.status === 'cancelled' ? (
          <Text style={[TYPOGRAPHY.footnote, { color: colors.destructiveText, fontWeight: '700' }]}>
            CANCELADO
          </Text>
        ) : null}
        {isLinkedToCalendar ? (
          <View
            style={[
              styles.calendarPill,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[TYPOGRAPHY.caption, { color: colors.successText, fontWeight: '600' }]}>
              ✓ En Calendario iOS
            </Text>
          </View>
        ) : null}
        {isLinkedToGoogleCalendar ? (
          <View
            style={[
              styles.calendarPill,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[TYPOGRAPHY.caption, { color: colors.successText, fontWeight: '600' }]}>
              ✓ En Google Calendar
            </Text>
          </View>
        ) : null}
      </View>

      <Text
        testID={TEST_IDS.eventDetail.title}
        accessibilityRole="header"
        style={[TYPOGRAPHY.title1, { color: colors.textPrimary }]}
      >
        {event.title}
      </Text>

      <View style={styles.infoRow}>
        <Ionicons name="time-outline" size={18} color={colors.link} />
        <Text style={[TYPOGRAPHY.callout, { color: colors.link, fontWeight: '600', flex: 1 }]}>
          {formatEventDetailDateRange(event.startsAt, event.endsAt)}
        </Text>
      </View>

      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
          },
        ]}
      >
        <View style={styles.rsvpHeader}>
          <Text style={[TYPOGRAPHY.headline, { color: colors.textPrimary }]}>
            Tu asistencia
          </Text>
          <Text style={[TYPOGRAPHY.footnote, { color: colors.textSecondary }]}>
            {formatAttendeesCount(event.goingCount, event.capacity)}
          </Text>
        </View>

        <View style={styles.rsvpButtons}>
          <AccessibleButton
            label="Voy"
            variant={event.userAttendance === 'going' ? 'primary' : 'secondary'}
            disabled={!canGo && event.userAttendance !== 'going'}
            onPress={() => handleRsvp('going')}
            testID={TEST_IDS.eventDetail.rsvpGoing}
            style={styles.rsvpButton}
          />
          <AccessibleButton
            label="Me interesa"
            variant={event.userAttendance === 'interested' ? 'primary' : 'secondary'}
            disabled={event.status !== 'scheduled'}
            onPress={() => handleRsvp('interested')}
            testID={TEST_IDS.eventDetail.rsvpInterested}
            style={styles.rsvpButtonWide}
          />
          <AccessibleButton
            label="No voy"
            variant={event.userAttendance === 'not_going' ? 'primary' : 'secondary'}
            onPress={() => handleRsvp('not_going')}
            testID={TEST_IDS.eventDetail.rsvpNotGoing}
            style={styles.rsvpButton}
          />
        </View>

        {rsvpMutation.isError ? (
          <Text
            testID={TEST_IDS.eventDetail.rsvpError}
            accessibilityLiveRegion="polite"
            style={[TYPOGRAPHY.footnote, { color: colors.destructiveText }]}
          >
            {getErrorMessage(rsvpMutation.error)}
          </Text>
        ) : null}
      </View>

      {event.latitude !== null && event.longitude !== null ? (
        <WeatherBadge
          weather={weatherQuery.data}
          isLoading={weatherQuery.isLoading}
          isError={weatherQuery.isError}
          testID={TEST_IDS.eventDetail.weatherBadge}
        />
      ) : null}

      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
          },
        ]}
      >
        <View style={styles.infoRow}>
          <Ionicons name="location-outline" size={18} color={colors.textSecondary} />
          <View style={styles.flex}>
            <Text style={[TYPOGRAPHY.headline, { color: colors.textPrimary }]}>
              {event.locationName ?? 'Ubicación'}
            </Text>
            <Text style={[TYPOGRAPHY.subheadline, { color: colors.textSecondary }]}>
              {event.address ?? 'Dirección por confirmar'}
            </Text>
          </View>
        </View>

        {event.latitude !== null && event.longitude !== null ? (
          <AccessibleButton
            label="Cómo llegar en Apple Maps"
            variant="secondary"
            icon="navigate-outline"
            onPress={() => {
              if (event.latitude !== null && event.longitude !== null) {
                void appContainer.locationService.openDirectionsInAppleMaps(
                  event.latitude,
                  event.longitude,
                  event.locationName ?? event.title
                );
              }
            }}
            testID={TEST_IDS.eventDetail.mapsButton}
          />
        ) : null}
      </View>

      <View style={styles.quickActions}>
        <AccessibleButton
          label="Compartir panorama"
          variant="secondary"
          icon="share-outline"
          onPress={() => {
            void handleShare();
          }}
          testID={TEST_IDS.eventDetail.shareButton}
        />
        <AccessibleButton
          label={
            isLinkedToCalendar
              ? 'Actualizar en Calendario iOS'
              : 'Exportar a Calendario iOS'
          }
          variant="secondary"
          icon="calendar-outline"
          loading={exportCalendarMutation.isPending}
          onPress={() => {
            void handleExportCalendar();
          }}
          testID={TEST_IDS.eventDetail.exportCalendarButton}
        />
        {calendarFeedback ? (
          <Text
            accessibilityLiveRegion="polite"
            style={[TYPOGRAPHY.footnote, { color: colors.successText }]}
          >
            {calendarFeedback}
          </Text>
        ) : null}
        {calendarError ? (
          <Text
            accessibilityLiveRegion="polite"
            style={[TYPOGRAPHY.footnote, { color: colors.destructiveText }]}
          >
            {calendarError}
          </Text>
        ) : null}
      </View>

      {event.description.trim().length > 0 ? (
        <View style={styles.section}>
          <Text
            accessibilityRole="header"
            style={[TYPOGRAPHY.title3, { color: colors.textPrimary }]}
          >
            Acerca del panorama
          </Text>
          <Text style={[TYPOGRAPHY.body, { color: colors.textPrimary }]}>
            {event.description}
          </Text>
        </View>
      ) : null}

      {(similarQuery.data ?? []).length > 0 ? (
        <View style={styles.section} testID={TEST_IDS.eventDetail.similarSection}>
          <Text
            accessibilityRole="header"
            style={[TYPOGRAPHY.title3, { color: colors.textPrimary }]}
          >
            Panoramas similares
          </Text>
          {(similarQuery.data ?? []).map((similar) => (
            <EventCard
              key={similar.id}
              event={similar}
              onPress={() => router.push(`/event/${similar.id}`)}
            />
          ))}
        </View>
      ) : null}

      <PermissionRationaleModal
        visible={rationaleVisible}
        icon="calendar-outline"
        title={
          permissionBlocked
            ? 'Calendario bloqueado en Ajustes'
            : 'Exportar a Calendario de iOS'
        }
        message={
          permissionBlocked
            ? 'Habilita el permiso de Calendario en Ajustes de iOS para guardar este panorama.'
            : 'Panorama guardará este evento en tu Calendario iOS y mantendrá un vínculo para actualizarlo sin duplicados.'
        }
        blocked={permissionBlocked}
        confirmLabel="Permitir calendario"
        onConfirm={() => {
          setRationaleVisible(false);
          void runCalendarExport();
        }}
        onOpenSettings={() => {
          setRationaleVisible(false);
          void appContainer.locationService.openSettings();
        }}
        onCancel={() => setRationaleVisible(false)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  centered: {
    padding: SPACING.lg,
    justifyContent: 'center',
  },
  content: {
    padding: SPACING.md,
    gap: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  headerAction: {
    minWidth: MIN_TOUCH_TARGET,
    minHeight: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cover: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: RADIUS.lg,
  },
  bannerFallback: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flexWrap: 'wrap',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  card: {
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    gap: SPACING.sm + 4,
  },
  rsvpHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.xs,
  },
  rsvpButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  rsvpButton: {
    flex: 0.9,
    minWidth: 84,
    paddingHorizontal: SPACING.sm,
  },
  rsvpButtonWide: {
    flex: 1.35,
    minWidth: 112,
    paddingHorizontal: SPACING.sm,
  },
  calendarPill: {
    borderRadius: RADIUS.pill,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
  },
  quickActions: {
    gap: SPACING.sm,
  },
  section: {
    gap: SPACING.sm + 4,
    marginTop: SPACING.xs,
  },
});
