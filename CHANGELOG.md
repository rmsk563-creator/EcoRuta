# Changelog

## 0.7.0 (build 20) — Fase 11D

- Informes personales A4 con filtros por modalidad, periodos naturales y personalizado, gráficos, comparaciones, metas y logros.
- Estudio creativo con cinco tipos, cinco estilos y tres formatos PNG. Vista previa del mismo archivo que se guarda o comparte.
- Privacidad por defecto, trazado esquemático voluntario y generación local.
- Build 20 instalada por Wi-Fi sobre la build 19.

## 0.7.0 (build 19) — Fase 11C

- Mis logros en Impacto y resumen en Perfil con seis niveles, doce insignias SVG, XP, calendario, rachas e historial.
- Recompensas derivadas del historial y bonos de metas revalidados. Copia optativa y preferencias de celebración locales.
- Build 19 instalada y lanzada por Wi-Fi sobre la build 18.
- Fase 11C cerrada con 39 comprobaciones físicas del propietario registradas en QA.

## 0.7.0 (build 18) — Fase 11B

- Fase cerrada con 34 comprobaciones físicas del propietario registradas en QA.

- Metas voluntarias de distancia, tiempo activo y días de actividad por periodo y modalidad.
- Anillos con objetivos editables e historial, celebraciones por recorridos guardados y respaldo independiente de metas.
- Migración aditiva de SQLite, con configuración local y progreso calculado desde el historial.
- Build 18 instalada y lanzada por Wi-Fi sobre la build 17.

## 0.7.0 (build 17) — Fase 11A

- Quinta pestaña Impacto con periodos, filtros, métricas GPS, gráficos y comparación temporal. Actividad conserva historial y Favoritos.
- CO₂ estimado solo con distancia GPS fiable y sustitución de automóvil confirmada.
- Build 17 instalada y lanzada por Wi-Fi sobre la build 16.
- Fase 11A cerrada con las 27 comprobaciones físicas del propietario registradas en QA.

## 0.7.0 (build 16) — Piloto de la Fase 10D

- Primera actualización de desarrollo instalada y lanzada por Wi-Fi en el iPhone 15 Pro Max, sobre la build 15 existente.
- Fase 10D cerrada tras las 21 comprobaciones físicas del propietario registradas en QA.

- Capas independientes de ciclovías y cicloparqueaderos en tres zonas, con leyenda y preferencias locales. Los archivos ODbL del piloto se empaquetan con iOS y se cargan bajo demanda.
- Ficha de cicloparqueaderos con atributos de OpenStreetMap, planificación, Favoritos y colecciones.
- Categoría Ciclismo en Explorar con tiendas de Geoapify. Búsquedas compartidas entre solicitudes equivalentes, con cancelación y caché.

## 0.7.0 (build 15) — Fase 10C

- Exportación e importación con colecciones, destinos frecuentes y búsquedas recientes. Selección por grupo y advertencias sobre direcciones y trazas.
- Restauración por combinación, compatible con copias anteriores.
- Panel meteorológico compartido entre Mapa y Explorar, zonas públicas manuales, caché condicional y enlaces oficiales de aire. Servicio ambiental preparado para validación local.
- Protección de tráfico agregado y validación del contacto de MET Norway antes de consultar al proveedor.
- Worker ambiental en Cloudflare Free con consultas reales para las tres zonas de Lima.
- Fase 10C cerrada tras las 13 comprobaciones físicas del propietario registradas en QA. Lanzamiento por Wi-Fi confirmado. La primera instalación inalámbrica se probará con la futura build 16.

## 0.7.0 (build 14) — Fase 10B

- Fichas de lugares, comparación bajo demanda, mapa con marcadores agrupados, búsqueda explícita por zona, radio y búsquedas recientes.
- Colecciones locales que referencian los favoritos existentes y destinos frecuentes privados desde el buscador de Mapa.
- Compartir destinos públicos y borradores revisables en Eco IA desde Explorar.

