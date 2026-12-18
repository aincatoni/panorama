import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AccessibleButton } from '../../components/AccessibleButton';
import { EmptyState } from '../../components/EmptyState';
import { PermissionRationaleModal } from '../../components/PermissionRationaleModal';
import { appContainer } from '../../composition';
import { TEST_IDS } from '../../constants/testIds';
import { formatEventCardDate } from '../../domain/dateFormat';
import { getErrorMessage, isAppError } from '../../domain/errors';
import { useAppTheme } from '../../hooks/useAppTheme';
import { useAuth } from '../../hooks/useAuth';
import {
  useCalendarLinksQuery,
  useExportEventToCalendarMutation,
  useImportExternalEventMutation,
  useUpcomingExternalEventsQuery,
} from '../../hooks/useCalendar';
import { useEventsInfiniteQuery } from '../../hooks/useEvents';
import type { ExternalCalendarEvent } from '../../ports/calendar';
import { RADIUS, SPACING } from '../../theme/spacing';
import { TYPOGRAPHY } from '../../theme/typography';
import type { Event } from '../../types/event';

export default function CalendarScreen() {
  const { colors, isDark } = useAppTheme();
  const { session } = useAuth();
  const userId = session?.userId ?? '';

  const [loadUpcoming, setLoadUpcoming] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [rationaleVisible, setRationaleVisible] = useState(false);
  const [permissionBlocked, setPermissionBlocked] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => Promise<void>) | null>(null);

  const eventsQuery = useEventsInfiniteQuery({ organizerId: userId, status: 'scheduled' });
  const linksQuery = useCalendarLinksQuery();
  const upcomingQuery = useUpcomingExternalEventsQuery(loadUpcoming);
  const exportMutation = useExportEventToCalendarMutation();
  const importMutation = useImportExternalEventMutation();

  const myEvents = useMemo<Event[]>(
    () => eventsQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [eventsQuery.data]
  );

  const linkedEventIds = useMemo(
    () => new Set((linksQuery.data ?? []).map((link) => link.eventId)),
    [linksQuery.data]
  );

  const linkedExternalIds = useMemo(
    () => new Set((linksQuery.data ?? []).map((link) => link.externalEventId)),
    [linksQuery.data]
  );

  const withCalendarPermission = async (action: () => Promise<void>) => {
    setErrorText(null);
    setFeedback(null);
    try {
      const status = await appContainer.calendarService.getPermissionStatus();
      if (status.granted) {
        await action();
        return;
      }
      setPermissionBlocked(!status.canAskAgain);
      setPendingAction(() => action);
      setRationaleVisible(true);
    } catch (err) {
      setErrorText(getErrorMessage(err));
    }
  };

  const handleExport = async (event: Event) => {
    try {
      const result = await exportMutation.mutateAsync(event);
      void appContainer.haptics.notify('success');
      setFeedback(
        result.action === 'updated'
          ? `"${event.title}" actualizado en tu Calendario iOS.`
          : `"${event.title}" exportado a tu Calendario iOS.`
      );
    } catch (err) {
      if (isAppError(err) && err.code === 'PERMISSION_BLOCKED') {
        setPermissionBlocked(true);
        setRationaleVisible(true);
      } else {
        setErrorText(getErrorMessage(err));
      }
    }
  };

  const handleImport = async (external: ExternalCalendarEvent) => {
    setErrorText(null);
    setFeedback(null);
    try {
      const created = await importMutation.mutateAsync(external);
      void appContainer.haptics.notify('success');
      setFeedback(`"${created.title}" importado a tus panoramas.`);
    } catch (err) {
      setErrorText(getErrorMessage(err));
    }
  };

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      {feedback ? (
        <View
          style={[
            styles.banner,
            { backgroundColor: colors.surface, borderColor: colors.successText },
          ]}
        >
          <Ionicons name="checkmark-circle-outline" size={18} color={colors.successText} />
          <Text style={[TYPOGRAPHY.subheadline, { color: colors.successText, flex: 1 }]}>
            {feedback}
          </Text>
        </View>
      ) : null}

      {errorText ? (
        <View
          style={[
            styles.banner,
            { backgroundColor: colors.surface, borderColor: colors.destructiveText },
          ]}
        >
          <Ionicons name="alert-circle-outline" size={18} color={colors.destructiveText} />
          <Text style={[TYPOGRAPHY.subheadline, { color: colors.destructiveText, flex: 1 }]}>
            {errorText}
          </Text>
        </View>
      ) : null}

      <View style={styles.section} testID={TEST_IDS.calendar.exportList}>
        <Text
          accessibilityRole="header"
          style={[TYPOGRAPHY.title2, { color: colors.textPrimary }]}
        >
          Exportar a Calendario iOS (EventKit)
        </Text>
        <Text style={[TYPOGRAPHY.subheadline, { color: colors.textSecondary }]}>
          Los eventos exportados mantienen un vínculo local para actualizarse sin duplicados.
        </Text>

        {myEvents.length === 0 ? (
          <EmptyState
            icon="calendar-outline"
            title="Sin panoramas propios programados"
            description="Crea un panorama en la pestaña Explorar para exportarlo al calendario de tu iPhone."
          />
        ) : (
          myEvents.map((event) => {
            const isLinked = linkedEventIds.has(event.id);
            return (
              <View
                key={event.id}
                style={[
                  styles.card,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
                  },
                ]}
              >
                <View style={styles.cardHeader}>
                  <Text style={[TYPOGRAPHY.headline, { color: colors.textPrimary, flex: 1 }]}>
                    {event.title}
                  </Text>
                  {isLinked ? (
                    <Text style={[TYPOGRAPHY.footnote, { color: colors.successText, fontWeight: '600' }]}>
                      ✓ Vinculado
                    </Text>
                  ) : null}
                </View>
                <Text style={[TYPOGRAPHY.footnote, { color: colors.textSecondary }]}>
                  {formatEventCardDate(event.startsAt)}
                </Text>
                <AccessibleButton
                  label={isLinked ? 'Actualizar en Calendario' : 'Exportar a Calendario'}
                  variant={isLinked ? 'secondary' : 'primary'}
                  icon="calendar-outline"
                  loading={exportMutation.isPending}
                  onPress={() => {
                    void withCalendarPermission(() => handleExport(event));
                  }}
                />
              </View>
            );
          })
        )}
      </View>

      <View style={styles.section} testID={TEST_IDS.calendar.upcomingList}>
        <Text
          accessibilityRole="header"
          style={[TYPOGRAPHY.title2, { color: colors.textPrimary }]}
        >
          Importar desde Calendario iOS
        </Text>
        <AccessibleButton
          label="Buscar eventos próximos en iOS"
          variant="secondary"
          icon="download-outline"
          loading={upcomingQuery.isFetching}
          onPress={() => {
            void withCalendarPermission(async () => {
              setLoadUpcoming(true);
              await upcomingQuery.refetch();
            });
          }}
          testID={TEST_IDS.calendar.importButton}
        />

        {loadUpcoming && upcomingQuery.isError ? (
          <Text style={[TYPOGRAPHY.subheadline, { color: colors.destructiveText }]}>
            {getErrorMessage(upcomingQuery.error)}
          </Text>
        ) : null}

        {(upcomingQuery.data ?? []).map((ext) => {
          const alreadyImported = linkedExternalIds.has(ext.externalEventId);
          return (
            <View
              key={ext.externalEventId}
              style={[
                styles.card,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
                },
              ]}
            >
              <Text style={[TYPOGRAPHY.headline, { color: colors.textPrimary }]}>
                {ext.title}
              </Text>
              <Text style={[TYPOGRAPHY.footnote, { color: colors.textSecondary }]}>
                {formatEventCardDate(ext.startsAt)}
              </Text>
              <AccessibleButton
                label={alreadyImported ? 'Ya importado' : 'Importar a Panorama'}
                variant="secondary"
                disabled={alreadyImported}
                loading={importMutation.isPending}
                onPress={() => {
                  void handleImport(ext);
                }}
              />
            </View>
          );
        })}
      </View>

      <PermissionRationaleModal
        visible={rationaleVisible}
        icon="calendar-outline"
        title={
          permissionBlocked
            ? 'Calendario bloqueado en Ajustes'
            : 'Acceso al Calendario de iOS'
        }
        message={
          permissionBlocked
            ? 'Habilita el permiso de Calendario en Ajustes de iOS para exportar e importar eventos.'
            : 'Panorama solicita acceso a tu calendario de iOS para guardar y actualizar tus eventos sin duplicarlos.'
        }
        blocked={permissionBlocked}
        confirmLabel="Permitir calendario"
        onConfirm={() => {
          setRationaleVisible(false);
          if (pendingAction) {
            void pendingAction();
          }
        }}
        onOpenSettings={() => {
          setRationaleVisible(false);
          void appContainer.locationService.openSettings();
        }}
        onCancel={() => {
          setRationaleVisible(false);
          setPendingAction(null);
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    padding: SPACING.md,
    gap: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  section: {
    gap: SPACING.sm + 4,
  },
  card: {
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
});
