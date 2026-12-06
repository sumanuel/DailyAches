# Plan para retomar DailyAches

Creado: 2026-10-22. Es una propuesta: las fases 0 a 2 salen del estado verificado del repo; las fases 3 a 5 son ideas por validar con el dueño del proyecto.

Convención: `[ ]` pendiente, `[x]` hecho. Esfuerzo: S (horas), M (1-2 días), L (varios días).

## Plan vigente (2026-12-05)

Lo demás de este documento es el historial de lo ya hecho. Se trabaja en este orden.

### Fase 1: Estabilizar
- [x] La casilla de WhatsApp, que no hacía nada, ahora habilita «Enviar mimos» en el menú de la persona: abre WhatsApp (`wa.me`) con un mensaje ya escrito sobre su dolor de hoy; exige el número con código de país (2026-12-05, `utils/mimos.js`). Probado en web sin abrir WhatsApp; falta en el móvil.
- [x] En Ajustes, «Animaciones» y «Reacciones del día»; la reacción periódica pasa de cada 2 a cada 10 minutos (2026-12-05).
- [x] Pantalla «A la app le dio un achaque» con «Intentar de nuevo» y registro de fallos en el teléfono, compartible desde Ajustes (2026-12-05). No se envía a ningún servicio: para ver fallos sin que el usuario los comparta haría falta uno externo (por ejemplo Sentry).
- [x] Límite de login en la API: 5 fallos por correo y dirección, 50 por dirección, en 15 minutos; responde 429 (2026-12-05). Vive en memoria y usa la dirección directa: detrás de un proxy hay que configurar las cabeceras antes de publicar.

### Fase 2: Robustez
- [x] Registrar sin conexión y enviar después (cola local, 2026-12-05). Solo crear: editar y borrar lo ya enviado necesita conexión. Abrir la app sin conexión ya no manda al login. Probado en web apagando la API; falta en el móvil. La API necesita la migración 005.
- [x] Pruebas automáticas al subir (CI) y pruebas de pantallas (2026-12-05): `__tests__/screens.test.js` y `.github/workflows/ci.yml` en la app y la API; primera ejecución en GitHub correcta en ambas.
- [ ] Prueba en un móvil real: huella, cámara y galería, animaciones, modo oscuro, recordatorios y exportar.

### Fase 3: Funciones
- [x] «Premios del Ay»: gala semanal de chiste (quejido de oro, actuación dramática, achaque estrella y revelación, disco rayado, lamento nocturno, premio a la resistencia) que se comparte como imagen (2026-12-05). Se abre desde «Tu semana». Probado en web, donde se comparte como texto; falta compartir la imagen en el móvil.
- [ ] «¿Qué lo alivió?» (siesta, pastilla, comida, mimos) y sus estadísticas.
- [ ] Seguimiento: preguntar «¿sigue el dolor?» y guardar cuánto duró.
- [ ] Podio del mes en lugar del histórico.

### Fase 4: Visual
- [ ] Mascota propia con estados de ánimo en lugar de emojis (falta decidir quién la dibuja).
- [ ] Inicio más corto para llegar antes a la libreta de hoy.
- [ ] El mismo estilo de cabecera en todas las pantallas.

### Pendiente de datos del dueño
- Recuperar contraseña por correo: proveedor y dominio.
- Publicar: cuentas de las tiendas, política de privacidad y URL real de la API.

---

## Preguntas abiertas (definen el alcance)

- [ ] ¿La app es personal o se publicará en tiendas?
- [ ] ¿`Dailyaches-api` está operativo y se puede modificar? Varias funcionalidades de la fase 4 requieren cambios en el backend.
- [ ] ¿Se mantiene el tono humorístico del roadmap original o se prioriza el tono "humano y calmado" de `.github/instructions/dailyaches-ui.instructions.md`?

---

## Fase 0: Ponerla a correr (S–M)

Objetivo: saber qué funciona hoy.

- [ ] Mergear `refactor/260424-add-skill` a `develop` y dejar `CLAUDE.md` y este plan commiteados.
- [x] Las dependencias instaladas son coherentes y `expo export --platform android` genera el bundle sin errores (2026-10-22). Falta abrir la app en un emulador o dispositivo.
- [x] Smoke test contra `Dailyaches-api` local (2026-10-22), por curl y no desde la app: registro, login, `/auth/me`, crear persona, tipo de dolor y registro, listar `/records` y `/records/today`, borrar todo y un 401 sin token. Todo respondió bien. Falta probarlo desde la app en un dispositivo o emulador.
- [ ] Anotar cada fallo encontrado en una sección "Bugs detectados" al final de este archivo.
- [x] `constants/api.js`: quitar la IP `192.168.1.10` hardcodeada, usar solo `EXPO_PUBLIC_API_URL` y añadir `.env.example`.
- [x] Quitar el `console.log` de requests en `utils/httpService.js` (o dejarlo solo bajo `__DEV__`).

## Fase 1: Base técnica y deuda (M–L)

Objetivo: poder cambiar cosas sin romperlas.

