import { type ComponentRef, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { AccessibleButton } from '../../components/AccessibleButton';
import { CategoryChip } from '../../components/CategoryChip';
import { LocationPicker } from '../../components/LocationPicker';
import { PermissionRationaleModal } from '../../components/PermissionRationaleModal';
import { appContainer } from '../../composition';
import { TEST_IDS } from '../../constants/testIds';
import { formatDateTimeInput, parseDateTimeInput } from '../../domain/dateFormat';
import { AppError, getErrorMessage, isAppError } from '../../domain/errors';
import { useAppTheme } from '../../hooks/useAppTheme';
import { useEventMutations } from '../../hooks/useEventMutation';
import { useEventDetailQuery } from '../../hooks/useEvents';
import { CATEGORY_META, getCategoryStyle } from '../../theme/categories';
import { MIN_TOUCH_TARGET, RADIUS, SPACING } from '../../theme/spacing';
import { FONT_SCALE_LIMITS, INPUT_TEXT_STYLE, TYPOGRAPHY } from '../../theme/typography';
import type { Event, EventCategory } from '../../types/event';

const CATEGORIES: EventCategory[] = [
  'tech',
  'music',
  'sports',
  'community',
  'study',
  'other',
];

function getDefaultStartEnd() {
  const start = new Date(Date.now() + 2 * 60 * 60 * 1000);
  start.setMinutes(0, 0, 0);
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
  return {
    startsAt: formatDateTimeInput(start.toISOString()),
    endsAt: formatDateTimeInput(end.toISOString()),
  };
}

export default function EventFormScreen() {
  const { eventId } = useLocalSearchParams<{ eventId?: string }>();
  const isEditing = Boolean(eventId);
  const navigation = useNavigation();
  const router = useRouter();
  const { scheme, colors, isDark, fontScale } = useAppTheme();

  const detailQuery = useEventDetailQuery(eventId ?? '');
  const existingEvent: Event | undefined = detailQuery.data;
  const { createMutation, updateMutation, uploadCoverMutation } = useEventMutations();

  const [defaults] = useState(() => getDefaultStartEnd());

  const [titleDraft, setTitleDraft] = useState<string | null>(null);
  const [descriptionDraft, setDescriptionDraft] = useState<string | null>(null);
  const [categoryDraft, setCategoryDraft] = useState<EventCategory | null>(null);
  const [startsAtDraft, setStartsAtDraft] = useState<string | null>(null);
  const [endsAtDraft, setEndsAtDraft] = useState<string | null>(null);
  const [locationNameDraft, setLocationNameDraft] = useState<string | null>(null);
  const [addressDraft, setAddressDraft] = useState<string | null>(null);
  const [latitudeDraft, setLatitudeDraft] = useState<number | null | undefined>(
    undefined
  );
  const [longitudeDraft, setLongitudeDraft] = useState<number | null | undefined>(
    undefined
  );
  const [capacityDraft, setCapacityDraft] = useState<string | null>(null);
  const [isPublicDraft, setIsPublicDraft] = useState<boolean | null>(null);
  const [localCoverUri, setLocalCoverUri] = useState<string | null>(null);

  const [errorText, setErrorText] = useState<string | null>(null);
  const [cameraFallbackNotice, setCameraFallbackNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [rationaleSource, setRationaleSource] = useState<'camera' | 'library' | null>(
    null
  );
  const [permissionBlocked, setPermissionBlocked] = useState(false);

  const descriptionRef = useRef<ComponentRef<typeof TextInput>>(null);
  const capacityRef = useRef<ComponentRef<typeof TextInput>>(null);
  const pendingMediaSourceRef = useRef<'camera' | 'library' | null>(null);

  const title = titleDraft ?? existingEvent?.title ?? '';
  const description = descriptionDraft ?? existingEvent?.description ?? '';
  const category = categoryDraft ?? existingEvent?.category ?? 'tech';
  const startsAtText =
    startsAtDraft ??
    (existingEvent ? formatDateTimeInput(existingEvent.startsAt) : defaults.startsAt);
  const endsAtText =
    endsAtDraft ??
    (existingEvent ? formatDateTimeInput(existingEvent.endsAt) : defaults.endsAt);
  const locationName = locationNameDraft ?? existingEvent?.locationName ?? '';
  const address = addressDraft ?? existingEvent?.address ?? '';
  const latitude =
    latitudeDraft !== undefined ? latitudeDraft : (existingEvent?.latitude ?? null);
  const longitude =
    longitudeDraft !== undefined ? longitudeDraft : (existingEvent?.longitude ?? null);
  const capacityText =
    capacityDraft ??
    (existingEvent?.capacity !== null && existingEvent?.capacity !== undefined
      ? String(existingEvent.capacity)
      : '');
  const isPublic = isPublicDraft ?? existingEvent?.isPublic ?? true;
  const previewCoverUri = localCoverUri ?? existingEvent?.coverImageUrl ?? null;

  const parsedStartsIso = parseDateTimeInput(startsAtText);
  const startsAtDate = useMemo(
    () => (parsedStartsIso ? new Date(parsedStartsIso) : new Date()),
    [parsedStartsIso]
  );
  const parsedEndsIso = parseDateTimeInput(endsAtText);
  const endsAtDate = useMemo(
    () =>
      parsedEndsIso
        ? new Date(parsedEndsIso)
        : new Date(startsAtDate.getTime() + 2 * 60 * 60 * 1000),
    [parsedEndsIso, startsAtDate]
  );
  const minEndsAtDate = useMemo(
    () => new Date(startsAtDate.getTime() + 15 * 60 * 1000),
    [startsAtDate]
  );

  const handleStartsAtChange = (
    _event: DateTimePickerEvent,
    selectedDate?: Date
  ) => {
    if (!selectedDate) {
      return;
    }
    setStartsAtDraft(formatDateTimeInput(selectedDate.toISOString()));
    if (endsAtDate.getTime() <= selectedDate.getTime()) {
      const nextEnd = new Date(selectedDate.getTime() + 2 * 60 * 60 * 1000);
      setEndsAtDraft(formatDateTimeInput(nextEnd.toISOString()));
    }
  };

  const handleEndsAtChange = (
    _event: DateTimePickerEvent,
    selectedDate?: Date
  ) => {
    if (!selectedDate) {
      return;
    }
    setEndsAtDraft(formatDateTimeInput(selectedDate.toISOString()));
  };

  useLayoutEffect(() => {
    navigation.setOptions({
      title: isEditing ? 'Editar panorama' : 'Nuevo panorama',
      headerLeft: () => (
        <Pressable
          onPress={() => router.back()}
          testID={TEST_IDS.eventForm.cancelButton}
          accessibilityRole="button"
          accessibilityLabel="Cancelar y cerrar formulario"
          style={styles.headerCancel}
        >
          <Text
            maxFontSizeMultiplier={FONT_SCALE_LIMITS.header}
            style={[TYPOGRAPHY.callout, { color: colors.textPrimary, fontWeight: '600' }]}
          >
            Cancelar
          </Text>
        </Pressable>
      ),
    });
  }, [navigation, isEditing, router, colors.textPrimary]);

  const applyDatePreset = (preset: 'today' | 'tomorrow' | 'weekend') => {
    const now = new Date();
    const start = new Date(now);
    if (preset === 'today') {
      start.setHours(now.getHours() + 2, 0, 0, 0);
    } else if (preset === 'tomorrow') {
      start.setDate(now.getDate() + 1);
      start.setHours(18, 0, 0, 0);
    } else {
      const daysUntilSat = (6 - now.getDay() + 7) % 7 || 7;
      start.setDate(now.getDate() + daysUntilSat);
      start.setHours(11, 0, 0, 0);
    }
    const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
    setStartsAtDraft(formatDateTimeInput(start.toISOString()));
    setEndsAtDraft(formatDateTimeInput(end.toISOString()));
  };

  const runPickMedia = async (source: 'camera' | 'library') => {
    setRationaleSource(null);
    setCameraFallbackNotice(null);
    setErrorText(null);
    try {
      const picked =
        source === 'camera'
          ? await appContainer.mediaService.pickFromCamera()
          : await appContainer.mediaService.pickFromLibrary();
      setLocalCoverUri(picked.uri);
      void appContainer.haptics.notify('success');
    } catch (err) {
      if (isAppError(err) && err.code === 'CAPTURE_CANCELLED') {
        return;
      }
      if (isAppError(err) && err.code === 'CAMERA_UNAVAILABLE') {
        setCameraFallbackNotice(err.message);
        return;
      }
      if (isAppError(err) && err.code === 'PERMISSION_BLOCKED') {
        setPermissionBlocked(true);
        setRationaleSource(source);
        return;
      }
      setErrorText(getErrorMessage(err));
    }
  };

  const handleRequestMedia = async (source: 'camera' | 'library') => {
    setCameraFallbackNotice(null);
    setErrorText(null);
    const status =
      source === 'camera'
        ? await appContainer.mediaService.getCameraPermissionStatus()
        : await appContainer.mediaService.getLibraryPermissionStatus();

    if (status.granted) {
      await runPickMedia(source);
      return;
    }

    setPermissionBlocked(!status.canAskAgain);
    setRationaleSource(source);
  };

  const handleSubmit = async () => {
    setErrorText(null);
    const parsedStartsAt = parseDateTimeInput(startsAtText);
    const parsedEndsAt = parseDateTimeInput(endsAtText);
    if (!parsedStartsAt || !parsedEndsAt) {
      setErrorText('Ingresa fechas válidas en formato AAAA-MM-DD HH:mm.');
      return;
    }

    let parsedCapacity: number | null = null;
    if (capacityText.trim().length > 0) {
      const num = Number(capacityText.trim());
      if (!Number.isInteger(num) || num < 1) {
        setErrorText('Ingresa un cupo válido (número entero mínimo 1).');
        return;
      }
      parsedCapacity = num;
    }

    setSubmitting(true);
    try {
      const payload = {
        title,
        description,
        category,
        startsAt: parsedStartsAt,
        endsAt: parsedEndsAt,
        locationName: locationName.trim() || null,
        address: address.trim() || null,
        latitude,
        longitude,
        capacity: parsedCapacity,
        isPublic,
      };

      const saved =
        isEditing && eventId
          ? await updateMutation.mutateAsync({ eventId, input: payload })
          : await createMutation.mutateAsync(payload);

      if (localCoverUri) {
        await uploadCoverMutation.mutateAsync({
          eventId: saved.id,
          localUri: localCoverUri,
        });
      }

      void appContainer.haptics.notify('success');
      router.back();
    } catch (err) {
      if (isAppError(err)) {
        setErrorText(err.message);
      } else {
        setErrorText(getErrorMessage(new AppError('API_SERVER', undefined, err)));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const categoryMeta = CATEGORY_META[category];
  const categoryStyle = getCategoryStyle(category, scheme);

  return (
    <KeyboardAvoidingView
      key={`fs-${fontScale}`}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <View style={styles.coverSection}>
          {previewCoverUri ? (
            <Image
              source={{ uri: previewCoverUri }}
              style={styles.coverPreview}
              resizeMode="cover"
              accessibilityIgnoresInvertColors
            />
          ) : (
            <View
              style={[
                styles.coverPreview,
                styles.bannerFallback,
                { backgroundColor: categoryStyle.bannerBg },
              ]}
            >
              <Ionicons
                name={categoryMeta.icon}
                size={40}
                color={categoryStyle.bannerText}
              />
              <Text style={[TYPOGRAPHY.subheadline, { color: categoryStyle.bannerText }]}>
                Portada 16:9 opcional
              </Text>
            </View>
          )}

          <View style={styles.mediaButtons}>
            <AccessibleButton
              label="Tomar foto"
              variant="secondary"
              icon="camera-outline"
              onPress={() => {
                void handleRequestMedia('camera');
              }}
              testID={TEST_IDS.eventForm.pickCameraButton}
              style={styles.flex}
            />
            <AccessibleButton
              label="Fototeca"
              variant="secondary"
              icon="images-outline"
              onPress={() => {
                void handleRequestMedia('library');
              }}
              testID={TEST_IDS.eventForm.pickLibraryButton}
              style={styles.flex}
            />
          </View>

          {cameraFallbackNotice ? (
            <View
              style={[
                styles.noticeBox,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.warningText,
                },
              ]}
            >
              <Text style={[TYPOGRAPHY.footnote, { color: colors.warningText }]}>
                {cameraFallbackNotice}
              </Text>
              <AccessibleButton
                label="Abrir fototeca"
                variant="secondary"
                onPress={() => {
                  void handleRequestMedia('library');
                }}
              />
            </View>
          ) : null}
        </View>

        <View style={styles.field}>
          <Text style={[TYPOGRAPHY.footnote, { color: colors.textSecondary, fontWeight: '600' }]}>
            Título del panorama *
          </Text>
          <TextInput
            value={title}
            onChangeText={setTitleDraft}
            placeholder="Ej. Meetup TypeScript & Expo iOS"
            placeholderTextColor={colors.textSecondary}
            returnKeyType="next"
            onSubmitEditing={() => descriptionRef.current?.focus()}
            testID={TEST_IDS.eventForm.titleInput}
            accessibilityLabel="Título del panorama"
            maxFontSizeMultiplier={FONT_SCALE_LIMITS.input}
            style={[
              styles.input,
              INPUT_TEXT_STYLE,
              {
                backgroundColor: colors.surface,
                color: colors.textPrimary,
                borderColor: colors.border,
              },
            ]}
          />
        </View>

        <View style={styles.field}>
          <Text style={[TYPOGRAPHY.footnote, { color: colors.textSecondary, fontWeight: '600' }]}>
            Descripción
          </Text>
          <TextInput
            ref={descriptionRef}
            value={description}
            onChangeText={setDescriptionDraft}
            placeholder="Cuéntale a los asistentes de qué trata..."
            placeholderTextColor={colors.textSecondary}
            multiline
            numberOfLines={3}
            testID={TEST_IDS.eventForm.descriptionInput}
            accessibilityLabel="Descripción del panorama"
            maxFontSizeMultiplier={FONT_SCALE_LIMITS.content}
            style={[
              styles.input,
              styles.multiline,
              TYPOGRAPHY.body,
              {
                backgroundColor: colors.surface,
                color: colors.textPrimary,
                borderColor: colors.border,
              },
            ]}
          />
        </View>

        <View style={styles.field}>
          <Text style={[TYPOGRAPHY.footnote, { color: colors.textSecondary, fontWeight: '600' }]}>
            Categoría
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            {CATEGORIES.map((item) => (
              <CategoryChip
                key={item}
                category={item}
                selected={category === item}
                onPress={() => setCategoryDraft(item)}
              />
            ))}
          </ScrollView>
        </View>

        <View style={styles.field}>
          <Text style={[TYPOGRAPHY.footnote, { color: colors.textSecondary, fontWeight: '600' }]}>
            Fecha y hora
          </Text>
          <View style={styles.presetRow}>
            <AccessibleButton
              label="Hoy +2h"
              variant="secondary"
              onPress={() => applyDatePreset('today')}
              style={styles.flex}
            />
            <AccessibleButton
              label="Mañana 18:00"
              variant="secondary"
              onPress={() => applyDatePreset('tomorrow')}
              style={styles.flex}
            />
            <AccessibleButton
              label="Sábado 11:00"
              variant="secondary"
              onPress={() => applyDatePreset('weekend')}
              style={styles.flex}
            />
          </View>

          <View
            style={[
              styles.dateRow,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[TYPOGRAPHY.callout, { color: colors.textPrimary, fontWeight: '500' }]}>
              Inicio
            </Text>
            <DateTimePicker
              value={startsAtDate}
              mode="datetime"
              display="compact"
              locale="es-CL"
              themeVariant={scheme}
              accentColor={colors.primary}
              onChange={handleStartsAtChange}
              testID={TEST_IDS.eventForm.startsAtInput}
            />
          </View>

          <View
            style={[
              styles.dateRow,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[TYPOGRAPHY.callout, { color: colors.textPrimary, fontWeight: '500' }]}>
              Término
            </Text>
            <DateTimePicker
              value={endsAtDate}
              mode="datetime"
              display="compact"
              locale="es-CL"
              themeVariant={scheme}
              accentColor={colors.primary}
              minimumDate={minEndsAtDate}
              onChange={handleEndsAtChange}
              testID={TEST_IDS.eventForm.endsAtInput}
            />
          </View>
        </View>

        <LocationPicker
          locationName={locationName}
          address={address}
          latitude={latitude}
          longitude={longitude}
          onChangeLocationName={setLocationNameDraft}
          onChangeAddress={setAddressDraft}
          onCaptureCoordinates={(captured) => {
            setLatitudeDraft(captured.latitude);
            setLongitudeDraft(captured.longitude);
            if (captured.locationName) {
              setLocationNameDraft(captured.locationName);
            }
            if (captured.address) {
              setAddressDraft(captured.address);
            }
          }}
        />

        <View style={styles.field}>
          <Text style={[TYPOGRAPHY.footnote, { color: colors.textSecondary, fontWeight: '600' }]}>
            Cupo máximo (opcional)
          </Text>
          <TextInput
            ref={capacityRef}
            value={capacityText}
            onChangeText={setCapacityDraft}
            placeholder="Sin límite"
            placeholderTextColor={colors.textSecondary}
            keyboardType="number-pad"
            returnKeyType="done"
            testID={TEST_IDS.eventForm.capacityInput}
            accessibilityLabel="Cupo máximo opcional"
            maxFontSizeMultiplier={FONT_SCALE_LIMITS.input}
            style={[
              styles.input,
              INPUT_TEXT_STYLE,
              {
                backgroundColor: colors.surface,
                color: colors.textPrimary,
                borderColor: colors.border,
              },
            ]}
          />
        </View>

        <View
          style={[
            styles.switchRow,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
            },
          ]}
        >
          <View style={styles.flex}>
            <Text style={[TYPOGRAPHY.headline, { color: colors.textPrimary }]}>
              Panorama público
            </Text>
            <Text style={[TYPOGRAPHY.footnote, { color: colors.textSecondary }]}>
              Visible en Explorar para otros usuarios autenticados
            </Text>
          </View>
          <Switch
            value={isPublic}
            onValueChange={setIsPublicDraft}
            testID={TEST_IDS.eventForm.publicSwitch}
            accessibilityLabel="Panorama público"
            trackColor={{ false: colors.border, true: colors.primary }}
          />
        </View>

        {errorText ? (
          <Text
            testID={TEST_IDS.eventForm.errorText}
            accessibilityLiveRegion="polite"
            style={[TYPOGRAPHY.subheadline, { color: colors.destructiveText }]}
          >
            {errorText}
          </Text>
        ) : null}

        <AccessibleButton
          label={isEditing ? 'Guardar cambios' : 'Publicar panorama'}
          loading={submitting}
          onPress={() => {
            void handleSubmit();
          }}
          testID={TEST_IDS.eventForm.submitButton}
        />
      </ScrollView>

      <PermissionRationaleModal
        visible={rationaleSource !== null}
        icon={rationaleSource === 'camera' ? 'camera-outline' : 'images-outline'}
        title={
          permissionBlocked
            ? 'Permiso bloqueado en Ajustes'
            : rationaleSource === 'camera'
              ? 'Usar cámara para la portada'
              : 'Elegir portada desde tu fototeca'
        }
        message={
          permissionBlocked
            ? 'Habilita el permiso en Ajustes de iOS para adjuntar una imagen de portada.'
            : rationaleSource === 'camera'
              ? 'Panorama usa la cámara para tomar la foto de portada de tu panorama (comprimida antes de subir).'
              : 'Panorama accede a la foto que elijas para usarla como portada de tu panorama.'
        }
        blocked={permissionBlocked}
        confirmLabel="Continuar"
        onConfirm={() => {
          pendingMediaSourceRef.current = rationaleSource;
          setRationaleSource(null);
        }}
        onOpenSettings={() => {
          pendingMediaSourceRef.current = null;
          setRationaleSource(null);
          void appContainer.locationService.openSettings();
        }}
        onCancel={() => {
          pendingMediaSourceRef.current = null;
          setRationaleSource(null);
        }}
        onDismiss={() => {
          const source = pendingMediaSourceRef.current;
          if (!source) {
            return;
          }
          pendingMediaSourceRef.current = null;
          setTimeout(() => {
            void runPickMedia(source);
          }, 150);
        }}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  headerCancel: {
    minHeight: MIN_TOUCH_TARGET,
    minWidth: MIN_TOUCH_TARGET,
    justifyContent: 'center',
    paddingHorizontal: SPACING.xs,
  },
  content: {
    padding: SPACING.md,
    gap: SPACING.md,
    paddingBottom: SPACING.xxl + 64,
  },
  coverSection: {
    gap: SPACING.sm,
  },
  coverPreview: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: RADIUS.lg,
  },
  bannerFallback: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
  },
  mediaButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  noticeBox: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  field: {
    gap: SPACING.xs + 2,
  },
  input: {
    minHeight: MIN_TOUCH_TARGET,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  multiline: {
    minHeight: 88,
    textAlignVertical: 'top',
  },
  chipsRow: {
    gap: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  dateRow: {
    minHeight: MIN_TOUCH_TARGET,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  switchRow: {
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
});