## 0.7.0 (build 13) — Fase 10A

- Explorar rediseñado con siete categorías validadas en Lima, búsqueda con debounce, skeletons, estados vacíos y carga progresiva local.
- Ubicación puntual bajo demanda, consulta aproximada y acciones existentes hacia favoritos y el planificador.

## 0.7.0 (build 12) — Fase 9D

- Resumen con trazado GPS segmentado, mediciones, nombre, notas, descarte confirmado y tarjeta PNG opcional.
- Guardado explícito con identificador estable, recuperación del resumen y reintento sin duplicados.
- Historial distingue las mediciones GPS de los registros anteriores estimados. El CO₂ usa únicamente distancia GPS fiable y sustitución de automóvil confirmada.

## 0.7.0 (build 11) — Fase 9C

- Recalcula desde una posición fiable tras confirmar el desvío y conserva la sesión y sus mediciones.
- Voz local en español, preferencias de navegación, pantalla activa opcional y respuesta háptica en iOS.
- Aviso de proximidad con confirmación explícita de finalización.

## 0.7.0 (build 10) — Fase 9B.1

- Créditos compactos con enlaces visibles, brújula temática y zoom por gestos en navegación.
- Flecha solo con rumbo GPS fiable, contraste de calles y trazado mejorados, y «Ahora» para maniobras inmediatas.

## 0.7.0 (build 9) — Fase 9B

- Vista previa con inicio de recorrido y recálculo manual desde la posición actual si el origen elegido queda lejos.
- Navegación de primer plano con maniobras de Geoapify, cámara de seguimiento, vista libre y ruta completa.
- Confirmación de finalización y recuperación de la sesión local. El recorrido finalizado permanece como punto de control hasta iniciar el siguiente.

## En desarrollo — Fase 9A

- Motor independiente para sesiones en primer plano, avance sobre la ruta, estimaciones de llegada y distancia observada por GPS.
- Recuperación pausada desde un punto de control local y protección contra inicio y finalización repetidos en la misma instancia.
- El motor todavía no está conectado a la interfaz ni escribe en el historial.

## Fase 8C — Eco IA conectada y optimizada para iPhone

### Cambiado

- Eco IA utiliza el Worker real de Cloudflare Workers AI con autenticación Firebase y errores diferenciados de autenticación, cuota, validación, servidor y conectividad.
- El flujo confirmado de destino abre el mapa y delega búsqueda, rutas, tiempos y distancias exclusivamente a Geoapify.
- La interfaz móvil del chat reduce encabezados, amplía la conversación y adapta el contenido al teclado y las safe areas de iOS.
- La compilación iOS avanza a 0.7.0 (build 8), manteniendo `com.ecoruta.app`.

### Seguridad y preservación

- CORS permite únicamente los orígenes web y Capacitor aprobados; no utiliza comodines.
- La URL pública del Worker se configura localmente y `.env.local` permanece fuera de Git.
- La instalación física se realiza como actualización, sin desinstalar ni ejecutar operaciones de limpieza sobre SQLite, favoritos, historial o preferencias.

## Fase 8C — Workers AI preparado, no desplegado

### Añadido

- Binding nativo de Cloudflare Workers AI con Llama 3.3 70B, JSON Mode y validación local del esquema.
- Verificación criptográfica de tokens ID de Firebase sin cuenta de servicio.
- Límites conservadores por usuario, UID anonimizado, CORS estricto, timeout y errores comprensibles.
- Contrato de mensaje único y respuesta estructurada para proponer destinos con confirmación posterior en el mapa.
- Cliente React para mensajes reales, estados de carga, límites, historial local opcional y confirmación antes de consultar Geoapify.
- Pruebas de validación, autenticación, límites, respuestas en español y navegación confirmada al mapa.

### Seguridad y privacidad