- [x] Partir `context/UserContext.js` (hecho 2026-10-23, 997 a 286 líneas): `utils/gamification.js` y `utils/apiMappers.js` (funciones puras), `context/AuthContext.js` (sesión y handler de 401) y `context/useRemoteData.js` (API de personas, tipos de dolor y registros). `useUser()` sigue siendo la fachada, así que las pantallas no cambiaron. Probado en la versión web contra la API local: login, persistencia tras recargar y cierre de sesión por token inválido. No probado en dispositivo ni crear/editar/borrar datos desde la UI.
- [ ] Definir una sola fuente de verdad: con sesión manda la API y AsyncStorage queda como caché; sin sesión, decidir si hay modo local o se exige cuenta.
- [x] Manejo de sesión expirada: `httpService.setUnauthorizedHandler` y `UserProvider` cierran la sesión ante un 401 con token (sin probar en dispositivo).
- [x] Jest (jest-expo) instalado (2026-10-23): 24 pruebas para `gamification`, `apiMappers` y `httpService` (`npm test`). Pendiente: pruebas de `utils/*Service.js` y de los contextos (hace falta `@testing-library/react-native`).
- [x] ESLint con `eslint-config-expo` y `npm run lint` (0 errores, 0 avisos desde 2026-10-23). Para ello los cargadores de `useRemoteData` y `getTodayRecords` ahora son estables con `useCallback`.
- [x] Estados de carga y error (2026-10-23): `useRemoteData` guarda `{ loading, loaded, error }` por recurso (`remoteStatus` en `useUser()`) y el componente `LoadStatusNotice` muestra un indicador de carga o un aviso con `Reintentar` en Inicio, Personas, Historial, Configurar dolores, Registro y Estadísticas. Probado en web con la API apagada y encendida; no revisado visualmente ni en dispositivo. Quedan fuera los errores al guardar (crear/editar/borrar), que cada pantalla sigue manejando por su cuenta.
- [x] Listas largas revisadas (2026-10-23): Personas y la lista de personas del Historial pasaron de `ScrollView` + `map` a `FlatList`; los registros de Estadísticas se muestran de 30 en 30 con `Ver más registros`; las listas de tipos de dolor usan el id como clave. Probado en web con 35 registros. Pendiente: `Inicio` monta todos los registros del día agrupados por persona (aceptable con pocos al día); los `FlatList` de Logros y Progreso tienen `scrollEnabled={false}` dentro de un `ScrollView` (12 elementos, sin virtualizar); `renderItem` de personas y dolores no está memoizado porque los manejadores (`openEdit`, `removePerson`…) se recrean en cada render.
- [ ] Actualizar `CONTEXTO_PROYECTO.md` y `MATRIZ_APP_BACKEND.md` al terminar la refactorización.

## Fase 2: Mejorar lo que ya existe (M cada bloque)

Los puntos son hipótesis a validar usando la app en la fase 0.

