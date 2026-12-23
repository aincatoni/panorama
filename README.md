# Panorama (iOS) — Aplicación Móvil de Eventos bajo Apple HIG y Arquitectura Hexagonal
## EXAMEN TRANSVERSAL — DESARROLLO DE APLICACIONES MÓVILES (`IF204`)

---

### DATOS DE IDENTIFICACIÓN
* **Institución:** Instituto Profesional San Sebastián (IPSS)
* **Asignatura:** Desarrollo de Aplicaciones Móviles (`IF204`)
* **Evaluación:** Examen Transversal – Unidad de Cierre
* **Docente:** Boris Marcelo Belmar Muñoz
* **Estudiantes:** Pía Alarcón - Ain Cortés
* **Año:** 2026
* **Repositorio:** [`github.com/aincatoni/panorama`](https://github.com/aincatoni/panorama) (rama `main`)
* **Plataforma y Stack:** 100 % **iOS** (`com.ipss.panorama`) · React Native `0.88.2` · Expo SDK `58` · TypeScript `6` (`strict`) · Bun `1.3` · Supabase · TanStack Query

---

**Panorama** es una aplicación móvil nativa para **iOS** orientada a crear, descubrir, gestionar y confirmar asistencia (*RSVP*) a eventos y actividades personales o comunitarias. Integra autenticación y persistencia en la nube (**Supabase** Auth + Postgres con **RLS** + Storage), pronóstico meteorológico (**Open-Meteo API**), periféricos nativos iOS (**GPS + Apple Maps**, **Cámara/Fototeca**, **Calendario EventKit**, **Share Sheet** y **Haptics**) y sincronización bidireccional con **Google Calendar API v3** mediante **OAuth 2.0 PKCE**. Todo el diseño visual, navegación y accesibilidad se rige por **Apple Human Interface Guidelines (HIG)** y **WCAG 2.1 AA**.

> **Accesos rápidos para evaluación:**  
> - **Video demostrativo del examen:** [`https://youtu.be/f5M3VJnRiRk`](https://youtu.be/f5M3VJnRiRk)  
> - **Video demo en iPhone físico:** [`https://youtu.be/DBukBAHZKYA`](https://youtu.be/DBukBAHZKYA)  
> - **Catálogo completo de evidencias (62 capturas):** [`docs/evidencias/README.md`](docs/evidencias/README.md)

---

## Alcance y Trazabilidad a la Rúbrica (100 puntos)

- **Enfoque 100 % iOS:** Se priorizó una única plataforma para profundizar en **Apple HIG**, accesibilidad (*VoiceOver*, *Dynamic Type*, *Reduce Motion*, *Full Keyboard Access*) e integración nativa sin compromisos visuales entre plataformas.
- **Exclusiones explícitas de alcance:** Notificaciones push remotas y sincronización en tiempo real multi-dispositivo (fuera de alcance evaluable).
- **Estrategia de calendarios en dos niveles:** **Nivel 1 (Núcleo):** Calendario nativo iOS (`expo-calendar` / EventKit). **Nivel 2 (Extensión final):** **Google Calendar API v3** con **OAuth 2.0 PKCE** sin `client_secret` en el bundle, demostrando polimorfismo real sobre `CalendarPort`.

| # | Indicador de Rúbrica | Puntaje | Sección en este `README.md` | Evidencia principal en el repositorio |
|---|---|---|---|---|
| `I1` | Conceptos fundamentales del framework (arquitectura, componentes y terminología) | **10 pts** | [1. Conceptos Fundamentales](#1-conceptos-fundamentales-del-framework-i1--10-pts) | `package.json`, `app.json`, `src/app/_layout.tsx` |
| `I2` | Patrones de diseño centrales con ejemplos concretos del marco | **12 pts** | [2. Patrones de Diseño Centrales](#2-patrones-de-diseño-centrales-i2--12-pts) | `src/ports/`, `src/adapters/`, `src/composition.ts`, `src/services/`, `src/hooks/` |
| `I3` | Comparación clara y concisa con otros marcos populares | **12 pts** | [3. Comparativa de Frameworks y Justificación](#3-comparativa-de-frameworks-y-justificación-técnica-i3--12-pts) | Matriz RN+Expo vs Ionic/Capacitor vs Flutter vs SwiftUI |
| `I4` | Principios básicos de diseño UI (jerarquía, balance, contraste, ritmo, proporción) | **12 pts** | [4.1 Principios UI (Apple HIG)](#41-principios-básicos-de-diseño-ui-i4--12-pts) | `src/theme/{tokens,categories,typography,spacing}.ts`, [`docs/evidencias/03-accesibilidad-hig/`](docs/evidencias/03-accesibilidad-hig/) |
| `I5` | Componentes comunes de UI (botones, menús, formularios, listas, navegadores) | **12 pts** | [4.2 Componentes Comunes y Navegación](#42-componentes-comunes-de-ui-i5--12-pts) | `src/app/`, `src/components/`, [`docs/evidencias/02-eventos-crud/`](docs/evidencias/02-eventos-crud/), [`docs/evidencias/e2e/`](docs/evidencias/e2e/) |
| `I6` | Interfaces intuitivas, usables y accesibles (HIG + WCAG 2.1 AA) | **12 pts** | [4.3 Accesibilidad, Usabilidad y Capturas](#43-accesibilidad-usabilidad-y-evidencia-visual-i6--12-pts) | `audit:a11y`, [`docs/evidencias/03-accesibilidad-hig/`](docs/evidencias/03-accesibilidad-hig/) y prueba de usabilidad |
| `I7` | Interacción con periféricos del dispositivo (GPS, cámara, calendario, haptics) | **10 pts** | [5.1 Periféricos Nativos iOS](#51-periféricos-nativos-ios-i7--10-pts) | `expo-location`, `expo-image-picker`, `expo-calendar`, [`docs/evidencias/04-perifericos-ios/`](docs/evidencias/04-perifericos-ios/) |
| `I8` | Integración con servicios web y APIs + seguridad | **10 pts** | [5.2 Servicios Web, APIs y Seguridad](#52-servicios-web-apis-y-seguridad-i8--10-pts) | Supabase RLS, Open-Meteo, [`docs/evidencias/05-google-calendar/`](docs/evidencias/05-google-calendar/), `SEC-01..08` |
| `I9` | Optimización de interacción con servicios web y APIs | **10 pts** | [5.3 Optimización de APIs y Rendimiento](#53-optimización-de-interacción-con-apis-i9--10-pts) | `queryClient.ts`, `useEvents.ts`, `useRsvpOptimistic.ts`, [`docs/evidencias/07-calidad-y-logs/`](docs/evidencias/07-calidad-y-logs/) |
| | **TOTAL RÚBRICA** | **100 pts** | *Cobertura completa 100 % verificada* | **87 tests TDD (1.732 aserciones) · 6/6 specs E2E Appium · 0 hallazgos en auditorías · 62 capturas + video del examen y demo en iPhone** |

---

## 1. Conceptos Fundamentales del Framework (`I1` — 10 pts)

**Panorama** se construye sobre **React Native `0.88.2`** y **Expo SDK `58`** (`~58.1.4`) con **React `19.3.0`** y **TypeScript `6`** (`strict: true`), compilando directamente a vistas nativas **UIKit** de iOS bajo la **Nueva Arquitectura** de React Native:

- **JSI (*JavaScript Interface*):** Capa en C++ que conecta directamente el motor JavaScript (**Hermes**, precompilado a bytecode) con objetos nativos de Objective-C/Swift, eliminando la serialización asíncrona JSON del antiguo *Bridge*.
- **Fabric (Renderizador nativo):** Sistema de renderizado síncrono y concurrente que construye el árbol de sombras (*Shadow Tree* con Yoga) y monta vistas reales de UIKit (`UIView`, `UILabel`, `UITableView` vía `FlatList`) manteniendo 60/120 fps.
- **TurboModules:** Carga perezosa (*lazy loading*) y tipada de módulos nativos iOS (Keychain, Location, EventKit, ImagePicker, Haptics) solo cuando la app los invoca.
- **Expo Router (`~58.1.1`):** Enrutador declarativo basado en archivos sobre `src/app/` que mapea grupos de rutas a controladores nativos de navegación iOS (`UITabBarController` en `(tabs)/`, `UINavigationController` en `event/[id].tsx` y presentación modal nativa `formSheet` en `event/form.tsx`).

### Arquitectura por Capas de Panorama

```mermaid
flowchart TD
  E2E["Suite E2E Appium 4 (XCUITest) + WebdriverIO v10 (e2e/)"] -.->|testID / accessibilityIdentifier| UI["UI Apple HIG + Expo Router (src/app/, src/components/)"]
  UI --> H["Custom Hooks & TanStack Query SWR (src/hooks/)"]
  H --> S["Servicios de Aplicación & Dominio Puro (src/services/, src/domain/)"]
  S --> P["Puertos / Contratos TypeScript (src/ports/)"]
  P --> A1["Supabase Adapters: Auth, Events (RLS), Storage"]
  P --> A2["External API Adapters: Open-Meteo, Google Calendar v3 (OAuth PKCE)"]
  P --> A3["iOS Native Adapters: EventKit, Location, ImagePicker, SecureStore, Haptics"]
```

### Terminología Clave y Evidencia en el Código

| Concepto | Rol en React Native / Expo / iOS | Ejemplo real en `panorama` |
|---|---|---|
| **JSX + Primitivas nativas** | Abstracciones declarativas compiladas a UIKit (`View` → `UIView`, `Text` → `UILabel`, `Pressable`) | `src/components/AccessibleButton.tsx` |
| **Safe Area (`SafeAreaView`)** | Respeta *Dynamic Island*, barra de estado y *Home Indicator* en iPhone | `src/app/(auth)/login.tsx`, `src/app/(tabs)/index.tsx` |
| **`FlatList` virtualizada** | Lista nativa con reciclaje de celdas, `RefreshControl` e *infinite scroll* | `src/app/(tabs)/index.tsx` |
| **`ActionSheetIOS`** | Hoja de acciones contextual nativa de iOS | `src/app/event/[id].tsx` |
| **`testID` / `accessibilityIdentifier`** | Identificador estable expuesto al árbol `XCUITest` de Apple | `src/constants/testIds.ts` (76 IDs únicos) |
| **SWR (*Stale-While-Revalidate*)** | Sirve caché fresca/obsoleta al instante y revalida en segundo plano | `src/hooks/queryClient.ts`, `src/hooks/useEvents.ts` |
| **RLS (*Row Level Security*)** | Aislamiento de filas en Postgres por `auth.uid()` | `supabase/migrations/20261216022500_init.sql` |
| **OAuth 2.0 PKCE** | Autorización móvil sin `client_secret` mediante `code_verifier` | `src/adapters/expoGoogleOAuth.ts` |

---

## 2. Patrones de Diseño Centrales (`I2` — 12 pts)

### 2.1 Puertos y Adaptadores (Arquitectura Hexagonal) y Polimorfismo en `CalendarPort`
La lógica de negocio (`src/services/`) jamás importa `expo-*` ni `@supabase/supabase-js`. Todo acceso externo se define mediante interfaces en `src/ports/`. Un caso ejemplar es `CalendarPort` (`src/ports/calendar.ts`), que posee **dos adaptadores productivos intercambiables** (`expoCalendar.ts` para EventKit y `googleCalendar.ts` para Google Calendar API v3) más un doble determinista para pruebas (`fakeCalendarPort.ts`):

```ts
// src/ports/calendar.ts
export interface CalendarPort {
  readonly provider: CalendarProvider; // 'ios_eventkit' | 'google_calendar'
  getPermission(): Promise<PermissionStatusResult>;
  requestPermission(): Promise<PermissionStatusResult>;
  createEvent(input: ExternalCalendarEventInput, signal?: AbortSignal): Promise<{ externalEventId: string; calendarId: string }>;
  updateEvent(externalEventId: string, input: ExternalCalendarEventInput, signal?: AbortSignal): Promise<{ externalEventId: string; calendarId: string }>;
  eventExists(externalEventId: string, signal?: AbortSignal): Promise<boolean>;
  listUpcomingEvents(fromIso: string, toIso: string, signal?: AbortSignal): Promise<ExternalCalendarEvent[]>;
}
```

### 2.2 Composition Root (`src/composition.ts`)
Un único punto de ensamblado inyecta los adaptadores reales en los servicios al iniciar la aplicación. Nótese cómo `createCalendarService` se reutiliza sin modificar una sola línea para ambos proveedores de calendario:

```ts
// src/composition.ts
const googleCalendarAdapter = createGoogleCalendarAdapter({
  clientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
  secureStore: secureSessionStore,
  oauthBroker: expoGoogleOAuthBroker,
  logger: devLogger,
});

const googleCalendarService = createCalendarService({
  calendarPort: googleCalendarAdapter,
  keyValueStore: asyncStorageStore,
  eventsService,
  logger: devLogger,
});

export const appContainer = {
  // ...
  calendarService: createCalendarService({
    calendarPort: expoCalendarAdapter,
    keyValueStore: asyncStorageStore,
    eventsService,
    logger: devLogger,
  }),
  googleCalendarAdapter,
  googleCalendarService,
};
```

### 2.3 Service / Repository Pattern + Dominio Puro (`src/services/eventsService.ts`)
Los servicios aplican invariantes de dominio puras (`src/domain/validators.ts`, `src/domain/eventRules.ts`) antes de delegar al puerto correspondiente. Por ejemplo, el control anti-IDOR (`R3`) se valida tanto en el servicio como en Postgres RLS:

```ts
// src/services/eventsService.ts
async updateEvent(eventId, input, organizerId) {
  const existing = await deps.eventsPort.getEventById(eventId, organizerId);
  assertEventOwner(existing, organizerId); // R3: bloquea mutaciones si userId !== organizerId

  const sanitized: UpdateEventInput = { ...input };
  if (input.title !== undefined) {
    sanitized.title = validateEventTitle(input.title);
  }
  if (input.description !== undefined) {
    sanitized.description = validateEventDescription(input.description);
  }
  // ...
}
```

### 2.4 Custom Hooks + TanStack Query (SWR, Debounce & Optimistic UI)
La capa de UI consume hooks dedicados (`src/hooks/`) que encapsulan la caché SWR, la paginación y las actualizaciones optimistas. En `useRsvpOptimistic.ts`, confirmar asistencia (*"Voy"*) actualiza el contador al instante y revierte automáticamente si la API falla (`R9`):

```ts
// src/hooks/useRsvpOptimistic.ts
onMutate: async (nextStatus): Promise<OptimisticContext> => {
  const detailKey = eventQueryKeys.detail(eventId, userId);
  await queryClient.cancelQueries({ queryKey: eventQueryKeys.all });
  const previousDetail = queryClient.getQueryData<Event>(detailKey);
  const previousLists = queryClient.getQueriesData<InfiniteData<PaginatedEvents>>({
    queryKey: eventQueryKeys.lists(),
  });
  // Actualiza cache en memoria de detalle y listas paginadas (< 16 ms)
  return { previousDetail, previousLists };
},
onError: (_err, _nextStatus, context) => {
  if (context?.previousDetail) {
    queryClient.setQueryData(eventQueryKeys.detail(eventId, userId), context.previousDetail);
  }
  for (const [key, data] of context?.previousLists ?? []) {
    queryClient.setQueryData(key, data);
  }
},
onSettled: () => {
  void queryClient.invalidateQueries({ queryKey: eventQueryKeys.all });
},
```

### 2.5 Resiliencia HTTP (`src/domain/httpClient.ts`)
`fetchJsonWithResilience` exige `https://` (`R20`), aplica un *timeout* de `10_000 ms`, propaga cancelaciones por `AbortSignal` (`API_ABORTED`) sin reintentar y ejecuta *backoff* exponencial (`300 ms`, `600 ms`, máx. `2` reintentos) únicamente ante errores transitorios de red o `5xx`.

---

## 3. Comparativa de Frameworks y Justificación Técnica (`I3` — 12 pts)

### 3.1 React Native + Expo vs. Alternativas Populares

| Criterio | **React Native + Expo SDK 58 (Elegido)** | Ionic + Capacitor | Flutter | SwiftUI Nativo |
|---|---|---|---|---|
| **Renderizado** | **Vistas UIKit nativas reales** (Fabric + JSI + Hermes) | WebView HTML/CSS en contenedor nativo | Motor propio (Impeller/Skia) dibujando cada píxel | UI 100 % nativa declarativa de Apple |
| **Fortalezas** | Rendimiento cercano a nativo, TypeScript estricto, Expo Router nativo iOS, módulos `expo-*` listos, *Fast Refresh* y portabilidad futura a Android (~90 % del código) | Curva rápida desde desarrollo web tradicional; reutilización directa de CSS/HTML | 60/120 fps consistentes entre plataformas, tooling completo | Máxima integración con iOS, binario mínimo, acceso día 1 a APIs Apple |
| **Debilidades** | Dependencia de módulos nativos para APIs muy recientes; builds nativos requieren Xcode en macOS | Listas/animaciones pesadas limitadas por WebView; requiere esfuerzo extra para emular Apple HIG | Requiere aprender Dart; widgets Cupertino imitan iOS pero no son UIKit nativo | Exclusivo del ecosistema Apple (0 % reutilización hacia Android o Web) |
| **Idoneidad para Panorama** | **Óptima:** ofrece UIKit real bajo Apple HIG, ciclo TDD en milisegundos con Bun y reutiliza la arquitectura hexagonal validada en el semestre | Menor fidelidad nativa en iOS (*ActionSheet*, *formSheet*, scroll) | Rompe continuidad TypeScript/React y no utiliza UIKit nativo | Sacrifica portabilidad futura y aumenta riesgo/tiempo de entrega en examen |

### 3.2 Equivalencia con el Enunciado Base

| Requisito del enunciado | Implementación equivalente en Panorama (iOS) |
|---|---|
| Ionic CLI / Capacitor | **Expo SDK 58 + React Native 0.88.2 + Expo Router** enfocado 100 % en iOS |
| Push & Calendarios externos | Push descartado por recorte docente · **EventKit iOS (núcleo)** + **Google Calendar API v3 OAuth PKCE (extensión)** |
| Jest | **`bun test --coverage`** (API compatible con Jest, ejecución nativa en < 600 ms) |
| Appium | **Appium 4 (`appium-xcuitest-driver`) + WebdriverIO v10** en iOS Simulator |
| Directrices WCAG | **Apple Human Interface Guidelines (HIG) + WCAG 2.1 AA** |

### 3.3 ¿Por qué TypeScript + Bun + Expo SDK 58 frente a Swift/SwiftUI en un proyecto 100 % iOS?
1. **Alineación con la evaluación:** La rúbrica evalúa arquitectura, patrones y comparativa sobre un framework multiplataforma con ecosistema JS/TS; React Native + Expo cumple ese marco entregando vistas UIKit nativas reales.
2. **Continuidad y control de riesgo:** Permite reutilizar la arquitectura Puertos y Adaptadores, los validadores puros, las auditorías estáticas (`audit:security`, `audit:a11y`) y el pipeline Appium `XCUITest` consolidados en las unidades previas.
3. **Ciclo TDD en milisegundos:** `bun test --coverage` ejecuta **87 pruebas (1.732 aserciones)** en **~717 ms** sin compilar un binario Xcode en cada iteración *Red → Green → Refactor*.
4. **Módulos iOS listos y portabilidad futura:** `expo-location`, `expo-image-picker`, `expo-calendar`, `expo-secure-store` y `expo-haptics` resuelven el acceso nativo manteniendo ~90 % del código portable si el producto se expande a Android.

> **Cuándo SÍ conviene Swift/SwiftUI nativo:** Aplicaciones iOS-only de largo plazo que requieran el día 1 capacidades exclusivas de Apple (*Widgets*, *Live Activities*, *watchOS*, *visionOS*, *ARKit/Metal*), tamaño mínimo de binario o ausencia total de runtime JS.

---

## 4. Diseño UI (Apple HIG), Componentes Comunes y Accesibilidad (`I4`, `I5`, `I6` — 36 pts)

### 4.1 Principios Básicos de Diseño UI (`I4` — 12 pts)
- **Jerarquía visual:** Títulos grandes estilo iOS (*Large Titles*, `34 pt` Bold en `src/theme/typography.ts`) en las pestañas principales; en cada `EventCard`: portada `16:9` (o banner de categoría accesible) → fecha/hora en color `link` → título (`17 pt` Semibold) → ubicación y conteo de asistentes.
- **Balance y proporción:** Tarjetas con radio `16 pt` (`RADIUS.lg`) sobre fondo agrupado iOS (`#F2F2F7` Light / `#000000` Dark), márgenes de `16 pt`, `SafeAreaView` para *Dynamic Island* y *Home Indicator*, y áreas táctiles mínimas **`44×44 pt`** (`MIN_TOUCH_TARGET = 44`).
- **Ritmo:** Grilla base estricta de **8 pt** en `src/theme/spacing.ts` (`xs: 4`, `sm: 8`, `md: 16`, `lg: 24`, `xl: 32`, `xxl: 40`).
- **Contraste (Light & Dark Mode — `A11Y-01`, `A11Y-02`):** Todas las combinaciones de texto y controles cumplen **>= 4.5:1** (texto normal) y **>= 3.0:1** (bordes/UI) verificadas matemáticamente en `src/__tests__/accessibility.test.ts`:

| Token (`src/theme/tokens.ts`) | Light Mode | Dark Mode | Uso principal |
|---|---|---|---|
| `background` / `surface` | `#F2F2F7` / `#FFFFFF` | `#000000` / `#1C1C1E` | Fondo agrupado iOS y tarjetas |
| `textPrimary` / `textSecondary` | `#1C1C1E` / `#525257` | `#FFFFFF` / `#AEAEB2` | Títulos y metadatos (>= 6.9:1) |
| `primary` / `onPrimary` | `#0062CC` / `#FFFFFF` | `#0062CC` / `#FFFFFF` | Botón primario HIG (6.0:1) |
| `link` | `#005BB5` | `#5EB0FF` | Enlaces, pestaña activa y fechas (>= 5.9:1) |
| `destructive` / `destructiveText` | `#C41E1E` / `#B91C1C` | `#C41E1E` / `#FF6961` | Acciones destructivas y errores inline |
| `successText` / `warningText` | `#166534` / `#92400E` | `#4ADE80` / `#FBBF24` | Estados de confirmación y alertas |
| `border` | `#76767A` | `#6E6E73` | Bordes de inputs y separadores (>= 3.1:1) |

- **WCAG 1.4.1 (No depender solo del color):** Cada categoría (`src/theme/categories.ts`) combina **ícono `Ionicons` + etiqueta en español + tinte accesible** en Light y Dark Mode (`Tecnología`, `Música`, `Deportes`, `Comunidad`, `Estudio`, `Otros`).

### 4.2 Componentes Comunes de UI (`I5` — 12 pts)
- **Navegación nativa Expo Router (`src/app/`):**
  - Flujo de autenticación `(auth)/login.tsx` y `(auth)/register.tsx` protegido por `AuthGate` en `_layout.tsx`.
  - **Tab Bar nativo iOS `(tabs)/`:** 4 pestañas (`Explorar`, `Mis Eventos`, `Calendario`, `Perfil`).
  - **Detalle `event/[id].tsx` y Modal `formSheet` `event/form.tsx`:** creación/edición con presentación nativa iOS *formSheet*.
- **Menú contextual nativo `ActionSheetIOS`:** En `event/[id].tsx`, el botón `···` despliega `ActionSheetIOS.showActionSheetWithOptions` con *Editar panorama*, *Compartir panorama*, *Exportar a Calendario iOS*, *Sincronizar con Google Calendar*, *Cancelar panorama* y *Eliminar panorama*.
- **Listas y estados:** `FlatList` paginada con `RefreshControl` nativo, `SkeletonList` (respetando *Reduce Motion*) y `EmptyState` accionable.
- **Formularios accesibles:** `KeyboardAvoidingView`, validación inline en español, toggles de visibilidad de contraseña y foco encadenado (`returnKeyType` + `onSubmitEditing`).
- **Botón accesible (`src/components/AccessibleButton.tsx`):**

```tsx
// src/components/AccessibleButton.tsx
<Pressable
  onPress={handlePress}
  disabled={isDisabled}
  testID={testID}
  accessibilityRole="button"
  accessibilityLabel={accessibilityLabel ?? label}
  accessibilityHint={accessibilityHint}
  accessibilityState={{ disabled: isDisabled, busy: loading }}
  style={({ pressed }) => [styles.base, /* minHeight: 44, minWidth: 44 */]}
/>
```

### 4.3 Accesibilidad, Usabilidad y Evidencia Visual (`I6` — 12 pts)
- **VoiceOver y Teclado:** Todos los controles exponen `accessibilityLabel`, `accessibilityRole`, `accessibilityHint` y `accessibilityState` en español, junto con orden lógico de foco para *Full Keyboard Access* en iOS.
- **Dynamic Type y Reduce Motion:** Cero usos de `allowFontScaling={false}` en contenido; `useReduceMotion.ts` escucha `AccessibilityInfo.isReduceMotionEnabled()` y desactiva pulsos en `SkeletonList` (`A11Y-06`).
- **Auditoría estática y Xcode Accessibility Inspector:** `bun run audit:a11y` verifica **19 vistas/componentes**, **76 `TEST_IDS`** y ausencia de bloqueo de escalado tipográfico con **0 hallazgos**, complementado con inspección de contraste y etiquetas en iOS Simulator.

#### Galería de Evidencias en iOS Simulator (Light / Dark Mode, Accesibilidad, Periféricos y Google Calendar)

| Login Light Mode | Login Dark Mode | Explorar Light Mode | Explorar Dark Mode |
|---|---|---|---|
| ![Login Light](docs/evidencias/01-autenticacion/01-login-light.png) | ![Login Dark](docs/evidencias/01-autenticacion/02-login-dark.png) | ![Explorar Light](docs/evidencias/03-accesibilidad-hig/01-explorar-light.png) | ![Explorar Dark](docs/evidencias/03-accesibilidad-hig/02-explorar-dark.png) |

| Detalle + Clima Open-Meteo + Apple Maps | `ActionSheetIOS` nativo | Google Calendar conectado (PKCE) | Evento en Google Calendar Web |
|---|---|---|---|
| ![Detalle y Clima](docs/evidencias/e2e/04-location-weather.png) | ![ActionSheetIOS](docs/evidencias/05-google-calendar/02-action-sheet-sincronizar-google.png) | ![Google Connected](docs/evidencias/05-google-calendar/01-google-calendar-conectado.png) | ![Google Web Result](docs/evidencias/05-google-calendar/04-evento-en-google-calendar-web.png) |

| Xcode Accessibility Audit (`0 warnings`) | Dynamic Type (`Explorar`) | Apple Maps desde Panorama | EventKit idempotente |
|---|---|---|---|
| ![Xcode A11y Audit](docs/evidencias/03-accesibilidad-hig/06-xcode-a11y-audit-0-warnings.png) | ![Dynamic Type](docs/evidencias/03-accesibilidad-hig/08-dynamic-type-explorar.png) | ![Apple Maps](docs/evidencias/04-perifericos-ios/08-apple-maps-desde-panorama.png) | ![EventKit Idempotente](docs/evidencias/04-perifericos-ios/13-eventkit-actualizacion-idempotente.png) |

> **Ver todas las capturas organizadas por tema:** [`docs/evidencias/README.md`](docs/evidencias/README.md) (62 capturas verificadas en 8 carpetas).

#### Prueba de Usabilidad en iOS Simulator (4 Tareas Evaluadas)

| Tarea evaluada | Tiempo | Resultado | Hallazgo y mejora aplicada (trazable en Git) |
|---|---|---|---|
| 1. Registro de usuario y confirmación | ~38 s | Completada | Se detectó autocapitalización/validación estricta en nombres y falta de confirmación visual de contraseña; se añadió confirmación de contraseña, toggle de visibilidad y banner de confirmación (`cd155bb`, `a6f4ecf`). |
| 2. Crear evento con ubicación GPS | ~45 s | Completada | El formulario requería mejor ergonomía de cierre en iOS; se adoptó presentación modal nativa `formSheet` y textos localizados (`9370b44`). |
| 3. Buscar, filtrar y confirmar RSVP | ~18 s | Completada | Respuesta instantánea (< 16 ms) gracias a *Optimistic UI* y *debounce* de 300 ms sin parpadeos. |
| 4. Exportar a EventKit y Google Calendar | ~24 s | Completada | Se protegió la disponibilidad de EventKit fuera de build nativo y se mostraron mensajes claros ante denegación de permisos (`9a8602c`). |

---

## 5. Periféricos Nativos iOS, Servicios Web y Optimización (`I7`, `I8`, `I9` — 30 pts)

### 5.1 Periféricos Nativos iOS (`I7` — 10 pts)
- **Permisos incrementales con *rationale* (`R10`):** `PermissionRationaleModal.tsx` explica el propósito antes de invocar el diálogo del sistema; si `canAskAgain === false` (`PERMISSION_BLOCKED`), ofrece abrir Ajustes de iOS mediante `Linking.openSettings()`.
- **GPS (`expo-location`) + Apple Maps (`R11`):** Solo solicita permiso `whenInUse` (sin rastreo en segundo plano, verificado por `SEC-08`), ejecuta geocodificación inversa para obtener dirección legible y abre rutas mediante `maps://` en Apple Maps.
- **Cámara y Fototeca (`expo-image-picker`, `R12`, `R17`):** Captura/selección en relación `16:9` con compresión `quality: 0.7`. Ante ausencia de cámara física en iOS Simulator, degrada de forma segura (`CAMERA_UNAVAILABLE`) ofreciendo seleccionar desde Fototeca.
- **Calendario nativo iOS (`expo-calendar` / EventKit, `R13`, `R14`):** Exportación idempotente mediante `CalendarLink` en `AsyncStorage` (`calendar_links_v1:<userId>`) para actualizar sin duplicar, auto-sincronización al editar un evento (`syncIfLinked`) e importación segura validando título y rango horario.
- **Share Sheet (`Share`) y Haptics (`expo-haptics`):** Compartir resumen del evento y retroalimentación táctil sutil en acciones principales.
- **Evidencias de periféricos iOS:** [`docs/evidencias/04-perifericos-ios/`](docs/evidencias/04-perifericos-ios/) (14 capturas).

### 5.2 Servicios Web, APIs y Seguridad (`I8` — 10 pts)
1. **Supabase (`Auth` + `Postgres RLS` + `Storage`):**
   - Esquema en `supabase/migrations/20261216022500_init.sql` con tablas `profiles`, `events` y `event_attendances` (`UNIQUE(event_id, user_id)`), índices en `starts_at`, `category`, `organizer_id`, triggers `updated_at` y políticas **RLS** por `auth.uid()`.
   - Bucket privado/controlado `event-covers` con ruta sanitizada `<userId>/<eventId>.jpg` (`R20`).
   - Consulta de **Panoramas similares (`getSimilarEvents`)**: retorna hasta **3** eventos públicos programados de la misma categoría excluyendo el actual (`R2`).
2. **Open-Meteo API (`src/adapters/openMeteoWeather.ts`):**
   - Pronóstico diario gratuito sin API key según latitud, longitud y fecha del evento, con mapeo de códigos WMO a texto/ícono en español y degradación elegante (`WEATHER_UNAVAILABLE`) si no hay respuesta.
3. **Google Calendar API v3 (`src/adapters/googleCalendar.ts` + `expoGoogleOAuth.ts`):**
   - Autenticación **OAuth 2.0 PKCE** para cliente iOS (`EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`, sin `client_secret`), tokens persistidos únicamente en `expo-secure-store` (Keychain), exportación idempotente, auto-sincronización al editar (`syncIfLinked`) e importación sin duplicados (`provider: 'google_calendar'`). Evidencias en [`docs/evidencias/05-google-calendar/`](docs/evidencias/05-google-calendar/).

#### Matriz de Seguridad Verificada (`SEC-01..08`)

| ID | Control de seguridad | Verificación en `panorama` |
|---|---|---|
| `SEC-01` | Cero `service_role`, `client_secret` ni secretos en código | `security.test.ts` + `audit:security` |
| `SEC-02` | Sesión JWT y tokens OAuth solo en `expo-secure-store` (Keychain) | `authService.test.ts` + `googleCalendarAdapter.test.ts` |
| `SEC-03` | Anti-IDOR en mutaciones (`userId === organizerId`) + Postgres RLS | `eventsService.test.ts` + `001_init` SQL |
| `SEC-04` | Anti *path traversal* (`..`, `\`, control chars) en Storage | `security.test.ts` + `validators.ts` |
| `SEC-05` | `DebugLogger` silencioso en producción y redacción recursiva de secretos | `redact.ts` + `security.test.ts` |
| `SEC-06` | URLs exclusivamente `https://` en adaptadores y configuración | `httpClient.ts` + `audit:security` |
| `SEC-07` | Validación estricta de fechas, cupos, títulos y coordenadas finitas | `validators.test.ts` + `security.test.ts` |
| `SEC-08` | Permisos mínimos en `app.json` (sin ubicación `Always`) | `security.test.ts` + `audit:security` |

### 5.3 Optimización de Interacción con APIs (`I9` — 10 pts)

| Técnica | Implementación en `panorama` | Beneficio medible |
|---|---|---|
| **Caché SWR diferenciada** | `queryClient.ts` (`staleTime: 2 min` en eventos) y `useWeather.ts` (`30 min` en Open-Meteo con clave redondeada a 2 decimales) | Evita peticiones redundantes entre lista y detalle |
| **Debounce + `AbortController`** | `useDebouncedValue(300)` + `signal` propagado a Supabase/fetch | Elimina condiciones de carrera y llamadas por tecleo |
| **Timeout + Retry exponencial** | `httpClient.ts` (`10_000 ms` timeout, máx. `2` reintentos con *backoff* solo en `5xx`/red) | Evita bloqueos y errores transitorios sin reintentar `4xx` |
| **Optimistic UI con rollback** | `useRsvpOptimistic.ts` actualiza detalle y listas en `< 16 ms` y revierte en `onError` | Respuesta instantánea percibida en iOS |
| **Paginación incremental** | `useEventsInfiniteQuery` (`EVENTS_PAGE_SIZE = 15`) sobre rangos de Supabase | Reduce payload inicial y memoria |
| **Compresión de imágenes** | `expoImagePicker.ts` (`quality: 0.7`, aspecto `16:9`) antes de subir a Storage | Reduce peso de subida (~70–85 %) |
| **Skeletons y modo degradado** | `SkeletonList` + caché persistente en TanStack Query/`AsyncStorage` | Lectura disponible y estabilidad sin red |

---

## 6. Calidad, Pruebas Automatizadas y Ejecución

### Resultados de Verificación Técnica (Verificados en `main`)

| Verificación | Comando | Resultado observado | Evidencia |
|---|---|---|---|
| **Suite TDD + Cobertura** | `bun test --coverage` | **87 pass, 0 fail** (1.732 aserciones en 13 archivos) · **98,10 % funciones / 97,02 % líneas** | [`01-bun-test-coverage.png`](docs/evidencias/07-calidad-y-logs/01-bun-test-coverage.png) |
| **Tipado estricto** | `bun --bun x tsc --noEmit` | **0 errores** | [`02-auditoria-estatica-security-a11y-tsc-lint.png`](docs/evidencias/07-calidad-y-logs/02-auditoria-estatica-security-a11y-tsc-lint.png) |
| **Análisis estático** | `bun --bun x expo lint` | **0 errores** | [`02-auditoria-estatica-security-a11y-tsc-lint.png`](docs/evidencias/07-calidad-y-logs/02-auditoria-estatica-security-a11y-tsc-lint.png) |
| **Auditoría de seguridad** | `bun run audit:security` | **80 archivos verificados · 0 hallazgos** | [`02-auditoria-estatica-security-a11y-tsc-lint.png`](docs/evidencias/07-calidad-y-logs/02-auditoria-estatica-security-a11y-tsc-lint.png) |
| **Auditoría de accesibilidad** | `bun run audit:a11y` | **19 vistas/componentes · 76 `TEST_IDS` · 0 hallazgos** | [`02-auditoria-estatica-security-a11y-tsc-lint.png`](docs/evidencias/07-calidad-y-logs/02-auditoria-estatica-security-a11y-tsc-lint.png) |
| **Logs nativos iOS (`R19`)** | `./scripts/ios-scenarios.sh logs` | **0 secretos expuestos** (`accessToken`, `refreshToken`, contraseñas) | [`03-logs-nativos-sin-secretos.png`](docs/evidencias/07-calidad-y-logs/03-logs-nativos-sin-secretos.png) |
| **Suite E2E iOS Simulator** | `bun run e2e:ios` | **6/6 specs en verde** (Appium 4 `XCUITest` + WebdriverIO v10) | [`07-terminal-resumen-6-de-6-passed.png`](docs/evidencias/e2e/07-terminal-resumen-6-de-6-passed.png) |

### Suite E2E Appium 4 `XCUITest` (`e2e/specs/`)

| Spec | Flujo validado en iOS Simulator (`iPhone 18 Pro`) | Evidencia generada |
|---|---|---|
| `01-auth-session.e2e.ts` | Error ante credenciales inválidas, login válido y persistencia en Keychain | `docs/evidencias/e2e/01-auth-session.png` |
| `02-events-crud.e2e.ts` | Validación de formulario `formSheet`, creación, edición y cancelación | `docs/evidencias/e2e/02-events-crud.png` |
| `03-search-rsvp.e2e.ts` | Búsqueda con *debounce* 300 ms, filtros por categoría y RSVP optimista | `docs/evidencias/e2e/03-search-rsvp.png` |
| `04-location-weather.e2e.ts` | GPS simulado (`simctl location`), dirección y pronóstico Open-Meteo | `docs/evidencias/e2e/04-location-weather.png` |
| `05-calendar-permissions.e2e.ts` | *Rationale* incremental de permisos y exportación idempotente a EventKit | `docs/evidencias/e2e/05-calendar-permissions.png` |
| `06-a11y-appearance.e2e.ts` | Alternancia Light/Dark Mode (`simctl ui`) y verificación de `TEST_IDS` | `docs/evidencias/e2e/06-a11y-appearance-{light,dark}.png` |

> **Nota sobre Google Calendar OAuth:** El login interactivo de Google bloquea navegadores automatizados por políticas anti-bot; por ello, el adaptador se valida mediante pruebas TDD deterministas (`googleCalendarAdapter.test.ts`, `calendarService.test.ts`) más ejecución real en iOS Simulator documentada en [`docs/evidencias/05-google-calendar/`](docs/evidencias/05-google-calendar/).

### Videos Demostrativos (Examen y Dispositivo Físico)

- **Video demostrativo del examen:** [`https://youtu.be/f5M3VJnRiRk`](https://youtu.be/f5M3VJnRiRk) — Recorrido técnico y funcional por la arquitectura hexagonal, diseño UI bajo Apple HIG, accesibilidad, periféricos nativos iOS, integración con Supabase/Open-Meteo/Google Calendar y verificación de calidad.
- **Video de prueba completo en iPhone físico:** [`https://youtu.be/DBukBAHZKYA`](https://youtu.be/DBukBAHZKYA) — Flujos demostrados: Login en iOS con teclado activo, exploración y filtros por categoría, detalle con clima Open-Meteo y RSVP optimista, edición de horario con auto-sincronización bidireccional en **Apple Calendar (EventKit)** y **Google Calendar**, e instalación firmada nativa en dispositivo físico.
- **Evidencias de firma y verificación en iOS:** [`docs/evidencias/08-iphone-fisico/`](docs/evidencias/08-iphone-fisico/).

### Catálogo de Evidencias en el Repositorio

| Carpeta | Capturas | Enlace directo |
|---|---:|---|
| Autenticación y Supabase | 7 | [`docs/evidencias/01-autenticacion/`](docs/evidencias/01-autenticacion/) |
| Eventos, CRUD, Búsqueda y Perfil | 10 | [`docs/evidencias/02-eventos-crud/`](docs/evidencias/02-eventos-crud/) |
| Accesibilidad, Apple HIG y Dynamic Type | 11 | [`docs/evidencias/03-accesibilidad-hig/`](docs/evidencias/03-accesibilidad-hig/) |
| Periféricos Nativos iOS (Cámara, GPS, Maps, Share, EventKit) | 14 | [`docs/evidencias/04-perifericos-ios/`](docs/evidencias/04-perifericos-ios/) |
| Google Calendar OAuth 2.0 PKCE | 7 | [`docs/evidencias/05-google-calendar/`](docs/evidencias/05-google-calendar/) |
| Suite E2E Appium 4 `XCUITest` | 8 | [`docs/evidencias/e2e/`](docs/evidencias/e2e/) |
| Calidad Estática, Cobertura y Logs (`R19`) | 3 | [`docs/evidencias/07-calidad-y-logs/`](docs/evidencias/07-calidad-y-logs/) |
| Dispositivo Físico iPhone (+ [Video YouTube](https://youtu.be/DBukBAHZKYA)) | 2 | [`docs/evidencias/08-iphone-fisico/`](docs/evidencias/08-iphone-fisico/) |
| **Índice navegable completo** | **62** | [`docs/evidencias/README.md`](docs/evidencias/README.md) |

### Guía Rápida de Ejecución Local

1. **Variables de entorno:** Copiar `.env.example` a `.env` y completar `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` y (opcional para Fase 7) `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`.
2. **Instalar y compilar en iOS Simulator (macOS + Xcode):**
   ```bash
   bun install
   bunx expo run:ios
   ```
3. **Verificación completa de calidad:**
   ```bash
   bun test --coverage
   bun --bun x tsc --noEmit
   bun --bun x expo lint
   bun run audit:security
   bun run audit:a11y
   ```
4. **Simulación de escenarios iOS (`scripts/ios-scenarios.sh`):**
   ```bash
   ./scripts/ios-scenarios.sh gps santiago
   ./scripts/ios-scenarios.sh appearance dark
   ./scripts/ios-scenarios.sh reset-permissions
   ```

### Estructura del Repositorio

```text
panorama/
├─ README.md                        # Documentación maestra (100 pts de rúbrica)
├─ app.json                         # Configuración exclusiva iOS (com.ipss.panorama)
├─ package.json                     # Scripts de test, lint, auditorías, ios y e2e:ios
├─ supabase/migrations/             # Esquema Postgres, índices, RLS y Storage bucket
├─ scripts/                         # security-audit.ts, a11y-audit.ts, ios-scenarios.sh
├─ docs/evidencias/                 # Catálogo completo de 62 capturas (HIG, periféricos, Google Calendar, E2E, iPhone)
├─ e2e/                             # Config WDIO v10, Page Objects y 6 specs XCUITest
└─ src/
   ├─ app/                          # Expo Router: (auth)/, (tabs)/, event/[id], event/form
   ├─ components/                   # Componentes reutilizables HIG + accesibles
   ├─ constants/testIds.ts          # Catálogo único de 76 TEST_IDS
   ├─ theme/                        # Tokens Light/Dark WCAG, categorías, tipografía, grilla 8 pt
   ├─ domain/                       # Reglas puras, validadores, contraste WCAG, httpClient, redact
   ├─ ports/                        # Contratos hexagonales (Auth, Events, Weather, Calendar, etc.)
   ├─ adapters/                     # Supabase, Open-Meteo, EventKit, Google Calendar, Location, etc.
   ├─ services/                     # Casos de uso desacoplados
   ├─ hooks/                        # TanStack Query (SWR, paginación, optimistic UI) y A11y
   ├─ composition.ts                # Composition Root
   └─ __tests__/                    # 13 suites TDD (incluye fakes/, security.test.ts, a11y)
```