- Workers AI utiliza un binding administrado por Cloudflare; no existe API key del modelo en el cliente ni en el repositorio.
- No se aceptan coordenadas, historial, correo ni campos adicionales y no existe almacenamiento remoto de conversaciones.
- El modelo no puede aportar rutas, tiempos, distancias o CO₂ como datos reales; esas operaciones permanecen en Geoapify y en el cálculo transparente de EcoRuta.
- El chat permanece desactivado hasta configurar una URL HTTPS desplegada. No se creó ningún recurso externo ni se activó facturación.

## 0.7.0 — Fase 7 (navegación y perfil)

### Cambiado

- El mapa pasa a ser la pantalla principal de EcoRuta.
- La navegación principal se reduce a Mapa y Actividad; Ajustes deja de ser una pestaña.
- Perfil se abre desde un control circular en el encabezado y concentra apariencia, privacidad, soporte y cuenta.
- Favoritos, historial y estadísticas permanecen organizados dentro de Actividad.

### Añadido

- Pantalla Perfil sin identidades inventadas: muestra nombre y correo únicamente cuando Firebase entrega un usuario real.
- Cinco colores de énfasis accesibles: Verde Eco, Azul Océano, Turquesa, Morado y Naranja.
- Migración transparente de preferencias v1/v2 a v3, conservando tema, alias, modalidad, unidades y privacidad.
- Accesos internos desde Perfil a apariencia, preferencias de ruta, privacidad, datos y ayuda.

### Preservado

- Logo maestro, AppIcon, splash nativo, Bundle ID, mapas, GPS y colores del trazado MapLibre.
- SQLite, IndexedDB, favoritos, historial, estadísticas y archivos de usuario; no se ejecuta ninguna limpieza.
- Firebase permanece inactivo hasta configurar y probar un proyecto real.

## 0.6.0 — Fase 6

### Añadido

- Splash web profesional de duración breve con el logo original, halo separado y recorrido animado.
- Pantallas opcionales de bienvenida, inicio, registro y recuperación sin autenticación simulada.
- Estado de cuenta honesto en Ajustes y continuidad explícita sin iniciar sesión.
- Transiciones accesibles para navegación, controles, panel de rutas, colecciones y estadísticas.
- Evaluación documentada de Firebase Authentication y Supabase Auth.

### Preservado

- AppIcon, splash nativo, logo maestro y recursos aprobados sin cambios.
- MapLibre, Geoapify, GPS, SQLite, IndexedDB, favoritos, historial, estadísticas e importación/exportación.
- Datos existentes: no se añadió migración ni operación de limpieza.

### Pendiente de decisión

- Proveedor real de autenticación, configuración de correo/deep links y flujo de cierre de sesión.
- Validación de rendimiento, teclado y recuperación en iPhone físico.

## 0.5.0 — Fase 5

### Añadido

- Proyecto iOS generado con Capacitor 8.6.2, Swift Package Manager y destino mínimo iOS 15.
- Icono y pantallas de inicio derivados del logo original de EcoRuta.
- Permisos de ubicación con texto de uso visible para iOS.
- Manifiesto de privacidad para Preferences y Filesystem.
- Apertura nativa de enlaces HTTPS mediante Capacitor Browser.
- Exportación JSON mediante Filesystem y la hoja nativa de compartir.
- Pruebas de plataforma para enlaces seguros y limpieza del archivo de exportación.
- Build separado para GitHub Pages bajo `/EcoRuta/`, sin interferir con `dist/` de Capacitor.
- Workflow manual de Pages con clave Geoapify web suministrada mediante un secreto de Actions.

### Verificado en simulador

- Compilación Xcode, apertura, navegación, MapLibre/Geoapify en WKWebView y atribuciones.
- Búsqueda real, rutas a pie y bicicleta, trazado, permiso GPS y ubicación simulada.
- Creación SQLite, favoritos, recorrido confirmado y persistencia después de terminar y reabrir.
- Exportación mediante hoja nativa y persistencia del tema oscuro.

### Pendiente de hardware