**Registro de dolor** (`RecordPainScreen`)
- [x] Registro rápido (2026-10-24): el tipo de dolor del último registro de esa persona llega preseleccionado y la intensidad 1-10 se elige con `PainLevelPicker` (antes se guardaba siempre 5, y no se mostraba en ninguna parte). La intensidad aparece ahora en Inicio y en Estadísticas. Probado en web contra la API local; no en dispositivo.
- [x] Editar y eliminar registros desde Inicio y desde el Historial de cada persona (2026-10-24). Eliminar oculta el registro al instante y muestra "Registro eliminado · Deshacer" durante 6 s; pasado ese tiempo se borra en la API (si el servidor falla, el registro vuelve y se avisa). Sustituye al diálogo de confirmación porque deshacer es menos intrusivo y funciona también en web. Si se cierra la app durante esos 6 s el registro no se borra. Probado en web contra la API local; no en dispositivo.
- [x] Rediseño de listas tras probar en un Android real (2026-11-03): la libreta de Inicio, el historial por persona, Personas e Historial usan `RecordRow` y `PersonRow` (tipo e intensidad primero, luego hora y nota; editar, compartir y eliminar en un menú ⋮), y Tipos de dolor desplaza toda la pantalla con el contador a la derecha de «Tipos disponibles». Las etiquetas de conteo ya no se cortan. Probado en web a 390 px; falta verlo en el móvil.
- [x] Segunda ronda tras probar en el móvil (2026-11-03): en la libreta de Inicio la persona es una banda de color con avatar redondo y los dolores son filas con icono cuadrado; las cabeceras de lista son compactas y sin contador; el historial detallado tiene los filtros más cortos (fechas sin año, tipos en una sola fila deslizable); Tipos de dolor usa el mismo menú de acciones; las gráficas de Estadísticas usan colores (uno por barra en los rankings, de verde azulado a coral por peso en las barras por día), todos con contraste 3:1 comprobado en la prueba de paletas. El menú «⋮» ahora es una hoja de acciones propia (`ActionMenu`) porque el de Paper no se cerraba en Android.
- [x] Historial detallado (2026-11-03): se quitaron los atajos «Este mes», «Mes anterior» y «Esta semana»; el rango abre siempre del primer al último día del mes actual y se cambia con los dos botones de fecha (dd-mm-yyyy).
- [x] Ajustes de forma (2026-11-03): los botones de fecha del historial muestran solo la fecha (con icono, sin «Desde»/«Hasta»); los iconos de dolor son redondos y los avatares de persona son cuadrados redondeados con borde gris; la intensidad `5/10` va a la derecha de la fila; en Registro, las tres personas con más registros llevan medalla 🥇🥈🥉 a la derecha (`utils/peopleRanking.js`, 6 pruebas; empates comparten lugar y no hay podio con una sola persona).
- [x] Reacciones y mensajes (2026-11-03): al eliminar un registro, una persona, un tipo de dolor o la cuenta cae una lluvia de caritas llorando (😢 😭 💧); al guardar un registro sale una animación según la intensidad (🍃 😌 hasta 🔥 🤯) y un mensaje de confirmación («Registro guardado · Garganta de Candy · intensidad 7», `ToastProvider`); y cada cierto tiempo (a los 25 s de abrir y luego cada ~2 min, solo con la app a la vista) la pantalla reacciona al día según dolores de hoy × personas: 0 confeti, 1 a 3 caritas con hojitas, 4 o 5 caritas tristes, 6 o más nubes de lluvia (`utils/dayMood.js`, 14 pruebas). Probado en web con tiempos alargados; el mensaje de «Persona eliminada» y «Tipo de dolor eliminado» no se vio porque el navegador de pruebas no puede aceptar el cuadro de confirmación.
- [x] Animaciones de humor (2026-11-03), sin librerías nuevas (Reanimated): confeti, corazones y emojis que salen del toque en una capa transparente sobre toda la app (`BurstProvider`, `utils/particles.js`, 10 pruebas). Al guardar un registro salen corazones; al desbloquear un logro, confeti; al subir de nivel, lluvia de confeti. Tocar la ilustración de Inicio manda corazones, los recuadros de estadística sueltan su emoji (🩹 ⚡ 🫶), la medalla del podio lanza confeti, los botones de intensidad sueltan emojis según el dolor (🍃 😬 🥵 🔥) y las barras de las gráficas crecen al aparecer y sueltan confeti de su color al tocarlas. Respeta «reducir movimiento». Probado en web (el panel de pruebas va a 3 fotogramas por segundo, así que se vio en cámara lenta); falta verlo con fluidez en el móvil.
- [x] Iconos de los registros (2026-11-03): en Historial (pestañas Hoy e Histórico) todos los dolores salían con el mismo icono porque el registro no guardaba el icono de su tipo y solo se miraba el nombre; ahora `getRecordIllustrationKey` usa el icono actual del tipo (como Inicio) y `mapRecord` conserva `pain_type_image`. 5 pruebas nuevas.
- [x] Agregar tipo de dolor (2026-11-03): el icono se elige en un modal (`PainIconField`), igual que el avatar de una persona: la pantalla muestra el icono actual con «Cambiar» y la hoja trae todos los iconos con su nombre legible. Probado en web.
- [x] Horas e intensidad (2026-11-03): toda hora se muestra como `hh:mm am/pm` en minúsculas (`utils/timeFormat.js`, 5 pruebas): Inicio, historial, texto de compartir, exportación CSV y PDF, fecha elegida al registrar y recordatorio (Ajustes). En las filas de registro la intensidad va como «Intensidad: 5», en la misma línea que la hora y alineada a la derecha; los botones de intensidad al registrar van centrados, de 5 en 5.
- [x] Registrar dolor (2026-11-03): el dolor se elige en un modal (`PainTypeField`): la pantalla muestra una tarjeta con el dolor elegido (el último usado con esa persona sale preseleccionado) y al tocarla se abre una hoja con buscador y la cuadrícula de dolores; sin dolor elegido se marca en rojo «Elige un tipo de dolor.». La pantalla queda mucho más corta. Probado en web.
- [x] Agregar persona (2026-11-03): «Relación» es un campo que abre una hoja con las opciones (`SelectField`); el avatar se elige en un modal (`AvatarField`) con «Tomar foto», «Elegir de la galería» y los avatares dibujados; la foto se recorta a cuadrado, se reduce a 192 px y se guarda como JPEG en `image_url` (unos 5 a 30 mil caracteres, sin cambios en la API: la columna es `text`). Se ve en Inicio, Registro e Historial (`PersonAvatar`). Probado en web simulando la selección del archivo (la cámara no existe en web); **falta probar la cámara, los permisos y el recorte en Android**.
- [x] Acceso (2026-11-03): ojo para ver u ocultar la contraseña en todos los campos de contraseña (`AppTextField`), y entrar con huella (`utils/biometricService.js`, 15 pruebas con módulos simulados): al iniciar sesión se activa con «Entrar con huella la próxima vez»; después aparece el botón «Entrar con huella»; Ajustes puede desactivarla; cambiar la contraseña o borrar la cuenta la borran. Guarda correo y contraseña en `expo-secure-store` protegidos por la huella. **Sin probar en un teléfono**: en web no existe, y solo se vio la interfaz forzándola. Pendiente comprobar en Android (Expo Go y build de desarrollo) el aviso de huella al guardar y al leer, y qué pasa al añadir otra huella.
- [x] Elegir cuándo fue el dolor (2026-11-02): al registrar, «¿Cuándo fue?» ofrece Ahora, Ayer, Hace 2 días y Hace 3 días (misma hora del día; `utils/recordDate.js`, 4 pruebas). Al editar se conserva la fecha. Probado en web contra la API local. «Otra fecha» abre el selector nativo (Android: fecha y luego hora; iOS: fecha y hora) o un `datetime-local` en web, rechaza el futuro y fechas anteriores a 2000 (`resolveRecordDate`, `components/RecordDateField.js`). Probado en web con la API local (se guardó el 20 oct a las 08:30 local); el selector nativo de Android e iOS no está probado.

