# Catálogo de Evidencias — Panorama (iOS)

> [← Volver al `README.md` principal](../../README.md) · **Video demo en iPhone físico:** [`https://youtu.be/DBukBAHZKYA`](https://youtu.be/DBukBAHZKYA)  
> **Proyecto:** Panorama (`com.ipss.panorama`) — Examen Transversal `IF204` (Desarrollo de Aplicaciones Móviles)  
> **Total:** 62 capturas verificadas en 8 carpetas temáticas + video demo en dispositivo físico.

---

## Índice General por Bloque Temático

| Carpeta | Capturas | Contenido principal | Indicadores de Rúbrica |
|---|---:|---|---|
| [`01-autenticacion/`](01-autenticacion/) | 7 | Login Light/Dark, registro con confirmación de contraseña, mensaje de éxito, redirect URL y usuario en Supabase | `I5`, `I8` |
| [`02-eventos-crud/`](02-eventos-crud/) | 10 | Búsqueda *debounced* + filtros, formulario `formSheet`, detalle + **Panoramas similares**, edición, cancelación, eliminación, `Mis Eventos` y `Perfil` | `I5`, `I8`, `I9` |
| [`03-accesibilidad-hig/`](03-accesibilidad-hig/) | 11 | Pares Light/Dark (`Explorar`, `Detalle`), Xcode Accessibility Inspector (`0 warnings, 0 duplicates`) y *Dynamic Type* en 5 vistas | `I4`, `I6` |
| [`04-perifericos-ios/`](04-perifericos-ios/) | 14 | Cámara (*rationale* + fallback Fototeca + portada `16:9`), GPS `whenInUse` + Apple Maps, *Share Sheet* nativo y EventKit (exportación, idempotencia e importación) | `I7`, `I8` |
| [`05-google-calendar/`](05-google-calendar/) | 7 | OAuth 2.0 PKCE conectado, `ActionSheetIOS`, detalle sincronizado, resultado en Google Calendar Web, actualización idempotente, importación y desconexión | `I2`, `I7`, `I8` |
| [`e2e/`](e2e/) | 8 | 7 capturas automáticas de Appium 4 `XCUITest` + resumen en terminal **`6 passed, 6 total (100% completed)`** | `I5`, `I6`, `I7`, `I8` |
| [`07-calidad-y-logs/`](07-calidad-y-logs/) | 3 | `bun test --coverage`, auditorías estáticas (`audit:security`, `audit:a11y`, `tsc`, `lint` en `0` hallazgos) y logs nativos sin secretos | `I6`, `I8`, `I9` |
| [`08-iphone-fisico/`](08-iphone-fisico/) | 2 | Firma nativa en Xcode y verificación `Panorama - Verificada` en iPhone físico ([ver video demo](https://youtu.be/DBukBAHZKYA)) | `I1`, `I7` |

---

## 1. Autenticación y Supabase (`01-autenticacion/` — 7 capturas)

| Login Light Mode | Login Dark Mode | Vista de Registro | Registro Exitoso |
|---|---|---|---|
| ![Login Light](01-autenticacion/01-login-light.png) | ![Login Dark](01-autenticacion/02-login-dark.png) | ![Vista Registro](01-autenticacion/03-vista-registro.png) | ![Registro Exitoso](01-autenticacion/05-registro-exitoso.png) |

- [`01-login-light.png`](01-autenticacion/01-login-light.png)
- [`02-login-dark.png`](01-autenticacion/02-login-dark.png)
- [`03-vista-registro.png`](01-autenticacion/03-vista-registro.png)
- [`04-registro-confirmacion-contrasena.png`](01-autenticacion/04-registro-confirmacion-contrasena.png)
- [`05-registro-exitoso.png`](01-autenticacion/05-registro-exitoso.png)
- [`06-supabase-redirect-url.png`](01-autenticacion/06-supabase-redirect-url.png)
- [`07-supabase-usuario-registrado.png`](01-autenticacion/07-supabase-usuario-registrado.png)

---

## 2. Eventos, CRUD, Búsqueda y Perfil (`02-eventos-crud/` — 10 capturas)

| Búsqueda y Filtro | Formulario `formSheet` | Detalle + Similares | Mis Eventos (Organizados) |
|---|---|---|---|
| ![Búsqueda y Filtro](02-eventos-crud/01-explorar-busqueda-y-filtro.png) | ![Nuevo Panorama](02-eventos-crud/03-formulario-nuevo-panorama.png) | ![Panoramas Similares](02-eventos-crud/04-detalle-y-panoramas-similares.png) | ![Mis Eventos](02-eventos-crud/08-mis-eventos-organizados.png) |

- [`01-explorar-busqueda-y-filtro.png`](02-eventos-crud/01-explorar-busqueda-y-filtro.png)
- [`02-formulario-validacion-error.png`](02-eventos-crud/02-formulario-validacion-error.png)
- [`03-formulario-nuevo-panorama.png`](02-eventos-crud/03-formulario-nuevo-panorama.png)
- [`04-detalle-y-panoramas-similares.png`](02-eventos-crud/04-detalle-y-panoramas-similares.png)
- [`05-evento-editado.png`](02-eventos-crud/05-evento-editado.png)
- [`06-evento-cancelado.png`](02-eventos-crud/06-evento-cancelado.png)
- [`07-evento-eliminado-alerta.png`](02-eventos-crud/07-evento-eliminado-alerta.png)
- [`08-mis-eventos-organizados.png`](02-eventos-crud/08-mis-eventos-organizados.png)
- [`09-mis-eventos-asistire.png`](02-eventos-crud/09-mis-eventos-asistire.png)
- [`10-perfil-actualizado.png`](02-eventos-crud/10-perfil-actualizado.png)

---

## 3. Accesibilidad, Apple HIG y WCAG (`03-accesibilidad-hig/` — 11 capturas)

| Explorar Light | Explorar Dark | Xcode Audit (`0 warnings`) | Dynamic Type (`Explorar`) |
|---|---|---|---|
| ![Explorar Light](03-accesibilidad-hig/01-explorar-light.png) | ![Explorar Dark](03-accesibilidad-hig/02-explorar-dark.png) | ![Xcode Audit](03-accesibilidad-hig/06-xcode-a11y-audit-0-warnings.png) | ![Dynamic Type](03-accesibilidad-hig/08-dynamic-type-explorar.png) |

- [`01-explorar-light.png`](03-accesibilidad-hig/01-explorar-light.png)
- [`02-explorar-dark.png`](03-accesibilidad-hig/02-explorar-dark.png)
- [`03-detalle-light.png`](03-accesibilidad-hig/03-detalle-light.png)
- [`04-detalle-dark.png`](03-accesibilidad-hig/04-detalle-dark.png)
- [`05-xcode-a11y-inspector-elementos.png`](03-accesibilidad-hig/05-xcode-a11y-inspector-elementos.png)
- [`06-xcode-a11y-audit-0-warnings.png`](03-accesibilidad-hig/06-xcode-a11y-audit-0-warnings.png)
- [`07-dynamic-type-login.png`](03-accesibilidad-hig/07-dynamic-type-login.png)
- [`08-dynamic-type-explorar.png`](03-accesibilidad-hig/08-dynamic-type-explorar.png)
- [`09-dynamic-type-detalle.png`](03-accesibilidad-hig/09-dynamic-type-detalle.png)
- [`10-dynamic-type-calendario.png`](03-accesibilidad-hig/10-dynamic-type-calendario.png)
- [`11-dynamic-type-perfil.png`](03-accesibilidad-hig/11-dynamic-type-perfil.png)

---

## 4. Periféricos Nativos iOS (`04-perifericos-ios/` — 14 capturas)

| Fallback Cámara → Fototeca | GPS `whenInUse` | Apple Maps desde Panorama | EventKit Idempotente |
|---|---|---|---|
| ![Fallback Fototeca](04-perifericos-ios/02-camara-fallback-fototeca.png) | ![GPS whenInUse](04-perifericos-ios/06-gps-permiso-when-in-use.png) | ![Apple Maps](04-perifericos-ios/08-apple-maps-desde-panorama.png) | ![EventKit Idempotente](04-perifericos-ios/13-eventkit-actualizacion-idempotente.png) |

- [`01-camara-rationale-modal.png`](04-perifericos-ios/01-camara-rationale-modal.png)
- [`02-camara-fallback-fototeca.png`](04-perifericos-ios/02-camara-fallback-fototeca.png)
- [`03-portada-seleccionada-16x9.png`](04-perifericos-ios/03-portada-seleccionada-16x9.png)
- [`04-gps-permisos-reiniciados-terminal.png`](04-perifericos-ios/04-gps-permisos-reiniciados-terminal.png)
- [`05-gps-rationale-modal.png`](04-perifericos-ios/05-gps-rationale-modal.png)
- [`06-gps-permiso-when-in-use.png`](04-perifericos-ios/06-gps-permiso-when-in-use.png)
- [`07-gps-coordenadas-autocompletadas.png`](04-perifericos-ios/07-gps-coordenadas-autocompletadas.png)
- [`08-apple-maps-desde-panorama.png`](04-perifericos-ios/08-apple-maps-desde-panorama.png)
- [`09-share-sheet-nativo.png`](04-perifericos-ios/09-share-sheet-nativo.png)
- [`10-eventkit-rationale-modal.png`](04-perifericos-ios/10-eventkit-rationale-modal.png)
- [`11-eventkit-permiso-calendario.png`](04-perifericos-ios/11-eventkit-permiso-calendario.png)
- [`12-eventkit-evento-en-apple-calendar.png`](04-perifericos-ios/12-eventkit-evento-en-apple-calendar.png)
- [`13-eventkit-actualizacion-idempotente.png`](04-perifericos-ios/13-eventkit-actualizacion-idempotente.png)
- [`14-eventkit-importar-evento.png`](04-perifericos-ios/14-eventkit-importar-evento.png)

---

## 5. Google Calendar OAuth 2.0 PKCE (`05-google-calendar/` — 7 capturas)

| Cuenta Conectada | `ActionSheetIOS` | Google Calendar Web | Actualización Idempotente |
|---|---|---|---|
| ![Google Conectado](05-google-calendar/01-google-calendar-conectado.png) | ![ActionSheetIOS](05-google-calendar/02-action-sheet-sincronizar-google.png) | ![Google Web](05-google-calendar/04-evento-en-google-calendar-web.png) | ![Google Idempotente](05-google-calendar/05-google-actualizacion-idempotente.png) |

- [`01-google-calendar-conectado.png`](05-google-calendar/01-google-calendar-conectado.png)
- [`02-action-sheet-sincronizar-google.png`](05-google-calendar/02-action-sheet-sincronizar-google.png)
- [`03-detalle-evento-sincronizado.png`](05-google-calendar/03-detalle-evento-sincronizado.png)
- [`04-evento-en-google-calendar-web.png`](05-google-calendar/04-evento-en-google-calendar-web.png)
- [`05-google-actualizacion-idempotente.png`](05-google-calendar/05-google-actualizacion-idempotente.png)
- [`06-google-importar-evento.png`](05-google-calendar/06-google-importar-evento.png)
- [`07-google-desconectado.png`](05-google-calendar/07-google-desconectado.png)

---

## 6. Pruebas E2E Appium 4 `XCUITest` (`e2e/` — 8 capturas)

- [`01-auth-session.png`](e2e/01-auth-session.png)
- [`02-events-crud.png`](e2e/02-events-crud.png)
- [`03-search-rsvp.png`](e2e/03-search-rsvp.png)
- [`04-location-weather.png`](e2e/04-location-weather.png)
- [`05-calendar-permissions.png`](e2e/05-calendar-permissions.png)
- [`06-a11y-appearance-light.png`](e2e/06-a11y-appearance-light.png)
- [`06-a11y-appearance-dark.png`](e2e/06-a11y-appearance-dark.png)
- [`07-terminal-resumen-6-de-6-passed.png`](e2e/07-terminal-resumen-6-de-6-passed.png)

---

## 7. Calidad Estática, Cobertura y Logs (`07-calidad-y-logs/` — 3 capturas)

- [`01-bun-test-coverage.png`](07-calidad-y-logs/01-bun-test-coverage.png)
- [`02-auditoria-estatica-security-a11y-tsc-lint.png`](07-calidad-y-logs/02-auditoria-estatica-security-a11y-tsc-lint.png)
- [`03-logs-nativos-sin-secretos.png`](07-calidad-y-logs/03-logs-nativos-sin-secretos.png)

---

## 8. Dispositivo Físico iPhone (`08-iphone-fisico/` — 2 capturas + Video)

- **Video demo completo en iPhone físico:** [`https://youtu.be/DBukBAHZKYA`](https://youtu.be/DBukBAHZKYA)
- [`01-build-nativo-firma-xcode.png`](08-iphone-fisico/01-build-nativo-firma-xcode.png)
- [`02-app-panorama-verificada-ios.png`](08-iphone-fisico/02-app-panorama-verificada-ios.png)