- Firma e instalación en iPhone físico.
- Importación JSON seleccionando manualmente un archivo en iOS.
- GPS, safe areas, teclado, orientación y persistencia bajo condiciones reales.
- Proyecto y pruebas Android; el entorno actual no tiene el toolchain requerido.

## 0.4.0 — Fase 4

### Añadido

- IndexedDB web y SQLite nativo detrás de repositorios tipados y seleccionados por plataforma.
- Esquema v2 con migraciones, deduplicación, errores comprensibles y borrado granular.
- Favoritos de lugares y rutas frecuentes con búsqueda, orden, edición y reapertura en mapa.
- Historial exclusivo de recorridos confirmados, con filtros, detalle, eliminación y recálculo.
- Estadísticas semanales, mensuales y anuales con comparación, modalidad y gráfico interactivo.
- Estimación de CO₂ potencialmente evitado con factor oficial MTC y declaración previa de sustitución de automóvil.
- Alias, modalidad preferida, unidades, privacidad de historial y gestión completa de datos.
- Exportación e importación JSON con versión, tamaño máximo, validación y estrategias combinar/reemplazar.

### Preservado

- Mapa, GPS, temas, redes sociales, MapLibre y Geoapify de Fases 2 y 3.
- `main` y GitHub Pages sin cambios.

### Corregido

- Inicialización de marcadores MapLibre con coordenadas antes de añadirlos al mapa.
- Recuperación localizada ante errores de renderizado del mapa, sin dejar la aplicación completa en blanco.
- Pruebas de regresión para el orden del marcador y el reintento del mapa.

### Pendiente de dispositivo

- Verificación de SQLite, selector/descarga de archivos y persistencia tras cierre en iPhone/Android físicos.
- Revisión de obligaciones de exportación criptográfica derivadas de SQLCipher antes de distribuir en tiendas.

## 0.3.0 — Fase 3

### Añadido

- Mapa interactivo MapLibre centrado y limitado al área metropolitana de Lima.
- Búsqueda Geoapify con autocomplete y resultados en español.
- Selección de origen/destino desde búsqueda o mapa.
- Seguimiento GPS mediante el plugin oficial de Capacitor y permiso explícito.
- Rutas reales para caminar y bicicleta con distancia, duración y trazado GeoJSON.
- Comparación de modalidades y selección visual del trazado.
- Estados de configuración, carga, red, timeout, cuota, clave rechazada y ruta no disponible.
- Límites de solicitudes, debounce, abortado y caché temporal en memoria.
- Configuración por `.env.local` y guía de protección de API keys.
- Carga diferida de la página Mapa y del motor MapLibre.

### Pendiente de credencial/dispositivo

- Validación end-to-end con una API key restringida del propietario.
- GPS y permisos en iPhone/Android físicos.

## 0.2.0 — Fase 2

### Añadido

- Arquitectura React + TypeScript + Vite con CLI y configuración base de Capacitor.
- Shell mobile-first con sidebar en escritorio y navegación inferior en móvil/tableta.
- Inicio, Acerca de y Ajustes con rutas funcionales.
- Temas automático, claro y oscuro.
- Preferencia de movimiento reducido.
- Persistencia local mediante Capacitor Preferences.
- Enlaces oficiales de Facebook, TikTok y YouTube.
- Pruebas automatizadas, documentación de producto y evaluación de Geoapify.

### Retirado

- Cuenta y contraseña simuladas.
- Datos fijos de impacto.
- Comparador geométrico, mapa SVG y estimaciones presentadas como rutas.
- Mensajes de acceso anticipado y funciones no disponibles.

### Preservado

- Identidad EcoRuta, logo, dirección cromática y enfoque de sostenibilidad.
- Versión publicada en `main`, sin cambios.

### 0.7.0 (21) · Fase 12A, preparación local

- Eco IA incorpora conversaciones independientes, búsqueda local, edición de títulos, borrado confirmado, contexto voluntario, reintentos y cancelación de la recepción.
- El Worker local conserva el contrato de la build 20 y añade una versión con contexto limitado.
- Se ajustan el área de conversación, el compositor, la jerarquía tipográfica, los controles y el contenido adaptable de varias pantallas.
- El propietario confirmó 51 comprobaciones físicas de la build 20 y se cerró la Fase 11.