**Historial** (`HistoryPeopleScreen`)
- [x] Filtros del historial por persona (se elige antes), rango de fechas (ya existía), tipo de dolor (chips con conteo) y búsqueda en notas y nombre del dolor, sin distinguir mayúsculas ni acentos (2026-10-24). Lógica en `utils/recordFilters.js` con 13 pruebas. Probado en web.
- [x] Registros agrupados por día con encabezados "Hoy", "Ayer" o "mar 20 oct 2026" y su conteo, en la pestaña Histórico. La agrupación en varios días solo está probada con pruebas unitarias: la API no permite crear registros con otra fecha.

**Estadísticas** (`StatsScreen`)
- [x] Pantalla Estadísticas (Más > Estadísticas, 2026-10-24) con selector semana/mes/año, navegación entre periodos y comparación con el periodo anterior (registros e intensidad media). Lógica en `utils/periodStats.js` con 16 pruebas. Probado en web con datos de prueba; la comparación entre periodos solo con pruebas unitarias, porque la API no permite fechas pasadas.
- [x] Gráficos de columnas (por día o por mes), barras por tipo de dolor y por persona, e intensidad media, dibujados con vistas (`components/BarCharts.js`) sin librería; `react-native-chart-kit` y `react-native-svg` siguen instalados pero sin usarse. Se pueden quitar o usar para gráficos más complejos.
- [ ] Estado vacío con ilustración y llamada a la acción.

**Progreso, niveles y logros**
- [x] Logros (2026-10-24): se desbloquean una sola vez (probado con pruebas); el progreso se reconstruye con los registros del servidor al iniciar sesión (`reconcileProgress`), de modo que un dispositivo nuevo o registros anteriores también cuentan; y el progreso local se guarda por usuario (`userData:<id>`), con migración única de la clave antigua. Antes dos cuentas en el mismo dispositivo compartían puntos y logros. Los logros siguen calculándose en el cliente: la API no los guarda (fase 4).
- [x] Progreso visible: tarjeta «Próximo logro» y, en cada logro bloqueado, barra y texto («12 de 20 registros», «295 de 395 pts»); contador «6 de 12 desbloqueados». Probado en web.

**Personas y tipos de dolor**
- [x] Validaciones y errores en español (2026-10-24): `utils/apiErrors.js` traduce los mensajes de la API (el original queda en `rawError`), `utils/validation.js` valida nombre, teléfono y fecha de nacimiento, y los formularios de Acceso, Registro, Persona, Dolor y Perfil muestran el error junto al campo o bajo el formulario (antes eran `Alert`, que no se ven en web). Con 20 pruebas nuevas y probado en web.
- [x] Avisos al eliminar (2026-10-24): al eliminar una persona con registros se dice cuántos tiene y que se borrarán con ella («Eliminar todo»); al eliminar un tipo de dolor que se usa se explica en cuántos registros y no se intenta. Hallazgo: la API devolvía un error 500 al borrar una persona con registros (clave foránea sin cascada en la tabla `records`), así que antes esa persona no se podía eliminar; ahora la app borra primero sus registros y después a la persona. Probado en web contra la API local.

**Perfil y ajustes**
- [ ] Cambio de contraseña y eliminación de cuenta (requiere API).
- [ ] Verificar que recuperar contraseña funciona de extremo a extremo.

## Fase 3: Funcionalidades nuevas (L, priorizar con el dueño)

Ordenadas por valor estimado frente a esfuerzo.