- Cloudflare Workers Free recibió el Worker de Eco IA con `/v1/chat` compatible y `/v2/chat` para contexto opcional. La build 21 sigue sin instalación.

- Eco IA distingue la restauración de Firebase, el fallo de inicialización y la ausencia de sesión. Se añadieron pruebas para esos estados y para el compositor al restaurar una sesión verificada.

- Se confirmó Eco IA 12A con Firebase y el Worker público. Se retiró la página temporal de diagnóstico y se actualizó la prueba de envío al mapa con el nombre canónico de Geoapify.

- EcoRuta 0.7.0 (21) se instaló por Wi-Fi sobre la build 20 mediante CoreDevice. La revisión física continúa pendiente.

### 0.7.0 (22) · Eco IA por voz

- Dictado local en iOS, sujeto a idioma y soporte del dispositivo, con transcripción editable, medidor de audio, duración y cancelación.
- Lectura de respuestas con voz española disponible, pausa, reanudación y velocidad. Lectura automática voluntaria.
- Ajustes locales de voz, prioridad para indicaciones GPS y salida de audio al cambiar de conversación o pasar a segundo plano.
- Cerrada la Fase 12A con 56 comprobaciones físicas confirmadas por el propietario.

### 0.7.0 (23) · Acciones de Eco IA

- Catálogo validado y confirmaciones explícitas para lugares, rutas, itinerarios, clima, capas, favoritos, colecciones, metas e informes.
- Compatibilidad v1/v2 preservada. El Worker v3 y la build 23 se prepararon localmente.
- Fase 12B cerrada con 62 comprobaciones físicas confirmadas.

- Se publicó únicamente el Worker de Eco IA para habilitar `/v3/chat`. Las comprobaciones públicas sin inferencia aprobaron. La build 23 sigue sin instalación.

El diagnóstico autenticado de 12C aprobó 9/10. Estadística local devolvió `screen` en lugar de `impact/week`. La corrección local distingue ambas intenciones y procesa consultas explícitas de actividad sin enviar el mensaje ni los resultados al Worker. Se mantienen v1/v2 y la build 23 sin instalar. El despliegue correctivo y la comprobación puntual siguen pendientes. Detalles y procedimiento en ECO_AI_ACTIONS.md.

- El propietario aprobó el diagnóstico puntual de estadística local en Chrome. Se retiró el diagnóstico y se instaló la build 23 firmada directamente sobre la 22 mediante Wi-Fi.

### 0.7.0 (24) · Personalización de Eco IA

- Perfil de movilidad local por cuenta. Consentimientos por fuente, intereses, prioridades y control de descartes y recomendaciones.
- Entrenador Eco con metas, progreso, rachas, logros, categorías, lugares guardados y pronóstico ya consultado, según permisos.
- Migración aditiva de almacenamiento y conservación de datos anteriores.
- La Fase 12C cerró con 83/83 comprobaciones físicas confirmadas por el propietario.

### 0.7.0 (25) · Seguridad y rendimiento de Eco IA

- Verificación de sesión más estricta y operación transaccional de los límites por usuario en el Worker local.
- Metas, logros, rachas y accesos inequívocos se resuelven en el dispositivo. Corrección de carrera en la liberación del GPS del planificador.
- Carga diferida de Perfil, Ajustes y Acerca de. Menos cálculos repetidos en logros.
- Prototipo local del presupuesto global. Despliegue e instalación pendientes.

- EcoRuta 0.7.0 (25) se actualizó por Wi-Fi sobre la build 24. CoreDevice confirmó la apertura. El diagnóstico autenticado de Eco IA aprobó y sus archivos temporales se retiraron.

- La build 25 obtuvo 87/87 comprobaciones físicas confirmadas por el propietario. Acumulado de builds 21–25: 364/364.

### Evidencia de validación de la build 25

- Capturas físicas de arranque y Activity Monitor en iPhone 15 Pro Max, documentadas en PERFORMANCE.md. La build instalada se conserva.

- Fase 12E: calibración de ocho intentos completada. Se registraron latencias de Chrome, lecturas agregadas de Workers AI y una propuesta de piloto sin activar. La build 25 y el Worker público se conservan.

Cierre oficial de las fases 12E y 12 con evidencia y limitaciones registradas en QA.md. El perfilado pendiente pasa a la Fase 15.

## EcoRuta 0.7.0 build 26 · NAV-A

- Cámara de seguimiento en navegación con perspectiva 2D cenital o 3D inclinada. La vista inclinada orienta la cámara con rumbo GPS fiable. La vista libre y la ruta completa mantienen controles independientes para volver a centrar.
- Flecha GPS con interpolación breve y filtrado de oscilaciones. Indicador circular cuando el rumbo no es fiable. El zoom responde a velocidad y distancia de maniobra con umbrales de caminata y bicicleta e histéresis.
- Tarjeta de maniobra más legible, panel compacto y controles accesibles. Se respetan temas, acentos y movimiento reducido. Se conserva la guía por voz y el motor de navegación existente.

### Cierre funcional NAV-A

NAV-A queda cerrada funcionalmente. El propietario aprobó el checklist físico completo de EcoRuta 0.7.0 build 26 en iPhone 15 Pro Max: caminata y bicicleta, cámara dinámica, 2D/3D, zoom, flecha, vista libre, recentrado, ruta completa, voz, pausa, reanudación, llegada, modo oscuro, texto grande, VoiceOver y movimiento reducido. Confirmó conservación de la sesión y datos. La medición energética instrumentada sigue pendiente en Fase 15.

## EcoRuta 0.7.0 build 27 · NAV-B

- Consulta bajo demanda de otra ruta a pie o en bicicleta. Filtrado de trazados casi idénticos, selección desde el mapa y comparación de estimaciones de Geoapify.
- Continuidad en primer plano con ruta y maniobras cargadas. Fondo local con trazado cuando no se puede cargar el mapa base. Recálculo condicionado por señal fiable, conexión, revisión, espera y cuota.

### Cierre funcional NAV-B

El propietario confirmó **30/30 comprobaciones físicas**, 0 no aplicables, en EcoRuta 0.7.0 build 27 sobre iPhone 15 Pro Max: conservación de datos 4/4, rutas alternativas 7/7, navegación sin Internet en primer plano 11/11 y regresión NAV-A 8/8. Confirmó selección de trazados, comparación, recuperación de red y recálculo. La evidencia automatizada de esa build fue 223 pruebas de aplicación y 28 del Worker. La continuidad en segundo plano se evalúa en NAV-C.

## EcoRuta 0.7.0 build 28 · NAV-C

- Seguimiento de ubicación iOS y voz de maniobras disponibles durante un recorrido iniciado explícitamente, incluso con la interfaz oculta. Pausar y finalizar detienen el rastreo.
- Checkpoint nativo protegido y recuperación local mediante el motor existente, sin duplicar posiciones confirmadas.
- Menos actividad visual en segundo plano y ajuste de ubicación por modalidad y Modo de bajo consumo. El recálculo usa los controles de NAV-B cuando la interfaz vuelve a estar visible.

### Cierre funcional NAV-C · build 28

El propietario confirmó **40/40 comprobaciones físicas** en el iPhone 15 Pro Max, con cero fallidas y cero no aplicables: conservación 4/4, caminata 7/7, bicicleta 6/6, GPS y segundo plano 7/7, conectividad 5/5, audio/permisos/interrupciones 6/6 y regresión 5/5. Aprobó pantalla bloqueada 1, 5 y 15 min, voz, Bluetooth, llamadas, recuperación, Modo de bajo consumo y trazado sin Internet. El recálculo requiere que EcoRuta vuelva a estar visible y tenga red y posición fiable. Energía, rendimiento por escenario y liberación instrumentada quedan en Fase 15.