1. [x] **Recordatorios diarios** (2026-10-24): `Más > Configuración > Recordatorio diario`, con interruptor y hora (por defecto 20:00); notificación local diaria «¿Hubo algún dolor hoy?» con `expo-notifications`. Lógica en `utils/reminders.js` y `utils/reminderService.js` (14 pruebas con el módulo simulado). Pendiente de probar en un móvil real: no se pudo verificar que la notificación llegue; en web el interruptor sale desactivado. Es una notificación diaria fija: no se omite si ya hubo registros ese día, y se pierde al reinstalar hasta volver a activarla.
2. [ ] **Compartir** un registro, el resumen semanal o "día sin dolor" con una imagen generada; sin SDK de Facebook. Hecho (texto): el resumen semanal y cada registro se comparten como texto con la hoja del sistema. El mensaje de «día sin dolor» ya existe (en Inicio, por la noche). Pendiente: la imagen (hace falta capturar una vista, p. ej. `react-native-view-shot`).
3. [x] **Exportar historial** a CSV o PDF (2026-10-24): `Más > Exportar historial`, con persona, periodo (este mes, mes anterior, este año, todo) y formato. `utils/exportRecords.js` crea el CSV (con BOM para Excel, comillas escapadas y celdas que empiezan por `=`, `+`, `-` o `@` neutralizadas) y el informe HTML para el PDF (`expo-print`); `utils/exportService.js` escribe el archivo y lo comparte (`expo-file-system`, `expo-sharing`). 28 pruebas con los módulos simulados. En web se descarga el CSV (probado) y el PDF queda desactivado; en el móvil, la hoja de compartir y el PDF no están probados en un dispositivo real.
4. [x] **Resumen semanal** (2026-10-24): tarjeta «Tu semana» en Inicio (lunes a domingo) con registros, comparación con la semana anterior, intensidad media, días con dolor y dolor más frecuente; botón para ver las estadísticas y otro para compartirla como texto, sin nombres ni notas, que cuenta para el logro «Compartidor». `getWeeklyHighlights` y `buildWeeklyShareText` en `utils/periodStats.js`, con pruebas. Probado en web.
5. [x] **Detección de patrones** (2026-10-24): tarjeta «Patrones» en Estadísticas con el día de la semana, el momento del día (madrugada, mañana, tarde, noche) y el dolor que más destacan en el periodo y persona elegidos. Solo aparece un patrón con al menos 6 registros y cuando una opción concentra una parte clara (40 % para el día, 50 % para el momento y el dolor) y no hay empate; se redacta como observación, con el aviso de que no es un diagnóstico. `utils/patterns.js` con 9 pruebas; probado en web. Queda fuera el «momento del mes» (necesitaría saber el ciclo de cada persona).
6. [ ] **Etiquetas o desencadenantes** opcionales en cada registro (sueño, estrés, comida, medicación).
7. [ ] **Sección informativa** sobre por qué ocurren ciertos dolores (`InfoScreen` ya existe como base), con aviso de que no sustituye consejo médico.
8. [ ] **Modo sin conexión** con cola de sincronización: crear registros sin red y enviarlos después.
9. [x] **Mensajes dinámicos en Inicio** (2026-10-25): el encabezado saluda según la hora y por el nombre («Buenas noches, Ana») y todo el texto de Inicio tiene varias versiones con humor que rotan por día (título, descripción, etiquetas «Pronóstico», nota bajo el nivel, estado vacío, botón y cabecera de la bitácora), según lo anotado: día en calma (mañana, tarde, noche o madrugada), uno o dos episodios, varios achaques o un dolor intenso. El humor es sobre la situación (la libreta, el té, el expediente), no sobre quien tiene dolor; con un dolor intenso se cuida primero («Día para consentirse») y se recomienda consultar si no cede. Desde las 19:00, sin registros, salen «Compartir día tranquilo» (tres versiones, sin datos personales) y «Anotar un dolor». Todos los textos están en `utils/homeMessages.js` (el sitio para añadir más versiones), con 18 pruebas; probado en web.
10. [ ] **Bloqueo con PIN o biometría**, porque son datos de salud.
11. [ ] **Widget o acceso directo** para registrar con un toque (mejora posterior).

## Fase 4: Cambios necesarios en el backend (según fases 2 y 3)

- [ ] Endpoint de logros y puntos persistidos en servidor (hoy se calculan en el cliente).
- [ ] Endpoints de estadísticas agregadas (por rango y por persona) para no calcular todo en el teléfono.
- [ ] Registro de token de notificaciones push.
- [ ] Cambio de contraseña, eliminación de cuenta y exportación.
- [x] Paginación en `GET /api/records` (2026-11-02, en `Dailyaches-api`): `limit` (1..200), `offset`, `from` (inclusivo), `to` (exclusivo), `person_id` y `pain_type_id`; responde `{ records, total, limit, offset }` y sin `limit` devuelve todo, como antes. La app pide los registros de 200 en 200 (2026-11-02, `utils/recordsPaging.js`, 6 pruebas): ninguna petición carga todo el historial, pero la app sigue guardando todos los registros en memoria porque Inicio, Estadísticas, Patrones, Exportar y los conteos de Personas/Dolores los calculan en el dispositivo. Probado en web con 450 registros (3 páginas, sin duplicados). Cargar solo una ventana reciente exigiría agregados en la API (conteos por persona y tipo, estadísticas por periodo) y reescribir esas pantallas: hacerlo si el historial real llega a miles de registros.
- [x] Borrar una persona borra sus registros (migración 002, cascada); borrar un tipo de dolor con registros sigue dando 409. La app ya no borra los registros uno a uno.
- [x] `created_at` opcional en `POST` y `PUT /api/records` (entre 2000-01-01 y ahora). La app ya deja elegir hasta 3 días atrás (2026-11-02).
- [x] La API tiene migraciones numeradas (`npm run migrate`) y pruebas de integración (`npm test`, schema `dailyaches_test`, 14 casos). Respaldo previo con `pg_dump` en `C:\Users\user\DailyAches-backups`.
- [ ] Decidido el 2026-11-02: borrar un tipo con registros se bloquea con 409; los logros y puntos irán al servidor; el correo de recuperación espera datos del proveedor.
- [x] Cambiar contraseña y eliminar cuenta (2026-11-02): `PUT /api/auth/password` y `DELETE /api/auth/account` en la API (migración 003, tokens con marca de versión de contraseña: al cambiarla se cierran las otras sesiones; contraseña incorrecta = 403 para no cerrar la sesión por un 401) y pantallas `ChangePasswordScreen` y `DeleteAccountScreen` desde Más → Perfil → Seguridad. Borrar la cuenta limpia también los datos locales. API: 24 pruebas de integración; app: 264 pruebas. Probado de punta a punta en web.
- [x] Logros y puntos en el servidor (2026-11-02): migración 004 (`user_progress`, `user_achievements`), reglas en `server/utils/gamification.ts`, `GET /api/progress`, `POST /api/progress/achievements/:id` (solo «Compartidor») y `progress` en la respuesta de `POST /api/records`, todo en una transacción. Una cuenta anterior parte de sus registros. La app (`utils/serverProgress.js`, `utils/progressService.js`) muestra lo que devuelve el servidor; si no responde, sigue el cálculo local de antes (`reconcileProgress`, `incrementRecords`). Al entrar reclama en el servidor el logro de compartir que solo tenía el dispositivo. API: 37 pruebas (con valores de referencia generados desde las reglas de la app); app: 281. Probado de punta a punta en web.
- [ ] Siguiente en la API: recuperar contraseña (pendiente proveedor de correo). Queda duplicada la definición de logros y niveles entre la API y la app; un cambio de reglas hay que hacerlo en ambos lados (la prueba de valores de referencia avisa en la API). La pantalla de recuperar contraseña ya no finge enviar un correo (2026-11-02): `ForgotPasswordScreen` avisa que la recuperación aún no está disponible; cuando la API tenga el endpoint (y el proveedor de correo), hay que volver a poner el formulario.
- [ ] Documentar cada cambio en `MATRIZ_APP_BACKEND.md` y probar los contratos snake_case de punta a punta.