## EcoRuta 0.7.0 build 29 · NAV-D

- Live Activity de navegación para pantalla bloqueada y Dynamic Island en presentaciones compacta, expandida y mínima. El toque lleva al recorrido.
- Seguimiento local de estado, maniobra genérica y estimaciones. Caducidad visible sin reutilizar valores antiguos y retirada al finalizar.
- Sin cambio de seguimiento GPS, sin notificaciones remotas y sin nombres ni ubicaciones privadas en el widget.

### Cierre funcional NAV-D y navegación inteligente avanzada

El propietario confirmó **46/46 comprobaciones físicas** en iPhone 15 Pro Max con EcoRuta 0.7.0 build 29, sin fallidas ni no aplicables: conservación 4/4, Dynamic Island 8/8, Live Activities 7/7, caminata y bicicleta 6/6, estados y ciclo de vida 10/10, accesibilidad y compatibilidad 5/5, regresión 6/6. NAV-A, NAV-B, NAV-C y NAV-D quedan cerradas funcionalmente. Conservan sus límites de sistema, conectividad y actualización local. El recálculo requiere volver a EcoRuta con red y posición reciente. Energía, fluidez, memoria total y liberación de recursos instrumentadas siguen en Fase 15.

## EcoRuta 0.7.0 build 30 · Fase 13A

- Cuenta y seguridad para nombre, avatar local, verificación, reautenticación, contraseña y cambio de correo por enlace.
- Privacidad con inventario de datos, preferencias de Eco IA, exportación optativa y eliminación de Firebase con limpieza local circunscrita al UID.
- Propuesta de sincronización voluntaria documentada. La actividad sigue en el dispositivo.

### Cierre funcional 13A · build 30

El propietario confirmó **61/61 comprobaciones físicas** en iPhone 15 Pro Max: conservación 6/6, perfil 8/8, cuenta y seguridad 10/10, privacidad/exportación 8/8, eliminación de cuenta secundaria 10/10, diseño/accesibilidad 7/7 y regresión de navegación 12/12. Cero fallidas y cero no aplicables. Confirmó correo de verificación, contraseña y recuperación, cambio de correo, exportación JSON nativa, eliminación de cuenta secundaria, VoiceOver y navegación. La Fase 13A queda cerrada funcionalmente.

## EcoRuta 0.7.0 build 31 · Fase 13B

- Pantalla de sincronización y piloto voluntario en Firestore Emulator para alias de favoritos y metas seleccionadas.
- Cola durable por UID, detección de conflictos, retirada de categorías y limpieza remota verificable. La build distribuida conserva el modo local.

## Fase 13B · Aprobación física

El usuario confirmó 56/56 comprobaciones de EcoRuta 0.7.0 build 31 en su iPhone 15 Pro Max, con 0 fallidas y 0 no aplicables. Datos 7/7, estado de sincronización desactivada 7/7, favoritos locales 9/9, metas 8/8, cuenta y privacidad 6/6, diseño y accesibilidad 7/7 y navegación 12/12. Se cierra el piloto de emulador con regresión física aprobada. La sincronización real entre dispositivos queda pendiente.

## Fase 13C · Build 32

Piloto Firestore para dos instalaciones, con descarga incremental, revisión de conflictos y bloqueo de borrado por generación. Alcance limitado a alias de favoritos y metas. La sincronización de producción sigue desactivada. Véase [Fase 13C](SYNC_13C.md).

## Fase 13C · Aprobación física

El usuario confirmó 60/60 comprobaciones en EcoRuta 0.7.0 build 32 sobre iPhone 15 Pro Max, con 0 fallidas y 0 no aplicables. Conservación 7/7, centro de sincronización 8/8, favoritos y colecciones 9/9, metas y estadísticas 8/8, seguridad y privacidad 8/8, diseño y accesibilidad 7/7, navegación y Eco IA 13/13. Se cierra con validación técnica en el emulador y regresión física aprobada. La sincronización real entre dispositivos sigue pendiente.