## Fase 5: Mejoras de diseño (M–L)

Base: la guía `.github/instructions/dailyaches-ui.instructions.md` (calmado, humano, tarjetas suaves, tokens del tema).

- [ ] **Sistema de diseño ligero**: tokens de espaciado, radios y tipografía en `ThemeContext` y componentes compartidos (`Card`, `SectionHeader`, `EmptyState`, `ListRow`) para que tarjetas similares tengan el mismo padding y radio.
- [ ] **Inicio**: una acción principal clara ("Registrar un dolor"), luego estadísticas del día y después los registros; decidir el rediseño que se revirtió en abril.
- [x] **Estados vacíos** con una ilustración, un mensaje corto y una llamada a la acción: componente `components/EmptyState.js` usado en Registro, Historial, Estadísticas, Configurar dolores y Logros. Inicio y Exportar conservan su aviso propio.
- [x] **Modo oscuro y contraste** (2026-11-01): las paletas pasan a `constants/palettes.js` y una prueba (`utils/__tests__/palettes.test.js`, con `utils/contrast.js`) exige contraste AA (4.5:1) en 23 combinaciones de texto y fondo reales, en claro y oscuro. El tema claro fallaba en 6: texto blanco sobre el coral de los botones (2,8:1), el coral como texto (2,7:1), el azul secundario, el color de error y el gris secundario sobre el azul claro. Se ajustó el primario a un rojo tomate más profundo (`#C4342A`), el secundario, el error y el gris secundario; el oscuro ya cumplía. Los únicos colores fijos fuera del tema son dos velos de modal. Probado en web en claro y oscuro.
- [ ] **Accesibilidad**: hecho (2026-11-01) contraste AA en ambos temas y áreas táctiles de 44 px en los iconos de acción (`components/ActionIcon.js`, que además avisa en desarrollo si falta `accessibilityLabel`), más etiquetas y estado «seleccionado» en la cuadrícula de dolores y el botón de agregar persona. Hecho (2026-11-02) escalado de fuente: botones y selector de intensidad crecen con el texto (`minHeight`), los emojis decorativos no escalan y se ocultan a los lectores (`aria-hidden`), y los títulos de pantalla y sección tienen rol de encabezado. Pendiente: probar en un móvil con el texto del sistema al máximo, revisión con TalkBack/VoiceOver y las áreas táctiles de chips y botones pequeños.
- [ ] **Microinteracciones**: hecho (2026-11-02) `components/PressableScale.js` (se hunde al pulsar y rebota al elegir; lo usan los dolores y la intensidad de Registrar) y entrada suave de `EmptyState`; Reanimated respeta «reducir movimiento». Hecho (2026-11-02) el aviso al guardar un registro, desbloquear un logro o subir de nivel: `components/ProgressCelebration.js` (banner con entrada animada, sin animación de salida porque en web Reanimated daba errores `removeChild`) sobre `utils/progressEvents.js`, que calcula qué cambió y el mensaje. Pendiente: ver el movimiento en un móvil.
- [x] **Onboarding** de 3 pantallas en el primer uso (`screens/OnboardingScreen.js`, pasos en `utils/onboarding.js`): una vez por dispositivo, con «Ver la guía otra vez» en Más. Queda opcional que la guía lleve a crear la primera persona.
- [x] **Gráficos** (2026-11-02): las gráficas son vistas propias (`components/BarCharts.js`), no `react-native-chart-kit`, y siguen el tema. Las barras ya cumplían 3:1 sobre la tarjeta y su carril (5,3:1 claro, 6,9:1 oscuro); el carril apenas se veía (1,1:1), así que pasa a `outlineVariant` y el tramo sin registros a `outline`. Una prueba en `palettes.test.js` fija el contraste de las barras. No se sustituye ninguna librería.
- [ ] **Consistencia de copy**: textos cortos y amables en español; evitar un humor que reste respeto al dominio de salud.
- [ ] **Imágenes**: usar `expo-image` con caché para las ilustraciones y avatares.

## Fase 6: Publicación (M)

- [ ] URL real de la API y variables por entorno (desarrollo, staging y producción).
- [ ] Configurar EAS Build (`eas.json`), identificadores de paquete, versión y permisos en `app.json`.
- [ ] Probar en dispositivo físico Android e iOS.
- [ ] Política de privacidad y aviso de que no es una herramienta médica (necesarios para las tiendas, al tratarse de datos de salud).
- [ ] Reporte de errores (Sentry u otro) y analítica mínima.
- [ ] Beta cerrada (TestFlight / pruebas internas de Google Play) antes de publicar.

## Orden sugerido

1. Fase 0 completa.
2. Fase 1 (divisor de `UserContext`, sesión, tests).
3. Fase 2 y fase 5 en paralelo, pantalla por pantalla, para no tocar dos veces los mismos archivos.
4. Fase 3 con 1 a 4 primero (recordatorios, compartir, exportar, resumen semanal); fase 4 cuando alguna de esas lo requiera.
5. Fase 6 al cerrar la primera versión.

## Bugs detectados

_Hallazgos de la fase 0 (2026-10-22):_

- [ ] `Dailyaches-api` (carpeta hermana `../Dailyaches-api`, Nuxt + PostgreSQL) no responde en `localhost:3000`. Para el smoke test hay que levantarla con `npm run dev:lan` y tener PostgreSQL y su `.env` configurados.
- [x] Resuelto el 2026-10-22: `expo-doctor` pasa 18/18. Se instalaron `react-native-worklets` y `react-native-svg`, se actualizaron `expo` (~54.0.37) y `babel-preset-expo`, se añadió `expo-constants` como dependencia directa y un `overrides` en `package.json` fija `react-native-safe-area-context` en ~5.6.0 (antes `react-native-calendars` anidaba la 4.5.0).
- [x] Quitado el plugin explícito de Reanimated de `babel.config.js` (`babel-preset-expo` lo añade solo si hace falta); las dependencias siguen instaladas.
- [x] `app.json`: `name` pasó a `DailyAches` y `slug` a `dailyaches`. `userInterfaceStyle` se queda en `light` porque el modo oscuro es un interruptor dentro de la app (`ThemeContext`), no sigue al sistema.
- [x] Los ids de la API son strings, pero la app ya los convierte con `String()` en `utils/apiMappers.js`, así que no hay riesgo de comparaciones por tipo.
- [ ] `AuthService.isAuthenticated()` trata cualquier fallo de `/auth/me`, incluido un corte de red, como sesión cerrada; distinguir 401 de errores de red.
- [ ] `LoginScreen` llama a `navigation.getParent()?.replace("Main")` tras el login y React Navigation avisa de que ninguna pantalla `Main` lo maneja; el cambio de pantalla ya lo hace `isAuthenticated`, así que esa línea sobra.
- [ ] `RegisterScreen` usa `AuthService.register` directo: guarda el token pero no activa `isAuthenticated`; después pide iniciar sesión. Decidir si debe entrar directo con `register` del contexto.
- [ ] Aviso de React en web: un input pasa de no controlado a controlado (algún formulario inicia con `undefined`).
- [ ] `MoreScreen` confirma el cierre de sesión con `Alert.alert`, que no hace nada en react-native-web; solo funciona en móvil.
- [x] `httpService` no cancelaba el temporizador de timeout cuando `fetch` fallaba; ahora lo limpia en un `finally` (lo detectó Jest como proceso sin cerrar).
- [x] `@expo/vector-icons` y `expo-font` se usaban sin estar declarados; ahora son dependencias directas y `expo-doctor` pasa 18/18.
- [x] `RecordPainScreen` mostraba "¡Registrado!" aunque la API rechazara el registro (los servicios devuelven `{ success: false }` sin lanzar); ahora comprueba el resultado, muestra el error y no sale de la pantalla.
- [x] `RecordPainScreen` leía `painTypes` y `setValue` en un efecto declarado antes que ellos; reordenado.
- [ ] Los filtros del Historial no se pueden usar sin elegir antes una persona; valorar una vista global (todas las personas) y los presets "este año" y "todo".
- [x] Inicio borraba registros solo en local (`deleteRecord`): el registro seguía en el servidor y reaparecía al recargar. Ahora todos los borrados pasan por la API (`scheduleDeleteRecord`).
- [ ] Al borrar un registro no se restan los puntos que dio (los logros ya desbloqueados tampoco se revierten); decidir si es lo deseado.
- [x] Compartir un registro desbloqueaba el logro 5 («Veinte al Archivo») en lugar del 12 («Compartidor»), porque los ids cambiaron; ahora usa `SHARE_ACHIEVEMENT_ID`.
- [ ] `AchievementsScreen` y `LevelScreen` no están en ninguna ruta; revisar si se eliminan.
- [ ] Al migrar la clave antigua `userData`, el primer usuario que inicie sesión en el dispositivo se queda con ese progreso (no hay forma de saber de quién era).
- [x] Guardar una persona, un tipo de dolor o el perfil cerraba la pantalla aunque la API fallara (o, en el perfil, decía "actualizados" tras guardar solo en local). Ahora esas acciones devuelven `{ success, error }`, no cierran si falla y muestran el motivo. Eliminar una persona o un tipo de dolor tampoco los quita ya de la lista local si el servidor lo rechaza.
- [x] Con la fecha de nacimiento, la API devuelve un timestamp ISO; ahora se muestra solo la parte AAAA-MM-DD (`toDateInput`). Se puede vaciar teléfono y fecha (antes se quedaba el valor anterior).
- [x] En web, un fallo de red salía como "Failed to fetch"; ahora es "Error de conexión. Verifica tu conexión a internet.". Ningún mensaje de excepción en inglés llega ya al usuario.
- [ ] Probar el recordatorio en un dispositivo (permiso, hora exacta, Android 13+ y iOS) antes de darlo por bueno; en Expo Go para Android las notificaciones remotas no existen pero las locales deberían funcionar.
- [ ] Backend (fase 4): poner `ON DELETE CASCADE` en `records.person_id` (o un endpoint que borre persona y registros en una sola transacción). Hoy, si falla a mitad, la persona queda sin parte de sus registros; la app lo avisa y recarga.
- [x] Los diálogos de confirmación y aviso usan `utils/confirm.js`, que en web recurre a `window.confirm`/`alert` (`Alert.alert` no hace nada en react-native-web).
- [ ] Probar en un móvil real la exportación: que `Sharing.shareAsync` abra la hoja de compartir con el CSV y el PDF, y que el PDF se vea bien (saltos de página en historiales largos).
- [ ] Los datos exportados son de salud: no hay aviso de privacidad antes de compartirlos; valorar un texto breve en la pantalla.
- [x] Actualización a Expo SDK 58 (2026-10-25): Expo Go de la tienda ya es la versión 58 y no abría el proyecto (SDK 54). Se pasó a `expo@58` (React Native 0.88, React 19.3, Jest 30) con `npx expo install --fix`. Cambios necesarios: `app.json` sin `newArchEnabled` ni `android.edgeToEdgeEnabled` (ya son lo único posible), el `splash` pasa al plugin `expo-splash-screen` (instalado), `overrides` de `react-native-safe-area-context` apuntando a la versión directa, `jest.modulePaths` para que `jest-expo` encuentre `expo-modules-core` (queda anidado dentro de `expo`) y `eslint-config-expo` 58 (reglas nuevas de React: `set-state-in-effect`; se reescribieron `StatsScreen` y `ThemeContext` y se justificaron las excepciones de `ProfileScreen` y `RecordPainScreen`). En SDK 58 `File.write` de `expo-file-system` es asíncrono: `exportService` ahora espera la escritura antes de compartir (antes podía compartir el CSV vacío) y una prueba lo comprueba. `expo-doctor` 20/20; en web probado Inicio, Registro, Historial y Estadísticas. No probado en un móvil: confirmar con Expo Go que abre y revisar recordatorios, exportar y compartir.
- [ ] Revisar con calma las dependencias sin uso: `react-native-chart-kit` y `react-native-svg` (no se usan en el código), `axios` y `expo-image`.
- [x] Expo Go 58 se cerraba al abrir con «Cannot find native module 'ExpoTopicSubscriptionModule'» (2026-10-26): `expo-notifications` necesita un módulo nativo que Expo Go no incluye y, al importarse en el arranque, tumbaba toda la app. Ahora `reminderService` lo carga solo cuando se usa y, si falta (Expo Go) o en web, el recordatorio aparece como no disponible con un aviso; lo mismo con `expo-file-system`, `expo-sharing` y `expo-print` en la exportación. Para probar el recordatorio hace falta una *development build* (`npx expo run:android` / EAS), no Expo Go. Con pruebas que simulan el módulo ausente.
- [x] Dos errores de consola en el móvil (2026-10-26): (1) `REPLACE Main was not handled`: `LoginScreen` navegaba a mano tras el login; se quitó, el cambio de pantalla ya lo hace `isAuthenticated`. (2) `VirtualizedLists should never be nested inside plain ScrollViews`: había `FlatList` dentro de pantallas con `ScrollView` (cuadrícula de dolores en `RecordPainScreen`, logros en `ProgressScreen` y la lista de `HistoryPeopleScreen`); ahora son vistas normales o la pantalla sin scroll propio. Los formularios de acceso tienen `defaultValues`. Sigue saliendo en web un aviso de React de input no controlado cuyo origen no localicé (no afecta al uso).
- [x] Parches de Expo aplicados el 2026-11-02 con `npx expo install --fix` (`expo` 58.0.22, `react-native` 0.88.1, `expo-notifications` 58.1.7 y otros 9): `expo-doctor` 20/20, 247 pruebas, lint limpio y bundles de Android y web compilan. Expo añadió los plugins `expo-image` y `expo-sharing` a `app.json`. No probado en un móvil.
- [ ] Al probar en web con otros proyectos abiertos (Rapidito PM en 8099, un Express en 3100), `localhost` puede apuntar a otra app: usar puertos libres y `127.0.0.1` para la API.