## Fase 13D · Build 33

Borrado remoto con verificación de servidor y cierre por generación. Se verificó en Firebase Emulator Suite con cuentas sintéticas. Pasaron 273 pruebas automatizadas y cuatro grupos Swift. CoreDevice confirmó actualización inalámbrica 32 → 33 y lanzamiento. Firestore y sincronización permanecen desactivados en producción. Quedan pendientes la regresión física de build 33 y el piloto real de dos dispositivos. Véase [seguridad, costes y piloto](SYNC_13D.md).

## Fase 13D · Cierre para EcoRuta 1.0

El usuario confirmó 65/65 comprobaciones físicas de la build 33 en iPhone 15 Pro Max, con 0 fallidas y 0 no aplicables. Conservación 7/7, cuenta y seguridad 8/8, sincronización 8/8, funcionamiento local y sin Internet 12/12, privacidad y eliminación 10/10, diseño y accesibilidad 7/7 y navegación y Eco IA 13/13. Acumulado de la Fase 13: 242/242.

Decisión aprobada: Firebase Spark y sincronización de producción desactivada. La Fase 13 se cierra para el alcance de EcoRuta 1.0. El piloto, sus reglas, pruebas y documentación se conservan. La activación y validación real entre dispositivos quedan aplazadas. La baja de Firebase Auth mantiene el flujo de confirmación y reautenticación, limpia los datos locales asociados al UID en esta instalación y conserva los datos compartidos y las copias externas. No se habilitan Firestore, Blaze ni Cloud Functions.

## Fase 14A · Build 34

Catálogo local de transporte de Lima y Callao con mapa agrupado, filtros, fichas estáticas y acceso a pie usando Geoapify. Sin datos de llegadas ni itinerarios de transporte. 277 pruebas automatizadas y cuatro grupos Swift aprobados. El checklist físico sigue pendiente. Véase [fuentes, licencia y consumo](TRANSPORT_14A.md).

CoreDevice confirmó instalación por Wi-Fi (localNetwork) sobre build 33, versión 0.7.0 build 34 y lanzamiento con Bundle ID com.ecoruta.app. Firma de la app y extensión verificada. Pasaron TypeScript, build web, sincronización Capacitor y compilación iOS.

## EcoRuta 2.0 · Candidata 1.0.0

- Añadidos accesos a Explorar y Ayuda, cinco preguntas frecuentes y vista previa de incidencias.
- Calculadora ambiental local, foto de Parque Kennedy con atribución y retos semanales.
- Ampliado el piloto ciclista a cinco zonas e incorporados puntos de reparación señalados por OSM.
- Atrás en Android Capacitor utiliza el historial de la WebView. Firma de publicación en pausa.

## Candidata académica EcoRuta 2.0

- Accesos directos a Inicio, Explorar y Ayuda. Inicio enlaza con el recorrido académico, el quiz y la calculadora.
- Quiz local de cuatro preguntas con validación, puntuación, explicación y repetición.
- Comparación de duración, alcance de costos y CO₂ estimado, separada del historial de recorridos.
- Integración de las correcciones web de DOT para WebGL, limpieza de GPS y resumen de impacto local.
- iOS 0.7.0 build 37 y Android 1.0.0 código 3 para pruebas. Publicación web y actualización de AppCreator24 pendientes de autorización.


## Aprobación física de iOS · Build 37

El propietario confirmó **45/45 comprobaciones físicas aprobadas** en el iPhone 15 Pro Max con EcoRuta 2.0 (iOS 0.7.0, build 37): conservación de datos 5/5, arquitectura académica 10/10, búsqueda y filtros 5/5, quiz funcional 7/7, calculadora y movilidad 8/8, y funcionalidades anteriores 10/10. Cero fallidas y cero pendientes. Build 37 aprobada por el propietario para la entrega académica en iOS.
