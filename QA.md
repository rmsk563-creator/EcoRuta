# QA — EcoRuta

## Fase 11D — Verificación técnica de informes y tarjetas

- TypeScript, 135 pruebas de aplicación, 15 de Eco IA, build web, sincronización de Capacitor y compilación firmada iOS aprobados. Se añadieron casos de paridad con Impacto, fechas locales, privacidad, PDF A4, cancelación y limpieza de temporales con adaptador nativo simulado.
- Chrome aislado generó dos PDF de dos páginas y cinco PNG, con cinco tipos, cinco estilos y tres dimensiones exactas. Se inspeccionaron los archivos renderizados y se verificaron límites de texto y gráficos, texto seleccionable en español, numeración y ausencia de metadatos de ubicación en PNG. El informe mensual y una tarjeta adicional se generaron con la red desactivada tras cargar los módulos.
- Medianas en Chrome con 10.000 actividades aisladas y cinco ejecuciones: composición 23,1 ms, PDF 26,4 ms, PNG vertical 17,1 ms. El lienzo RGBA vertical requiere 8,29 MB teóricos, sin contar memoria del codificador o del dispositivo.
- Xcode 27 y CoreDevice confirmaron la actualización de EcoRuta 0.7.0 (build 19 → 20) por `localNetwork` y el Bundle ID `com.ecoruta.app`. El primer lanzamiento remoto se rechazó con estado `Locked` de iOS. La revisión física de la build 20 queda pendiente.

## Fase 11C — Cierre físico aportado por el propietario

El propietario confirmó estas 39 comprobaciones en EcoRuta 0.7.0 (build 19), iPhone 15 Pro Max:

1. Apertura correcta.
2. Sesión de Firebase conservada.
3. Favoritos, colecciones e historial conservados.
4. Preferencias conservadas.
5. Metas conservadas.
6. Cinco pestañas.
7. Acceso a Mis logros.
8. Nivel actual.
9. XP de actividades reales.
10. Progreso al siguiente nivel.
11. Doce insignias visibles.
12. Fichas de insignias.
13. Distinción de insignias bloqueadas y desbloqueadas.
14. Historial de logros.
15. Resumen en Perfil.
16. Logros conservados tras reabrir.
17. Racha actual.
18. Mejor racha histórica.
19. Calendario semanal.
20. Calendario mensual.
21. Días activos de recorridos reales.
22. Modo claro.
23. Modo oscuro.
24. Fluidez.
25. Logros sin Internet.
26. Exportación con logros.
27. Importación sin duplicar XP ni recompensas.
28. XP al guardar un recorrido válido.
29. Celebración de un logro real.
30. Respuesta háptica.
31. Celebración agrupada.
32. Prevención de repeticiones al reabrir.
33. Dashboard de Impacto.
34. Objetivos y anillos.
35. Mapa y navegación.
36. Capas ciclistas.
37. Panel meteorológico.
38. Explorar.
39. Eco IA.

Fase 11C completada. Se conservan las comprobaciones individuales pendientes de etapas anteriores.

## Fase 11C — Logros locales

- TypeScript, 129 pruebas de aplicación, 15 de Eco IA, build web y sincronización de Capacitor aprobados. Las pruebas nuevas cubren GPS fiable, deduplicación, redondeo acumulado, seis umbrales, las doce insignias, revalidación de bonos, límites de rachas, eliminación, persistencia e importaciones repetidas.
- Chrome aislado verificó tablero con y sin recorridos de prueba, fichas bloqueadas y desbloqueadas, calendario semanal y mensual, historial, Perfil, tema claro y oscuro, ancho de 320 px y movimiento reducido. El calendario siguió funcionando sin red con la pantalla abierta. Sin excepciones JavaScript. Mediana de cinco cálculos con 10.000 recorridos sintéticos: 7,1 ms, sin bonos en ese benchmark.
- Xcode 27 compiló y firmó la build 19. CoreDevice confirmó `localNetwork`, actualización sobre la build 18, versión instalada y lanzamiento de `com.ecoruta.app` por Wi-Fi el 25 de noviembre de 2026. La apertura visual y la regresión de datos y logros requieren validación en el iPhone.

## Fase 11B — Cierre en iPhone

El propietario confirmó 34 comprobaciones físicas de EcoRuta 0.7.0 (build 18) en iPhone 15 Pro Max:

1. Apertura de EcoRuta.
2. Sesión Firebase conservada.
3. Favoritos, colecciones e historial conservados.
4. Preferencias conservadas.
5. Cinco pestañas.
6. Acceso a Mis objetivos.
7. Meta de distancia.
8. Meta de tiempo activo.
9. Meta de días activos.
10. Configuración semanal.
11. Configuración mensual.
12. Configuración anual.
13. Caminata, bicicleta o ambas.
14. Edición y desactivación.
15. Restablecimiento.
16. Historial de objetivos.
17. Progreso basado en recorridos reales.
18. Persistencia al reabrir.
19. Anillos visibles.
20. Tema claro.
21. Tema oscuro.
22. Fluidez.
23. Mis objetivos sin Internet.
24. Exportación con metas.
25. Importación sin duplicados.
26. Celebración tras un recorrido real.
27. Respuesta háptica.
28. Celebración sin repetición tras reabrir.
29. Dashboard de Impacto.
30. Mapa y navegación.
31. Capas ciclistas.
32. Panel meteorológico.
33. Explorar.
34. Respuestas de Eco IA.

Fase 11B completada. Se conservan los pendientes individuales de fases anteriores.

## Fase 11B — Metas locales

- TypeScript, 124 pruebas de aplicación, 15 de Eco IA, build web, sincronización de Capacitor y compilación firmada 0.7.0 (18) aprobados. Pruebas de calendario bisiesto, cambio de año, GPS fiable, modalidad, tiempo activo, días únicos, objetivos superados, historial, celebración única, IndexedDB, respaldo optativo y combinación repetida.
- Chrome aislado a 390 px y revisión de ancho a 320 px. Interacciones con el editor, persistencia tras reabrir, claro, oscuro, movimiento reducido y sin Internet con la pantalla abierta. Las capturas con actividad usan recorridos de prueba. La mediana de cinco cálculos con 10.000 registros sintéticos fue 5,7 ms en Chrome.
- CoreDevice confirmó `localNetwork`, actualización 17 → 18 y lanzamiento por Wi-Fi de `com.ecoruta.app` el 25 de noviembre de 2026. La comprobación de datos y metas dentro de iOS queda pendiente.

## Fase 11A — Cierre en iPhone

El propietario confirmó en EcoRuta 0.7.0 (build 17), iPhone 15 Pro Max:

1. Apertura correcta.
2. Sesión Firebase conservada.
3. Favoritos, colecciones e historial conservados.
4. Preferencias conservadas.
5. Cinco pestañas funcionales.
6. Acceso a Impacto.
7. Estadísticas correspondientes a recorridos reales.
8. Filtro semanal.
9. Filtro mensual.
10. Filtro anual.
11. Histórico completo.
12. Consulta de periodos anteriores.
13. Filtro de caminata.
14. Filtro de bicicleta.
15. Gráficos visibles.
16. Metodología de CO₂ accesible.
17. Estadísticas conservadas tras reabrir.
18. Modo claro.
19. Modo oscuro.
20. Fluidez de Impacto.
21. Impacto sin Internet.
22. Barra oculta durante navegación activa.
23. Mapa y rutas.
24. Capas ciclistas.
25. Panel meteorológico.
26. Explorar.
27. Respuestas de Eco IA.

Fase 11A completada. Los pendientes individuales de fases anteriores permanecen registrados.

## Fase 11A — Impacto

- TypeScript, 120 pruebas de aplicación, 15 de Eco IA, build web, sincronización de Capacitor y compilación firmada de 0.7.0 (17) aprobados. La prueba con IndexedDB aislado guardó, eliminó e importó dos veces un mismo recorrido sin duplicarlo en Impacto.
- Chrome emulado a 320, 390 y 430 px. Se verificaron cinco pestañas, temas, gráficos con 11 registros de prueba aislados, estado vacío sin registros y cambios de filtros sin Internet con la pantalla abierta. No se alteraron datos del propietario. Sin excepciones JavaScript observadas.
- El 25 de noviembre de 2026, tras desconectar el cable, CoreDevice confirmó `localNetwork` y túnel conectado. Xcode reconoció el iPhone 15 Pro Max. Se actualizó EcoRuta de build 16 a 17 por Wi-Fi, se verificó `com.ecoruta.app` y se lanzó el proceso en el iPhone. Pendiente la inspección visual y funcional del dashboard, sesión y datos en el dispositivo.

## Fase 10D — Cierre en iPhone

El propietario confirmó en EcoRuta 0.7.0 (build 16), iPhone 15 Pro Max:

1. Apertura de EcoRuta y carga del mapa.
2. Conservación de la sesión Firebase.
3. Conservación de favoritos y colecciones.
4. Conservación de historial y preferencias.
5. Funcionamiento del selector de capas.
6. Ciclovías visibles en las tres zonas piloto.
7. Cicloparqueaderos visibles.
8. Apertura de fichas de cicloparqueaderos.
9. Acción Cómo llegar.
10. Guardado de cicloparqueaderos en Favoritos y colecciones.
11. Atribución y aviso de cobertura piloto visibles.
12. Tiendas reales en Explorar → Ciclismo.
13. Modo claro.
14. Modo oscuro.
15. Fluidez del mapa.
16. Preferencias de capas tras reabrir.
17. Ocultación durante navegación activa.
18. Restauración al volver al planificador.
19. Panel meteorológico.
20. Respuestas de Eco IA.
21. Capas locales disponibles sin Internet. El mapa base depende de las teselas disponibles.

Fase 10D completada. La primera instalación inalámbrica quedó verificada mediante Xcode 27 y CoreDevice. Permanecen pendientes las pruebas individuales de navegación de fases anteriores.

## Fase 10D — Piloto ciclista

- PBF Geofabrik verificado con MD5. Las tres zonas registran 346 segmentos, 66 cicloparqueaderos y 60,29 km de aristas, con 49 componentes por vértice y tres segmentos de tipo ambiguo. El piloto se presenta como referencia geográfica parcial.
- TypeScript, 116 pruebas de aplicación, 15 de Eco IA, build web, sincronización iOS y compilación firmada de la build 16 aprobados. Las regresiones nuevas cubren geometrías inválidas y duplicadas, persistencia, restauración tras navegación y deduplicación, caché y cancelación de Places.
- Chrome aislado a 390 × 844 confirmó capas y teselas HTTP 200, selector, tema claro/oscuro y tiendas reales de Geoapify. Sin excepciones JavaScript observadas. El heap principal pasó de 18,8 a 19,9 MB durante la prueba, incluyendo cambios de tema y carga del mapa. No es una medición de memoria nativa ni de GPU.
- Chrome también abrió la ficha de un cicloparqueadero real y confirmó el guardado en Favoritos del perfil aislado. Al bloquear los dos recursos geográficos en Chrome se comprobó el estado de capa no disponible. Esta prueba simula indisponibilidad de los archivos en web.
- El 25 de noviembre de 2026, Xcode 27.0 reconoció el iPhone 15 Pro Max como destino. CoreDevice confirmó `localNetwork` con túnel conectado antes y después de actualizar EcoRuta 0.7.0 de build 15 a 16. Verificó el Bundle ID `com.ecoruta.app` y lanzó la app por Wi-Fi. Primera actualización inalámbrica, sin desinstalación ni borrado.

## Fase 10C — Cierre físico de la build 15

El propietario confirmó en EcoRuta 0.7.0 (build 15) en su iPhone 15 Pro Max:

1. Conservación de la sesión Firebase.
2. Conservación de favoritos y colecciones.
3. Conservación del historial y las preferencias.
4. Carga correcta del mapa.
5. Temperatura visible en Mapa.
6. Panel meteorológico funcional en Explorar.
7. Cambio entre las tres zonas de Lima.
8. Pronóstico por horas y días.
9. Enlaces de SENAMHI.
10. Respuestas de Eco IA.
11. Modos claro y oscuro.
12. Exportación e importación.
13. Indicador meteorológico oculto durante la navegación.

Fase 10C completada. La apertura por Wi-Fi se comprobó aparte mediante Xcode 27 y CoreDevice. La instalación inalámbrica se verificó posteriormente con la build 16. Las pruebas individuales de navegación previamente registradas siguen pendientes.

## Build 15 — Apertura y conexión al iPhone

- El propietario resolvió la autorización de seguridad de iOS y confirmó que EcoRuta 0.7.0 (build 15) abre correctamente en su iPhone 15 Pro Max.
- Con el cable desconectado, Xcode 27.0 ofreció el iPhone como destino y CoreDevice confirmó emparejamiento, transporte `localNetwork` y túnel conectado. CoreDevice verificó la build 15 instalada y lanzó `com.ecoruta.app` por Wi-Fi. La instalación inalámbrica se reserva para la próxima actualización.

## Fase 10C — Validación del Worker publicado

- MET Norway respondió vía Wrangler local y vía el Worker publicado para Lima Centro, Miraflores y Barranco. Se verificaron 89 intervalos por zona, vigencia y reutilización de la caché con una segunda consulta por zona. El Worker público devolvió HTTP 400 a coordenadas arbitrarias y 403 a un origen ajeno. El caso 304 permanece verificado con respuesta controlada en las pruebas.
- Chrome emulado en 390 × 844 mostró clima real en Explorar y Mapa, créditos cartográficos y enlaces SENAMHI. La traza observó dos teselas vectoriales Geoapify con HTTP 200. La causa exacta del lienzo vacío en la revisión anterior queda sin confirmar.
- TypeScript, 113 pruebas de aplicación, 15 de Eco IA, build web y sincronización de Capacitor aprobados.
- Xcode 27.0 reconstruyó y firmó `com.ecoruta.app` 0.7.0 (build 15) con los recursos web ya sincronizados. La firma pasó `codesign --verify --deep --strict` y el perfil incluye el iPhone autorizado. CoreDevice confirmó emparejamiento por USB y actualización de la build 14 a la 15, sin desinstalar. El propietario resolvió el bloqueo inicial de seguridad y confirmó la apertura. La regresión física de la app sigue pendiente.

## Fase 10C — Preparación del despliegue ambiental

- Aceptación humana de términos de MET registrada. El campo de contacto proporcionado sigue siendo un marcador de texto y bloquea las solicitudes reales previas al despliegue.
- Regresión aprobada: TypeScript, 113 pruebas de aplicación, 15 de Eco IA, build web, sincronización iOS y empaquetado local de Wrangler. Las dos pruebas adicionales verifican el límite agregado y el rechazo de un contacto sin completar.
- Auditoría de Mapa en Chrome aislado: seis respuestas HTTP 200 de recursos en la ruta de estilos de Geoapify, lienzo MapLibre y créditos presentes, sin aviso de mapa. La traza no confirmó la carga de teselas ni la causa de su ausencia en las capturas anteriores.

## Fase 10C — Integración meteorológica local

- TypeScript, 111 pruebas de aplicación (incluidas cinco ambientales), 15 pruebas de Eco IA, build web y sincronización de Capacitor completados. Wrangler empaquetó el Worker ambiental con la migración SQLite en modo de prueba, sin publicar.
- Wrangler local devolvió HTTP 503 deliberadamente con CORS del origen local y `Retry-After` al faltar el contacto MET. Las pruebas automatizadas inyectaron respuestas para comprobar 304, expiración, deduplicación, 429, protección de parámetros, reglas y enlaces.
- Chrome emulado a 390 × 844: acceso ambiental visible en Mapa y panel de Explorar en ambos temas, sin desbordamiento horizontal. Las capturas muestran el estado sin pronóstico. La captura de Mapa muestra el control sobre el lienzo sin teselas visibles.
- Pendientes: contacto válido y aceptación humana de los términos de MET, consultas reales a través del Worker, publicación autorizada y validación física antes de declarar aprobada la build 15.

## Fase 10C — Validación física aportada por el propietario

En EcoRuta 0.7.0 (build 14), iPhone 15 Pro Max, el propietario verificó:

1. La sesión Firebase sigue iniciada.
2. Los favoritos anteriores siguen disponibles.
3. Se puede abrir la ficha de un lugar.
4. Se puede crear una colección y añadir un lugar.
5. La colección persiste al cerrar y reabrir la app.
6. Se puede cambiar entre mapa y lista.
7. Se puede abrir el borrador de Eco IA desde un lugar.

La caminata real en iPhone y los pendientes físicos individuales se conservan en la sección 10B. La hoja nativa de compartir y la prueba física de clima siguen pendientes.

## Fase 10C — Preparación y copias

- 106 pruebas de aplicación y 15 del Worker, TypeScript y build web aprobados. Tres pruebas nuevas cubren compatibilidad, omisión de datos privados, validación de coordenadas y restauración repetida con reasignación de favoritos.
- La caminata real confirmada por el propietario sigue registrada en 10B. No se añade ninguna aprobación física individual ni se prepara una build de iOS en esta etapa.
- Investigación ambiental y propuesta en `ENVIRONMENT_10C.md`. Sin integración, cuentas nuevas ni despliegue.

## Fase 10B — Fichas, mapa y lugares personales

- El propietario confirmó una caminata real con navegación funcional en su iPhone 15 Pro Max. La confirmación cubre la navegación general durante esa caminata. Voz, recálculo, llegada, háptica, pantalla activa, flujo de guardado/hoja de compartir de 9D y permisos/interacción de Explorar 10A siguen pendientes de pruebas individuales donde no hay evidencia.
- TypeScript, 103 pruebas de aplicación, 15 del Worker, build web, sincronización de Capacitor y compilación iOS firmada aprobados.
- En Chrome aislado se verificaron resultados reales, ficha, borrador revisable en Eco IA sin enviar, mapa con los tres créditos y creación de una colección con un favorito. Capturas web en claro y oscuro.
- IndexedDB y SQLite conservan los favoritos existentes sin migración de tablas. Los metadatos nuevos se guardan en una clave versionada de Capacitor Preferences y quedan fuera de la exportación histórica de Favoritos/Actividad.
- Confirmados por CoreDevice: actualización de `com.ecoruta.app` a 0.7.0 (build 14) y lanzamiento en el iPhone físico. Las comprobaciones posteriores del propietario constan arriba. La hoja nativa de compartir sigue pendiente.

## Fase 10A — Explorar 2.0

- TypeScript, 100 pruebas de aplicación, 15 del Worker, build web, sincronización Capacitor y compilación firmada iOS aprobados.
- Geoapify Places en Lima, primer lote de 20 por categoría. Resultados con nombre y coordenadas: parques 7, cafés y comida 18, cultura 19, turismo 20, recreación 8, servicios 19, transporte 15. Ciclismo devolvió HTTP 400 para la combinación probada. Reciclaje devolvió 2 lugares con nombre, por lo que queda diferido.
- Build web con datos reales en 390 × 844 (parques, modo oscuro) y 1366 × 960 (gastronomía, modo claro), sin desbordamiento horizontal observado.
- Pendientes: permisos y comportamiento táctil en iPhone, además de todas las pruebas físicas de Fase 9 ya registradas.
- CoreDevice confirmó EcoRuta 0.7.0, build 13, instalada como actualización de `com.ecoruta.app` y lanzada en el iPhone 15 Pro Max.

## Fase 9D — Resumen e historial GPS

- TypeScript, 96 pruebas de aplicación, 15 del Worker, build web y sincronización Capacitor aprobados.
- Trazas controladas e IndexedDB de prueba cubren cortes de señal, duración activa y total, distancia, finalización, recuperación, reintento idempotente, edición, eliminación, filtros y datos de la tarjeta compartida.
- Los campos GPS son aditivos. No se modifican tablas, índices ni versiones físicas de IndexedDB o SQLite. Se conservan registros anteriores y exportaciones compatibles.
- Pendientes la prueba completa en la calle, el guardado y reapertura mediante SQLite nativo, y la hoja de compartir en iPhone. Se mantienen pendientes las pruebas físicas de 9B.1 y 9C.
- La build 12 está instalada en el iPhone 15 Pro Max como actualización de `com.ecoruta.app`. iOS denegó el arranque remoto porque el teléfono estaba bloqueado.
- Chrome aislado a 390 × 844: se recuperó un resumen con traza de prueba y se verificó una sola entrada visible en el historial después de guardarlo. Las capturas son de este escenario controlado.

## Fase 9C — Navegación inteligente

- TypeScript de app y Worker, 91 pruebas de aplicación, 15 del Worker, build web y sincronización Capacitor aprobados.
- Trazas y dobles de prueba cubren desvío, llegada, GPS y conectividad, avisos de voz, cuota, fallo y respuesta tardía, conservación de mediciones y preferencias.
- Recálculo: tres posiciones fiables durante al menos cuatro segundos, 45 segundos entre intentos y hasta cinco intentos por sesión. El trazado anterior queda disponible si falla la solicitud.
- Pendiente en calle: voz e interrupciones de audio, háptica, pantalla activa, desvío y llegada físicos. También queda pendiente la revisión en movimiento de 9B.1.

## Fase 9B.1 — Refinamiento visual

- TypeScript, 86 pruebas, build web y sincronización Capacitor aprobados.
- Pruebas para los tres enlaces de créditos, «Ahora» y la selección de rumbo con velocidad y precisión válidas.
- Los créditos permanecen visibles en navegación. Se verificaron las guías públicas de Geoapify, OpenMapTiles y OpenStreetMap.

## Fase 9B — Navegación en pantalla completa

- TypeScript, 85 pruebas en 23 archivos, build web y sincronización Capacitor aprobados.
- Geoapify devolvió HTTP 200 y siete pasos en español en una ruta real de Miraflores.
- La prueba de interfaz usa GPS controlado y cubre maniobras, precisión, permisos, almacenamiento, pausa, reanudación, recuperación y finalización.
- El adaptador real de Capacitor Preferences para web recuperó y actualizó el punto de control con almacenamiento local en el entorno de pruebas.
- La compilación firmada para iPhone de 0.7.0 (build 9) pasó. La prueba de calle y la validación visual de temas y áreas seguras se registrarán después de la interacción física.
- CoreDevice confirmó la instalación de la actualización con `com.ecoruta.app`. La apertura remota quedó bloqueada porque el dispositivo estaba bloqueado.

## Fase 9A — Motor de navegación

- TypeScript, 83 pruebas en 21 archivos y build web aprobados. Persiste el aviso de tamaño del módulo diferido de MapLibre.
- Cinco pruebas nuevas con reloj y trazas deterministas cubren avance y deriva, muestras repetidas, retrasadas o imprecisas, saltos, interrupción, desvío, restauración, pausa, duplicados y recuperación ante un fallo de escritura.
- La persistencia del motor se probó con un almacén de prueba. La recepción del GPS y la persistencia con Capacitor se validarán en iPhone al conectar la pantalla en 9B.
- La duración activa excluye pausas explícitas. En recuperación tras cierre se conserva el tiempo hasta el último punto de control. No se suma distancia a través de una interrupción.

## Fase 8C — Eco IA real y optimización móvil

**Ejecución:** 20 de noviembre de 2026.

**Entorno:** Worker `ecoruta-eco-ai` en Cloudflare Workers Free, navegador local autenticado con Firebase e iPhone 15 Pro Max físico. Aplicación 0.7.0 (build 8), Bundle ID `com.ecoruta.app`.

### Flujo real verificado

- ✅ El propietario confirmó respuestas reales en español para CO₂ evitado y «Quiero ir al Parque Kennedy caminando».
- ✅ La propuesta mostró «Parque Kennedy, Lima, Perú» y exigió confirmación antes de consultar Geoapify.
- ✅ «Ver en el mapa» consultó Geoapify, resolvió `Parque John F. Kennedy`, abrió el mapa, centró el destino y mostró su marcador.
- ✅ Con `Plaza Mayor de Lima` como origen real, Geoapify devolvió y trazó dos alternativas actuales: caminar 9,1 km / 2 h 15 min y bicicleta 10,1 km / 37 min.
- ✅ No se guardó ni contabilizó el recorrido durante la verificación.

### Automatización y compilación

- ✅ TypeScript de la aplicación y del Worker sin errores.
- ✅ Aplicación: 78 pruebas aprobadas en 20 archivos.
- ✅ Worker: 15 pruebas aprobadas en 5 archivos.
- ✅ Build Vite de producción y `npx cap sync ios` completados.
- ✅ Build física firmada con el equipo `C3AMZ7K6T2`; metadatos comprobados: `com.ecoruta.app`, 0.7.0, build 8.
- ✅ Actualización instalada sobre la aplicación existente sin ejecutar desinstalación ni limpieza; la aplicación abrió y el mapa real cargó en el dispositivo.

### Interfaz móvil

- Chat adaptado a `100dvh`, conversación con desplazamiento interno, encabezado compacto y compositor de 16 px.
- A 390 × 844 no existe desbordamiento horizontal y la conversación dispone de 511 px antes de abrir el teclado.
- Con el compositor enfocado se ocultan temporalmente encabezado secundario, tarjetas informativas y navegación inferior para reservar espacio al teclado, respetando las safe areas.

### Pendiente manual en el dispositivo

- Abrir Eco IA, enfocar el compositor y confirmar visualmente la distribución final con el teclado físico de iOS.
- Enviar una conversación autenticada desde la build 8 y repetir «Ver en el mapa»; el backend, el flujo web real y el mapa físico están verificados por separado, pero el gesto completo aún requiere interacción del propietario en el iPhone.

## Fase 8C — preparación local de Workers AI

**Estado:** backend y cliente preparados localmente; inferencia real, despliegue e iPhone no probados porque la cuenta Cloudflare Free aún requiere intervención del propietario.

- ✅ TypeScript del Worker sin errores.
- ✅ 13 pruebas del Worker en 4 archivos: mensaje único, rechazo de datos extra, claims Firebase, límites, JSON Mode y errores de capacidad.
- ✅ TypeScript, 70 pruebas en 19 archivos y build de producción de la aplicación.
- ✅ Flujo automatizado: respuesta en español, propuesta de Parque Kennedy, confirmación y búsqueda posterior mediante Geoapify.
- ✅ Historial remoto inexistente; persistencia local desactivada por defecto y cuerpo limitado al mensaje actual.
- ✅ `wrangler deploy --dry-run`: paquete de 49,75 KiB / 13,91 KiB gzip, binding `env.AI` reconocido, sin despliegue.
- ✅ `npm audit --audit-level=high`: 0 vulnerabilidades conocidas en el Worker.
- ✅ `npx cap sync ios`: recursos web y seis plugins sincronizados sin instalar la aplicación.
- ✅ `xcodebuild` Debug para `iphonesimulator`: `BUILD SUCCEEDED`; solo se observaron advertencias de dependencias nativas.
- ✅ `.env.local`, `.wrangler` y archivos locales sensibles permanecen ignorados.
- 🟡 Firma Firebase real contra el Worker pendiente de una URL desplegada y una sesión de prueba.
- ⏸️ Inferencia real de Workers AI pendiente: incluso `wrangler dev` consume la asignación de la cuenta.
- ⏸️ Instalación iOS pendiente hasta aprobar la cuenta, el primer despliegue y las pruebas reales.

## Fase 7 — navegación, perfil y apariencia

**Ejecución:** 18 de noviembre de 2026.

**Entorno:** Chrome local, medición CDP a 390 px, Xcode 27.0, runtime iOS 27 y simulador iPhone 18 Pro. La versión 0.7.0 no fue instalada en el iPhone físico.

### Automatización y compilación

- ✅ `npm run typecheck`.
- ✅ `npm test -- --run`: 38 pruebas aprobadas en 11 archivos.
- ✅ Regresiones: mapa como ruta principal, Perfil sin identidad ficticia, cierre de sesión aislado y cinco colores persistentes.
- ✅ `npm run build`: build Vite de producción generado.
- ✅ `npx cap sync ios`: seis plugins sincronizados.
- ✅ `xcodebuild` Debug para `iphonesimulator`: `BUILD SUCCEEDED`.

### Revisión visual

- Mapa observado como primera pantalla después del splash en el simulador.
- Perfil circular visible en la esquina superior derecha y navegación inferior reducida a Mapa/Actividad.
- Perfil y Apariencia revisados en navegador; a 390 px `innerWidth` y `scrollWidth` fueron ambos 390, sin desbordamiento horizontal.
- Vista de escritorio revisada a 1440 px con sidebar simplificado y Perfil en el encabezado.
- MapLibre no se rediseñó: estilos, trazados y atribuciones mantienen sus colores independientes de la personalización.

### Datos, identidad y límites

- Preferencias v3 leen y migran v2/v1; no se ejecutó operación sobre SQLite, IndexedDB, favoritos, historial o estadísticas.
- `assets/logo-ecoruta.png`, AppIcon, splash nativo y Bundle ID no fueron modificados.
- `.env.local` sigue ignorado; no existen variables Firebase configuradas y no se realizó ninguna solicitud de autenticación real.
- Chrome headless no ofrece WebGL2 en este entorno; el mapa mostró su recuperación localizada. El mapa real ya había sido validado en WKWebView y su motor no cambió en esta fase.
- El log del runtime iOS 27 mostró avisos del simulador sobre teclado, preferencias administradas y resolución del usuario `mobile`; la app permaneció abierta y no se observó una excepción JavaScript ni cierre del proceso.
- Pendiente: configurar Firebase, probar todos los flujos reales en web/simulador y aprobar el acceso obligatorio antes de instalar 0.7.0 en el iPhone físico.

## Demo universitaria 0.6.0

**Ejecución:** 18 de noviembre de 2026.

**Hardware:** iPhone 15 Pro Max físico, emparejado y autorizado; Bundle ID `com.ecoruta.app`; build 2.

### Verificado en el dispositivo

- ✅ `npm run typecheck`, 36 pruebas en 11 archivos y build Vite de producción aprobados antes de sincronizar el paquete nativo.
- ✅ `npx cap sync ios` sincronizó los seis plugins y la compilación de simulador también terminó con `BUILD SUCCEEDED`.
- ✅ Compilación `Debug-iphoneos` firmada automáticamente: `BUILD SUCCEEDED`.
- ✅ Equipo de firma `C3AMZ7K6T2`; perfil con el UDID del iPhone y vigencia hasta el 25 de noviembre de 2026.
- ✅ Actualización in-place desde 1.0 (build 1) a 0.6.0 (build 2); no se ejecutó desinstalación ni limpieza de datos.
- ✅ Inicio del proceso y de WKWebView sin cierre durante la observación.
- ✅ Splash nativo original y splash animado observados mediante capturas físicas temporizadas.
- ✅ Bienvenida, acceso sin cuenta, navegación inferior, mapa/panel de planificación y tema oscuro observados en el iPhone.
- ✅ Firebase permanece sin variables de configuración y las pantallas de acceso indican que la autenticación estará disponible próximamente.

### Pendiente de interacción manual en el iPhone

- 🟡 Conceder permiso y validar coordenadas/precisión del GPS real.
- 🟡 Escribir una búsqueda y recibir rutas Geoapify a pie y en bicicleta durante esta instalación.
- 🟡 Crear un favorito y un recorrido, terminar la app y confirmar la persistencia SQLite de esos cambios.
- 🟡 Importar/exportar JSON mediante los selectores físicos y abrir los enlaces externos.
- 🟡 Revisar teclado y gestos durante una interacción completa.

Las funciones anteriores tienen cobertura previa en navegador o simulador, pero no se declaran aprobadas en hardware hasta completar estos gestos en el dispositivo.

## Fase 6

**Ejecución:** 18 de noviembre de 2026.

**Entorno:** Chrome local a 390, 768 y 1440 px; Xcode 27.0, runtime iOS 27 y simulador iPhone 18 Pro. La prueba no equivale a hardware físico.

### Automatización

- ✅ `npm run typecheck`.
- ✅ `npm test`: 30 pruebas aprobadas en 8 archivos.
- ✅ Regresión: el splash importa la fuente maestra mediante `Brand.tsx`.
- ✅ Regresión: inicio de sesión permanece deshabilitado y marcado como conexión pendiente.
- ✅ `npm run build`: build Vite de producción generado.
- ✅ `npx cap sync ios`: seis plugins sincronizados sin cambios versionados inesperados.
- ✅ `xcodebuild`: build Debug para `iphonesimulator` finalizado con `BUILD SUCCEEDED`.
- ✅ `git diff --check`: sin errores de espacios.

### Revisión visual y movimiento

- Splash React observado en simulador: fondo ecológico, logo original, halo separado y recorrido progresivo.
- Pantalla inicial observada después de la transición; safe area y navegación inferior se conservaron.
- Pantallas de bienvenida, inicio y registro revisadas en tamaños móvil, tableta y escritorio.
- No hay animaciones aplicadas a `.map-canvas` ni a la página de mapa; el panel y los resultados se animan por separado.
- Movimiento reducido elimina prácticamente todas las duraciones y muestra el recorrido sin revelado animado.
- Chrome headless informó avisos gráficos `CVDisplayLink` propios del entorno sin GPU; no hubo excepción de la aplicación.

### Identidad y datos

- SHA-256 de `assets/logo-ecoruta.png`: `b98778630a9be90e11f5f3d96b429f4afdf05eccc7bb6e7b5ba6980fe32fdb06` antes de cerrar la fase.
- AppIcon, Splash nativo y `assets/logo.png` no fueron modificados.
- No se ejecutó borrado, migración ni reinicialización de IndexedDB o SQLite.
- No se instaló SDK de autenticación, no se transmitieron credenciales y no se creó sesión ficticia.

### Limitaciones

- El primer fotograma capturado en el simulador corresponde al launch screen nativo existente; el splash React aparece cuando WKWebView termina de cargar. No se modificó el recurso nativo por la protección de marca.
- Xcode mantiene el aviso preexistente de tres hijos no asignados en `Splash.imageset`; `BUILD SUCCEEDED` y el recurso se conserva intacto.
- No se midieron FPS o energía en Instruments ni en iPhone físico. La revisión de rendimiento de esta fase es estructural y visual.
- La clave Geoapify local permitió empaquetar el mapa, pero no se repitieron solicitudes reales de rutas en esta fase porque no se modificó el motor y las pruebas reales anteriores continúan separadas.
- Teclado, gestos, recuperación, deep links y cierre de sesión requieren proveedor real y prueba física posterior.

## Fase 5

**Ejecución:** 17 de noviembre de 2026.

**Entorno:** Xcode 27.0, runtime iOS 27, simulador iPhone 18 Pro, Capacitor 8.6.2 y WKWebView. Las pruebas no equivalen a hardware físico.

### Compilación y automatización

- ✅ `npm run typecheck`.
- ✅ `npm test`: 28 pruebas aprobadas en 8 archivos, incluidas exportación nativa, limpieza temporal y enlaces HTTPS.
- ✅ `npm run build`: build Vite de producción generado.
- ✅ `npx cap sync ios`: seis plugins sincronizados mediante Swift Package Manager.
- ✅ `xcodebuild`: build Debug para `iphonesimulator` finalizado con `BUILD SUCCEEDED`.
- ✅ `npm audit --omit=dev`: 0 vulnerabilidades en dependencias de producción.
- ⚠️ La auditoría completa informa 6 avisos altos en la cadena de herramientas Vite/Vitest por `picomatch`; no hay avisos críticos. La corrección automática propuesta fuerza un cambio incompatible y no se aplicó sin una actualización controlada.

### Funciones observadas en simulador

- App abierta y navegable con nombre EcoRuta e icono generado desde el logo original.
- Mapa real de Lima en WKWebView con controles y atribuciones Geoapify, OpenMapTiles y OpenStreetMap visibles.
- Autocomplete real para Parque Kennedy y Campo de Marte.
- Rutas reales a pie y bicicleta recibidas de Geoapify, con trazado, distancia y duración. La ejecución observó bicicleta 4,6 km / 17 min y caminata 4.713 m / 4.182 s.
- Prompt nativo de ubicación con la descripción configurada; permiso concedido y posición Lima simulada recibida con precisión de 5 m.
- SQLite creó `ecoruta_local_dataSQLite.db`, tablas `favorites` y `trips`, y `user_version` 2.
- Dos favoritos y un recorrido confirmado persistieron después de terminar y volver a abrir la app.
- La ruta consultada no entró al historial hasta pulsar **Registrar como realizado**.
- Exportación JSON escribió un archivo temporal y abrió la hoja nativa con opciones de copiar y guardar en Archivos.
- Tema oscuro persistió después de terminar y volver a abrir.

### Seguridad y privacidad

- `.env.local` sigue ignorado por Git y la clave local no aparece en archivos versionados.
- `PrivacyInfo.xcprivacy` declara Preferences y Filesystem; no declara rastreo ni recolección por servidores propios.
- Ambos textos de permiso de ubicación están presentes; no se implementa ubicación en segundo plano.
- Las claves Vite compiladas no se consideran secretas. Se requiere una clave Geoapify dedicada para móvil, vigilancia de cuota y rotación.

### Limitaciones

- El selector de importación exige un gesto real de usuario en WKWebView; la automatización no completó una selección. Código y validación están preparados, pero la importación nativa no está aprobada.
- La hoja de compartir se abrió, pero no se confirmó manualmente el guardado final en iCloud Drive o En mi iPhone.
- Enlaces externos están cubiertos por pruebas automatizadas; falta observar SFSafariViewController en el iPhone físico.
- GPS utilizó una ubicación simulada; señal, precisión, consumo y permisos reales siguen pendientes.
- Firma, instalación, safe areas, teclado, rotación y ciclo de vida real deben validarse en el iPhone del propietario.
- Android no se generó ni probó porque faltan Android Studio, JDK, SDK y ADB.

### Instalación física y preparación web posterior

- ✅ Xcode firmó `com.ecoruta.app` mediante firma automática y el equipo personal autorizado.
- ✅ La compilación `Debug-iphoneos` finalizó con `BUILD SUCCEEDED`.
- ✅ EcoRuta fue instalada por CoreDevice en un iPhone 15 Pro Max físico.
- 🟡 El comando posterior de apertura automática fue bloqueado por la revisión de ejecución; no falló la instalación. El primer arranque se realizará de forma interactiva con **Run** en Xcode.
- ✅ `npm run build:pages` generó `dist-pages/` con base `/EcoRuta/`.
- ✅ `dist/index.html` conservó rutas `./assets/` para Capacitor; `dist-pages/index.html` usó exclusivamente `/EcoRuta/assets/`.
- ✅ El worker diferido de MapLibre quedó referenciado bajo `/EcoRuta/assets/`.
- ✅ Preview local: `/EcoRuta/`, `/EcoRuta/#/map` y el JavaScript principal respondieron HTTP 200.
- ✅ TypeScript y 28 pruebas automatizadas continuaron aprobando después de separar ambos builds.
- ⏸️ GitHub Pages no fue publicado; el workflow requiere ejecución manual y una clave web dedicada.

## Fase 4

**Ejecución:** 17 de noviembre de 2026.

**Resultado en navegador:** persistencia, pantallas, cálculos y estados vacíos aprobados. SQLite y archivos nativos quedan pendientes de hardware.

### Automatización

- ✅ `npm run typecheck`
- ✅ `npm test`: 25 pruebas aprobadas en 7 archivos, incluidas regresiones del marcador y recuperación del mapa.
- ✅ `npm run build`: build de producción generado.
- ✅ `npm audit --audit-level=high`: 0 vulnerabilidades conocidas.
- ✅ `git diff --check`: sin errores después de normalizar EOF.

### Persistencia y datos

- Guardar, recuperar, renombrar y eliminar favoritos.
- Cerrar y reabrir IndexedDB conservando favoritos y recorridos.
- Separación entre ruta consultada y recorrido realizado.
- Borrado conjunto de favoritos e historial.
- Importación sin duplicados y rechazo de JSON mal formado.
- Migración real de base IndexedDB v1 a v2.
- Errores de cuota y restricción única traducidos.

### Estadísticas e impacto

- Totales de distancia, duración, caminar y bicicleta.
- Filtros semanales y mensuales y comparación con periodo anterior.
- Estadísticas en cero cuando no existen recorridos.
- CO₂ calculado solo para recorridos declarados como sustitución de automóvil.

### Responsive y consola

- 390 × 844, Favoritos: 2 tarjetas, navegación inferior completa y sin overflow.
- 768 × 1024, Historial: 1 recorrido, navegación inferior completa y sin overflow.
- 1440 × 1000, Estadísticas: 4 indicadores, sidebar completo y sin overflow.
- Excepciones runtime: 0.
- Errores de consola: 0.

### Regresión MapLibre y flujo real

- Corregido el orden del marcador: `setLngLat(...)` se ejecuta antes de `addTo(map)`.
- Revisados todos los marcadores; origen, destino y GPS comparten la única función de inicialización.
- El mapa queda aislado por un límite de errores con estado comprensible y acción **Reintentar mapa**.
- Autocomplete Geoapify real aprobado para Plaza Mayor de Lima y Parque Kennedy.
- Ruta a pie aprobada: 9,1 km y 2 h 15 min, según la respuesta recibida en la ejecución.
- Ruta en bicicleta aprobada: 10 km y 37 min, según la respuesta recibida en la ejecución.
- Una consulta mantuvo 0 favoritos y 0 recorridos; el historial solo cambió después de la confirmación explícita.
- Guardado final: 2 favoritos y 1 recorrido; los mismos conteos persistieron tras recargar.
- Exportación, eliminación total e importación restauraron correctamente 2 favoritos y 1 recorrido.

### Pendiente de dispositivo real

- SQLite nativo y migraciones iOS/Android.
- Persistencia después de terminación forzada del proceso.
- Exportación/importación mediante UI de archivos del sistema.
- GPS, permisos, safe areas y teclado físico en hardware.

## Fase 3

**Ejecución:** 16 de noviembre de 2026.

**Resultado:** implementación, pruebas unitarias, estado sin clave, manejo de clave rechazada y responsive aprobados. La validación end-to-end real se completó durante el cierre de la Fase 4 con la API key local del propietario.

### Automatización

- ✅ `npm run typecheck`
- ✅ `npm test`: 9 pruebas aprobadas en 2 archivos.
- ✅ `npm run build`: build de producción generado.
- ✅ `npm audit --audit-level=high`: 0 vulnerabilidades conocidas.
- ✅ `git diff --check`: sin errores de whitespace.

### Cobertura funcional comprobada

- Navegación a Mapa y estado seguro cuando falta `VITE_GEOAPIFY_API_KEY`.
- Autocomplete restringido a Perú y al rectángulo operativo de Lima.
- Caché de búsquedas repetidas sin una segunda llamada.
- Construcción correcta de solicitudes de rutas para caminar/bicicleta.
- Uso exclusivo de distancia, tiempo y geometría recibidos en una respuesta válida.
- Respuestas HTTP 429 convertidas en un aviso de cuota comprensible.
- Respuestas de ruta mal formadas rechazadas sin inventar métricas.
- Clave inválida produce HTTP 401 y un estado visual de error; no bloquea la interfaz.

### Rendimiento

- Página Mapa separada del bundle inicial.
- MapLibre y su CSS se descargan solo cuando el planificador tiene una clave configurada.
- Bundle inicial: aproximadamente 296 kB minificado / 95 kB gzip.
- MapLibre queda en un chunk diferido de aproximadamente 1,08 MB minificado / 295 kB gzip.
- El worker de MapLibre se sirve como asset diferido separado de aproximadamente 519 kB y fue verificado en Vite.
- Vite advierte que el chunk diferido de MapLibre supera 500 kB; no afecta el bundle inicial, pero queda como oportunidad de optimización futura.
- Búsqueda con 420 ms de debounce, cancelación mediante `AbortController` y caché de memoria de 10 minutos.
- Adaptador limitado a intervalos de 260 ms y 240 solicitudes por sesión; los tiles no están incluidos en ese contador.

### Responsive visual

- 390 × 844: aprobado, sin overflow horizontal.
- 768 × 1024: aprobado, sin overflow horizontal.
- 1440 × 1000: aprobado, sin overflow horizontal.
- Estado sin clave: sin excepciones de consola.
- Estado con clave inválida: único error observado fue el HTTP 401 esperado de Geoapify.
- Worker de MapLibre conectado sin errores después de configurar `?worker&url`.
- Navegación inferior, sidebar, inputs de 16 px, áreas táctiles y safe areas preservados.

### Limitaciones verificables

- La validación real de Geoapify se realizó en navegador local; no sustituye la prueba de red y WebView en iPhone/Android físicos.
- GPS se implementó con `@capacitor/geolocation`, pero la señal, precisión y prompts requieren prueba en hardware.
- Las atribuciones proceden del `style.json` de Geoapify; se verificarán visualmente cuando el mapa cargue con una clave válida.
- Los proyectos nativos `ios/` y `android/` siguen diferidos al gate nativo.

## Fase 2

**Ejecución:** 16 de noviembre de 2026.

**Resultado en navegador:** aprobado. Queda pendiente la comprobación en hardware real.

### Automatización

- ✅ `npm run typecheck`
- ✅ `npm test`: 4 pruebas aprobadas.
- ✅ `npm run build`: build de producción generado.
- ✅ `npm audit --audit-level=high`: 0 vulnerabilidades conocidas.
- ✅ Configuración de Capacitor reconocida por su CLI.

### Funcional

- Inicio, Acerca y Ajustes navegan sin recarga.
- Tema automático, claro y oscuro cambia la interfaz y persiste.
- Movimiento reducido persiste y elimina animaciones no esenciales.
- Restablecimiento borra la configuración local.
- Facebook, TikTok y YouTube abren sus URLs oficiales.
- No aparecen mapa, rutas, favoritos, historial ni estadísticas.

### Responsive

- Móvil estrecho: 360 × 800.
- Móvil común: 390 × 844.
- Tableta: 768 × 1024.
- Escritorio: 1440 × 1000.
- Sin scroll horizontal del documento, medido con Chrome DevTools Protocol.
- Barra inferior respeta safe area; escritorio usa sidebar.
- Consola sin excepciones durante la revisión automatizada.

### Accesibilidad

- Enlace para saltar al contenido.
- Navegación con nombres accesibles y estado activo.
- Controles con 44 px o más, foco visible y feedback de presión.
- Tema no depende solo de color; selector usa `role=radio`.
- `prefers-reduced-motion` y preferencia local soportados.
- Zoom no está bloqueado; inputs mantienen 16 px.

### Pendiente de dispositivo real

- Safe areas/Dynamic Island.
- Sensación táctil y hover persistente.
- Barra del sistema y teclado móvil.
- Safari iOS y Chrome Android reales.

### Fase 11D · cierre físico de EcoRuta 0.7.0 (20)

El propietario confirmó personalmente estas 51 comprobaciones en su iPhone 15 Pro Max. Se cierra la Fase 11D y la Fase 11. Las comprobaciones individuales de fases anteriores conservan su estado.

1. Abre EcoRuta.
2. Se conserva la sesión de Firebase.
3. Se conservan favoritos, colecciones e historial.
4. Se conservan metas, logros y XP.
5. Se conservan preferencias.
6. Funcionan las cinco pestañas.
7. Abre Mis informes.
8. Funciona el informe semanal.
9. Funciona el informe mensual.
10. Funciona el informe anual.
11. Funciona el informe histórico.
12. Se pueden seleccionar fechas personalizadas.
13. Funcionan los filtros de caminata y bicicleta.
14. Las estadísticas corresponden a actividades reales.
15. Funcionan gráficos y comparaciones.
16. Aparecen metas e insignias.
17. Se genera el PDF.
18. Se visualiza un PDF multipágina.
19. Texto y gráficos legibles.
20. Se puede compartir el PDF.
21. Se puede guardar el PDF en Archivos.
22. Se genera el PDF sin Internet.
23. Abre el Estudio creativo.
24. Se generan tarjetas de impacto.
25. Se generan tarjetas de recorridos.
26. Se generan tarjetas de nivel.
27. Se generan tarjetas de insignias.
28. Se generan tarjetas de metas.
29. Funcionan los cinco estilos.
30. Funciona el formato cuadrado.
31. Funciona el formato retrato.
32. Funciona el formato vertical.
33. Vista previa y exportación coinciden.
34. Se comparten los PNG.
35. Se guardan los PNG.
36. Se generan tarjetas sin Internet.
37. Los datos personales están ocultos por defecto.
38. El trazado GPS está desactivado por defecto.
39. Se pueden personalizar los datos visibles.
40. Se puede cancelar el menú de compartir sin errores.
41. Funciona el tema claro.
42. Funciona el tema oscuro.
43. La interfaz funciona con fluidez.
44. Funciona el dashboard de Impacto.
45. Funcionan los objetivos y anillos.
46. Funcionan los logros, niveles y rachas.
47. Funcionan el mapa y la navegación.
48. Funcionan las capas ciclistas.
49. Funciona el panel meteorológico.
50. Funciona Explorar.
51. Responde Eco IA.

### Fase 12A · validación local

- TypeScript y 144 pruebas de aplicación aprobados. TypeScript y 22 pruebas del Worker aprobados.
- Builds web y GitHub Pages locales y sincronización de iOS aprobadas. Vite mantiene un aviso de tamaño en el paquete de MapLibre.
- Chrome local, 45 combinaciones de cinco pantallas y nueve viewports, incluidos 320, 375, 390, 430, 768, 1024, 1366 y 1920 px y orientación horizontal. Sin desbordamiento horizontal ni excepciones de JavaScript capturadas. Capturas de Eco IA en ambos temas y del panel Historial y privacidad.
- Pendiente la interacción física con teclado y VoiceOver, medir consumo del servicio remoto y probar registro de conversaciones de 12A con cuentas reales en iOS.
- Los cinco colores se verificaron a 390 px con tipografía de 20 px en Chrome. Con 270 px reservados por un teclado simulado y el campo en foco, el compositor terminó en 561 px de un área visible de 574 px.
- Xcode 27 compiló y firmó la build 21. Firma verificada con codesign. Identificador com.ecoruta.app y versión 0.7.0 (21) leídos del paquete firmado.

### Fase 12A · despliegue del Worker

El 25 de noviembre de 2026 se actualizó solamente Eco IA a `dc55c8da-1668-4c62-8275-f98b37f7616f`. TypeScript y 22 pruebas del Worker aprobaron antes de desplegar. El propietario confirmó Workers Free. El código, los bindings y las variables fueron revisados antes de publicar. Build 21 firmada, sin instalación.

En producción, 9 comprobaciones HTTP sin inferencia pasaron. Hubo 200 en salud, 401 sin token en ambos endpoints y con token inválido, 204 para los tres orígenes autorizados probados, 403 para origen no permitido y 413 para exceso de tamaño. Las inferencias controladas, la transferencia al mapa y la cancelación contra producción requieren sesión de correo verificado en el navegador de pruebas.

Cloudflare asignó el 100 % del tráfico a la nueva versión. Se verificaron seis combinaciones de pantalla y tema en Chrome después del despliegue, en modo invitado, sin desbordamientos ni excepciones.

La revisión de restauración de Firebase amplió la cobertura a 149 pruebas de aplicación aprobadas. Se verificaron sesión pendiente, sesión verificada, sesión ausente y error de inicialización. TypeScript y las builds web locales aprobaron. El diagnóstico temporal quedó fuera de los productos web y los recursos web de iOS.

Validación autenticada de Eco IA 12A confirmada por el usuario con el diagnóstico de Chrome. Diez de once comprobaciones aprobadas, incluida la compatibilidad v1/v2, contexto, aislamiento y cancelación. El diagnóstico no reconoció la transferencia al exigir «Parque Kennedy». Geoapify y el planificador verificados después con el nombre real «Parque John F. Kennedy». El primer clic no se pudo confirmar de extremo a extremo. Se actualizó la prueba de regresión y se retiró el diagnóstico temporal.

Después de retirar el diagnóstico se repitieron TypeScript, 149 pruebas de aplicación, 22 pruebas del Worker, builds web estándar y GitHub Pages, sincronización de Capacitor y compilación iOS. La firma del paquete `com.ecoruta.app` 0.7.0 (21) pasó codesign. Se verificó la ausencia del diagnóstico en Vite y en los productos web e iOS. La build no se instaló.

### Fase 12A · instalación física de build 21

CoreDevice confirmó actualización Wi-Fi por `localNetwork` de EcoRuta 0.7.0 (20) a 0.7.0 (21), con firma verificada y misma identidad `com.ecoruta.app`. El primer intento se interrumpió durante la transferencia y el reintento aprobó. Las comprobaciones físicas quedan pendientes del propietario y se detallan en NATIVE_TESTING.md.

La apertura remota fue rechazada por iOS con `Locked`. Instalación confirmada. Apertura y persistencia de sesión y datos pendientes de comprobación en el iPhone.

### Fase 12B · preparación de build 22

El propietario confirmó las 56 de 56 comprobaciones físicas de EcoRuta 0.7.0 (21). La Fase 12A queda cerrada funcionalmente, incluida la transferencia de Parque John F. Kennedy al mapa.

Pasaron TypeScript, 156 pruebas de aplicación, 22 del Worker, builds web y GitHub Pages locales, sincronización de Capacitor y compilación iOS. Las pruebas de voz usan eventos de plataforma controlados. Cubren el dictado al borrador, permisos denegados, cancelación, lectura, limpieza de la sesión, capacidades del navegador y persistencia. La disponibilidad y calidad de Speech en el iPhone, interrupciones reales, prioridad GPS física y uso sin Internet requieren revisión del propietario.

La revisión final de 0.7.0 (22) pasó codesign, se instaló por `localNetwork` y CoreDevice confirmó el lanzamiento. Se capturó la sección Voz de Eco IA en Chrome a 390 px en claro y oscuro, sin desbordamiento horizontal. Las capturas muestran la lectura disponible en web. No constituyen evidencia del micrófono del iPhone.

### Fase 12C · comprobaciones locales

- El propietario confirmó 62/62 comprobaciones físicas de la build 22. La Fase 12B queda cerrada.
- TypeScript, 185 pruebas de aplicación y 24 del Worker, builds web y Pages, Capacitor, firma iOS 0.7.0 (23) y empaquetado Wrangler en dry-run aprobados. Vite conserva el aviso por tamaño de MapLibre.
- Las pruebas del Worker cubren rechazo de campos desconocidos, una inferencia por propuesta y compatibilidad v1/v2. Las pruebas cliente cubren validación, confirmación/cancelación, seis peticiones máximas de rutas por itinerario, alternativas parciales, selección local de colecciones, metas y estadísticas sin red.
- Con propuestas de prueba inyectadas al componente en Chrome, Geoapify real devolvió Parque John F. Kennedy, Parque Raúl Porras Barrenechea y Parque 7 de Junio. Desde Parque John F. Kennedy hasta Parque Alberto Andrade Carmona devolvió 994 m / 15 min a pie y 1,1 km / 4 min en bicicleta. El Worker ambiental existente devolvió 25 °C y parcialmente nublado para Barranco en el momento de la revisión, desde localhost:4191.
- Tarjetas revisadas a 390 px en claro y oscuro y a 1.280 px en Chrome. La generación real de propuestas v3 y la validación física de build 23 requieren autorización y despliegue posterior.

### Fase 12C · despliegue controlado

TypeScript, 185 pruebas de aplicación, 24 del Worker y dry-run aprobados antes del despliegue. Cloudflare dirige el 100 % a `3a5794de-2fd0-43de-87b8-14dcd1c779a7`. Pasaron diez pruebas públicas sin inferencia de disponibilidad, CORS, autenticación inválida y tamaño. La comparación real de inferencias v3 y compatibilidad autenticada v2 requiere el informe del diagnóstico local.

El diagnóstico autenticado de 12C aprobó 9/10. Estadística local devolvió `screen` en lugar de `impact/week`. La corrección local distingue ambas intenciones y procesa consultas explícitas de actividad sin enviar el mensaje ni los resultados al Worker. Se mantienen v1/v2 y la build 23 sin instalar. El despliegue correctivo y la comprobación puntual siguen pendientes. Detalles y procedimiento en ECO_AI_ACTIONS.md.

Regresión de estadística local: TypeScript en app y Worker, 199 pruebas de aplicación, 25 del Worker, builds web y Pages, sincronización de Capacitor, Wrangler dry-run y compilación firmada de EcoRuta 0.7.0 (23) aprobados. La consulta exacta abre la tarjeta de actividad sin pedir un token ni hacer fetch en la prueba de cliente. El Worker v3 local devuelve la misma acción sin inferencia, mientras que la navegación explícita y v2 mantienen sus contratos. No se hicieron nuevas inferencias reales.

Corrección de estadística local publicada. Cloudflare confirmó tráfico completo a `b0b98dc1-f1d7-4696-a5a8-9069da4e7a82`. Pasaron las comprobaciones públicas de salud, autenticación sin token y CORS. La verificación autenticada de la consulta exacta requiere la sesión del titular en su Chrome habitual. No se repitieron las ocho inferencias anteriores.

El propietario confirmó que la comprobación puntual de Estadística local mostró APROBADO. No aportó el informe y no se registra latencia ni observación HTTP de esa prueba. Diagnóstico retirado, dos rutas de archivos verificadas con HTTP 404 y ausencia comprobada en producción. TypeScript, 199 pruebas de aplicación y 25 del Worker repetidas y aprobadas. Paquete iOS de build 23 verificado con la corrección incluida.

CoreDevice confirmó actualización 22 → 23 sobre el iPhone por `localNetwork`, comprobación de versión y lanzamiento. Firma del paquete verificada con codesign. Queda pendiente la validación física y de persistencia indicada en NATIVE_TESTING.md.

### Cierre de 12C y pruebas de 12D

El propietario confirmó las **83/83** comprobaciones físicas de EcoRuta 0.7.0 (23) en iPhone 15 Pro Max:

| Categoría | Resultado |
| --- | --- |
| Inicio y conservación de datos | 6/6 |
| Búsqueda inteligente | 6/6 |
| Comparación de rutas | 7/7 |
| Itinerarios | 8/8 |
| Clima e infraestructura ciclista | 6/6 |
| Favoritos y colecciones | 7/7 |
| Estadísticas, metas e informes | 9/9 |
| Seguridad y confirmaciones | 6/6 |
| Voz, diseño y accesibilidad | 16/16 |
| Conservación de funcionalidades anteriores | 12/12 |

Estadística local coincidió con Impacto sin Internet. Se cierra oficialmente la Fase 12C.

Para 12D se añadieron pruebas de motor local, fuentes optativas, migración, persistencia, aislamiento y descartes. Se verificó Entrenador Eco sin Internet en Chrome con almacenamiento aislado. Capturas con datos de prueba, no de una cuenta real.

Build 24: 207 pruebas de aplicación, 25 del Worker, TypeScript, builds web local y Pages, sincronización de Capacitor y firma iOS aprobadas. Entrenador Eco y descarte sin conexión verificados en Chrome con datos de prueba y sin solicitudes externas. Revisión responsive a 320, 390, 768 y 1366 px sin desbordamiento horizontal.

Build 24 instalada sobre la 23 por CoreDevice `localNetwork`. Firma, versión y apertura verificadas. SQL de migración aditiva probado en una base SQLite sintética con registros previos de favoritos, recorridos, metas, logros y conversaciones, todos conservados. La verificación física de esos datos del propietario está pendiente.

### Cierre oficial de 12D y validación local de 12E

El propietario confirmó EcoRuta 0.7.0 (24) en iPhone 15 Pro Max, 76 de 76 comprobaciones:

| Categoría | Resultado |
| --- | --- |
| Inicio y migración | 10/10 |
| Perfil de movilidad | 9/9 |
| Entrenador Eco | 11/11 |
| Control de recomendaciones | 6/6 |
| Privacidad y aislamiento | 6/6 |
| Sin Internet | 5/5 |
| Diseño y accesibilidad | 14/14 |
| Regresión anterior | 15/15 |

También confirmó conservación de datos, funcionamiento offline, aislamiento y control por fuente. Se cierra 12D.

Build 25 local: TypeScript en cliente y Worker, 214 pruebas de aplicación y 28 de Eco IA, build web y Pages, Capacitor sync, Wrangler dry-run y compilación firmada iOS aprobados. Se documentaron regresiones de GPS y concurrencia y una comparación reproducible del motor de logros. Sin inferencias reales ni pruebas de carga públicas. Instalación y validación física pendientes de autorización.

### Etapa pública 12E

Workers Free confirmado por el propietario. Worker actualizado a `68fd0b6a-c0c4-4ae7-ad9f-b5c29fb420dc` con 100 % del tráfico y presupuesto global desactivado. 214 pruebas de aplicación y 28 del Worker aprobadas antes del despliegue. Once comprobaciones públicas aprobaron. Pendiente el diagnóstico con la sesión verificada antes de instalar la build 25.

El diagnóstico autenticado 12E del propietario aprobó con HTTP 400 para esquema inválido y HTTP 200 con `impact/week`. No ejecutó inferencias. Diagnóstico retirado, 404 en Vite y ausencia confirmada en los artefactos de producción. Los registros previos del paquete verificado indican 214 pruebas de aplicación y 28 del Worker aprobadas.

CoreDevice confirmó instalación 24 → 25 por `localNetwork`, comprobación de versión y lanzamiento. Firma verificada con codesign. Validación física pendiente.

### Confirmación física de la build 25

El propietario confirmó 87/87 en el iPhone 15 Pro Max: inicio y datos 11/11, inteligencia local sin Internet 11/11, personalización 8/8, GPS y navegación 11/11, estabilidad 9/9, privacidad 7/7, diseño y accesibilidad 14/14 y regresión 16/16. Confirmó la conservación de sesión, conversaciones, preferencias, personalización, recorridos, favoritos, metas, logros y XP.

Total físico acumulado confirmado por el propietario: **364/364**. Build 21: 56, build 22: 62, build 23: 83, build 24: 76 y build 25: 87. Este registro funcional no sustituye mediciones instrumentadas.

Se intentó Activity Monitor por Wi-Fi. CoreDevice abrió EcoRuta, pero Instruments agotó el tiempo de espera del iPhone. Cero métricas nativas capturadas en ese intento. Calibración detenida antes de enviar solicitudes por falta de saldo confirmado.

Instruments confirmó capturas válidas de EcoRuta build 25 en el iPhone por USB-C. Tres arranques de proceso nuevo y una muestra de Activity Monitor están documentados en PERFORMANCE.md. Los totales de pruebas existentes y las verificaciones físicas del propietario se conservan como evidencia previa.

Calibración final 12E confirmada por el propietario desde Chrome: 8/8, siete HTTP 200, cero errores HTTP y una cancelación esperada, con media de 4.507,43 ms en las siete respuestas completas. Resultados y lecturas agregadas en ECO_AI_COSTS.md. Se conserva la validación física previa de 87/87 y 364/364 acumuladas.

Se retiraron `index.html` y `calibrate.js` del diagnóstico 12E después de conservar el informe en ECO_AI_COSTS.md. Se comprobó HTTP 404 para ambos con `Accept: text/plain`, que evita el fallback de navegación de Vite. Los recursos web e iOS existentes no contienen rutas ni firmas del diagnóstico.

### Navegación inteligente en iPhone · validación adicional de build 25

El usuario confirmó **11/11 comprobaciones físicas aprobadas** en EcoRuta 0.7.0 build 25, iPhone 15 Pro Max.

1. Selección de destino e inicio de navegación.
2. Seguimiento de ubicación mediante la flecha GPS.
3. Indicaciones por voz.
4. Desviación intencional en un lugar seguro.
5. Recálculo automático de ruta.
6. Pausa y reanudación.
7. Comportamiento al bloquear la pantalla durante 30 segundos.
8. Comportamiento al desactivar Internet temporalmente.
9. Recuperación al restablecer Internet.
10. Detección de llegada al destino.
11. Guardado del recorrido y revisión de estadísticas.

Esta pasada funcional se registra por separado del conjunto previo de 87/87 de la build 25 y del acumulado de 364/364 de las builds 21–25. No hay marcas de tiempo que la vinculen a las trazas de Instruments. El bloqueo de 30 segundos verifica el comportamiento observado durante esa prueba. La continuidad prolongada en segundo plano y la disponibilidad completa de mapas sin conexión siguen sin verificarse.

El propietario confirmó que completó la pasada guiada de tres minutos y la secuencia de GPS de Power Profiler sin interrupciones en el iPhone. PERFORMANCE.md separa las métricas válidas de Activity Monitor del fallo de Instruments en la Mac al finalizar la captura energética.

### Cierre oficial de 12E y de la Fase 12 · 29 de noviembre de 2026

El propietario aprobó el cierre de Eco IA 2.0 con las limitaciones técnicas documentadas. Evidencia acumulada: 214 pruebas de aplicación y 28 del Worker aprobadas, 364/364 comprobaciones físicas de las builds 21–25, 11/11 adicionales de navegación inteligente y 8/8 de calibración de Eco IA. Captura física de tres minutos, 111 muestras del proceso principal: CPU 0,20 % mediana y 30,0 % pico, memoria física 14,33 MiB mediana y 18,86 MiB pico.

La Fase 15 recibe el perfilado pendiente: energía sin traza válida, memoria total incluyendo WebKit, tiempos por acción, fluidez y liberación instrumentada del GPS. Quedan por validar la navegación continua en segundo plano y la disponibilidad completa de mapas offline. El presupuesto global de Eco IA sigue desactivado. Consultar NAVIGATION_AUDIT.md para la evaluación previa a una nueva autorización.

### NAV-A · build 26

217 pruebas de aplicación aprobadas (214 previas y tres de lógica de cámara) y 28 del Worker Eco IA. La prueba de integración de la vista verifica el cambio de perspectiva, salida a vista libre, recentrado y ruta completa. TypeScript, build web, sincronización de Capacitor y compilación iOS firmada aprobados. Vite conserva el aviso por tamaño del chunk de MapLibre.

Chrome aislado, estilo local sin teselas externas y GPS de prueba: 320 × 568 claro, 390 × 844 oscuro, 844 × 390 claro y 1440 × 900 oscuro. Verificados límites de paneles, flecha visible, cuatro controles de cámara/voz y acciones accesibles sin desplazamiento en el estado normal. Las capturas y controles son evidencia de navegador con ruta de prueba. La navegación real en movimiento, VoiceOver y el impacto energético requieren pruebas físicas. Se retiró la vista temporal y no forma parte de la compilación.

CoreDevice confirmó actualización inalámbrica de build 25 a build 26 y lanzamiento en el iPhone 15 Pro Max. Bundle ID: `com.ecoruta.app`. No hubo reinstalación desde cero ni borrado de datos. La apertura visual y persistencia de datos siguen en el checklist del propietario.

### Cierre funcional NAV-A

NAV-A queda cerrada funcionalmente. El propietario aprobó el checklist físico completo de EcoRuta 0.7.0 build 26 en iPhone 15 Pro Max: caminata y bicicleta, cámara dinámica, 2D/3D, zoom, flecha, vista libre, recentrado, ruta completa, voz, pausa, reanudación, llegada, modo oscuro, texto grande, VoiceOver y movimiento reducido. Confirmó conservación de la sesión y datos. La medición energética instrumentada sigue pendiente en Fase 15.

### NAV-B · build 27

Pasaron 223 pruebas de aplicación y 28 del Worker (251 en total), TypeScript, build web, Capacitor y compilación iOS firmada. Los seis casos nuevos cubren separación de caché y parámetros, geometrías distintas y duplicadas, desviación con GPS frecuente y ruido, y desconexión/reconexión sin perder mediciones. Chrome verificó renderizado y selección de ruta mediante pulsación en 390 × 844, 844 × 390 y 1440 × 900, en claro y oscuro con estilo local y trazados de prueba. Geoapify se validó por separado con 16 peticiones reales en Lima. Véase NAVIGATION_AUDIT.md. La navegación en movimiento y el comportamiento del GPS en condiciones de campo siguen en el checklist físico.

Instalación técnica de build 27 comprobada en el iPhone 15 Pro Max por Wi-Fi. CoreDevice confirmó el cambio de build 26 a 27 y el lanzamiento. Firma válida y Bundle ID conservado.

### Cierre funcional NAV-B

El propietario confirmó **30/30 comprobaciones físicas**, 0 no aplicables, en EcoRuta 0.7.0 build 27 sobre iPhone 15 Pro Max: conservación de datos 4/4, rutas alternativas 7/7, navegación sin Internet en primer plano 11/11 y regresión NAV-A 8/8. Confirmó selección de trazados, comparación, recuperación de red y recálculo. La evidencia automatizada de esa build fue 223 pruebas de aplicación y 28 del Worker. La continuidad en segundo plano se evalúa en NAV-C.

### NAV-C · build 28

228 pruebas de aplicación y 28 del Worker aprobadas (256 en total). Cinco casos nuevos verifican que el puente no drene oculto, vuelva a drenar en primer plano, libere su listener, conserve un lote ante un fallo de almacenamiento y recupere posiciones tras una interrupción sin duplicar el recorrido. Las suites previas cubren las regresiones de NAV-A, NAV-B, los estados de permiso en la interfaz y conexión/recálculo. La autorización efectiva de Core Location, el bloqueo real, la voz durante llamadas y Bluetooth dependen de las pruebas físicas en NATIVE_TESTING.md. Los mocks de la conexión del puente no sustituyen esas pruebas.

TypeScript, build web, sincronización de Capacitor y compilación iOS firmada aprobados. CoreDevice verificó la actualización de build 27 a 28 por `localNetwork`. El lanzamiento remoto quedó pendiente por bloqueo del dispositivo. No se contabiliza ninguna prueba física NAV-C como aprobada.

### Cierre funcional NAV-C · build 28

El propietario confirmó **40/40 comprobaciones físicas** en el iPhone 15 Pro Max, con cero fallidas y cero no aplicables: conservación 4/4, caminata 7/7, bicicleta 6/6, GPS y segundo plano 7/7, conectividad 5/5, audio/permisos/interrupciones 6/6 y regresión 5/5. Aprobó pantalla bloqueada 1, 5 y 15 min, voz, Bluetooth, llamadas, recuperación, Modo de bajo consumo y trazado sin Internet. El recálculo requiere que EcoRuta vuelva a estar visible y tenga red y posición fiable. Energía, rendimiento por escenario y liberación instrumentada quedan en Fase 15.

### NAV-D · build 29

229 pruebas de aplicación y 28 del Worker aprobadas. Cuatro grupos de comprobaciones Swift ejercitaron métricas y maniobras, supresión de estimaciones por fase, sincronización/limitación de actualizaciones, y enlaces de sesión malformados. Una prueba de integración verifica las fases y el regreso desde la actividad sin iniciar un observador GPS adicional. TypeScript, build web, sincronización de Capacitor y compilación firmada de app y extensión aprobados. La compilación comprueba las tres presentaciones SwiftUI. El renderizado en pantalla bloqueada, Dynamic Island, la retirada de actividades y VoiceOver requieren el checklist físico.

Actualización de build 28 a 29 verificada por Wi-Fi, manteniendo el Bundle ID y el contenedor de la app. iOS rechazó el primer lanzamiento porque el dispositivo estaba bloqueado. La instalación confirmada no valida la presentación física de la actividad.

### Cierre funcional NAV-D y navegación inteligente avanzada

El propietario confirmó **46/46 comprobaciones físicas** en iPhone 15 Pro Max con EcoRuta 0.7.0 build 29, sin fallidas ni no aplicables: conservación 4/4, Dynamic Island 8/8, Live Activities 7/7, caminata y bicicleta 6/6, estados y ciclo de vida 10/10, accesibilidad y compatibilidad 5/5, regresión 6/6. NAV-A, NAV-B, NAV-C y NAV-D quedan cerradas funcionalmente. Conservan sus límites de sistema, conectividad y actualización local. El recálculo requiere volver a EcoRuta con red y posición reciente. Energía, fluidez, memoria total y liberación de recursos instrumentadas siguen en Fase 15.

### Fase 13A · build 30

234 pruebas de aplicación (cinco adicionales) y 28 del Worker aprobadas, más los cuatro grupos de comprobaciones Swift de NAV-D. TypeScript, build web, sincronización de Capacitor y compilación iOS firmada pasaron. La suite optativa con Firebase Emulator se ejecutó en localhost con dos cuentas sintéticas, verificando nombre, reautenticación, contraseña anterior/nueva, cambio de correo tras aplicar el enlace del emulador, rechazo de UID cruzado y eliminación de ambas cuentas de prueba. Se usaron datos independientes. La suite normal no accede a producción y el caso con el emulador local está fuera del paquete distribuido.

Las pruebas de privacidad verifican exclusión de opciones y secretos en la exportación por defecto y que un borrado rechazado no elimina materiales locales. Las pruebas de almacenamiento verifican el aislamiento de avatar y reintento de limpieza por UID. Las pruebas Swift de navegación siguen aprobadas. El correo real, Filesystem y Share Sheet en iOS y el funcionamiento de Dynamic Island en esta build quedan en el checklist físico.

Vista de Cuenta y Privacidad revisada en Chrome aislado con perfil sintético a 320 × 568, 390 × 844, 844 × 390 y 1440 × 900, en claro y oscuro. Se comprobó ausencia de desbordamiento horizontal y altura mínima de 44 px en botones. Se retiró la página temporal. La compilación web y la app instalada no incluyen la conexión al emulador de autenticación.

CoreDevice verificó la actualización por Wi-Fi `localNetwork` de la build 29 a la 30. La app y la extensión conservaron sus identificadores. El lanzamiento remoto quedó pendiente porque el iPhone estaba bloqueado.

### Cierre funcional 13A · build 30

El propietario confirmó **61/61 comprobaciones físicas** en iPhone 15 Pro Max: conservación 6/6, perfil 8/8, cuenta y seguridad 10/10, privacidad/exportación 8/8, eliminación de cuenta secundaria 10/10, diseño/accesibilidad 7/7 y regresión de navegación 12/12. Cero fallidas y cero no aplicables. Confirmó correo de verificación, contraseña y recuperación, cambio de correo, exportación JSON nativa, eliminación de cuenta secundaria, VoiceOver y navegación. La Fase 13A queda cerrada funcionalmente.

### Fase 13B · build 31

Validación de cola local por UID, consentimiento inicial y por ámbito, selección explícita, persistencia, reconexión, coalescencia, conflictos y eliminación. Firestore Emulator y Auth Emulator validaron dos cuentas sintéticas, correo verificado, rechazo de UID ajeno y de campos de ubicación, límites de metas y versiones, alias y metas, idempotencia, estado de borrado y limpieza remota antes de eliminar la cuenta. El piloto no se conecta a producción. SYNC_13B.md registra metodología y límites.

239 pruebas de aplicación pasaron en la suite principal con Auth Emulator 13A. El caso adicional 13B pasó por separado con Firestore Emulator (240 de aplicación en conjunto). También pasaron 28 del Worker y los cuatro grupos Swift. TypeScript, build web, Capacitor y compilación firmada de iOS aprobados. Se verificó que el paquete final excluye el proyecto y las rutas de Firestore del piloto. CoreDevice verificó actualización de la build 30 a la 31 y apertura por Wi-Fi. La revisión visual física y datos del propietario siguen en el checklist.

## Fase 13B · Aprobación física

El usuario confirmó 56/56 comprobaciones de EcoRuta 0.7.0 build 31 en su iPhone 15 Pro Max, con 0 fallidas y 0 no aplicables. Datos 7/7, estado de sincronización desactivada 7/7, favoritos locales 9/9, metas 8/8, cuenta y privacidad 6/6, diseño y accesibilidad 7/7 y navegación 12/12. Se cierra el piloto de emulador con regresión física aprobada. La sincronización real entre dispositivos queda pendiente.

## Fase 13C · Build 32

Piloto Firestore para dos instalaciones, con descarga incremental, revisión de conflictos y bloqueo de borrado por generación. Alcance limitado a alias de favoritos y metas. La sincronización de producción sigue desactivada. Véase [Fase 13C](SYNC_13C.md).

- 243 pruebas de aplicación y 2 pruebas dirigidas con Firebase Emulator Suite, más 28 del Worker, para un total de 273. Cuatro grupos Swift aprobados.
- El emulador comprobó descarga incremental en ambos sentidos, edición simultánea frente a eliminación, rechazo de otra cuenta, bloqueo durante el borrado, recuperación tras interrupción y rechazo de operaciones de generaciones anteriores.
- TypeScript, build web, Capacitor y compilación firmada iOS aprobados. Artefactos sin el piloto del emulador.
- CoreDevice confirmó la actualización 31 → 32 por `localNetwork` y el lanzamiento. Regresión física de la build 32 pendiente.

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

## Candidato de entrega EcoRuta 1.0.0

Base iOS 34. 249 pruebas de aplicación y 28 del Worker. Android 16 emulado verificó arranque, GPS con posición sintética, Geoapify, catálogo de transporte y persistencia SQLite de un favorito. Chrome local verificó mapa, rutas y vistas responsive de la build de Pages. AAB sin firma de distribución. Pendientes de autorización el push, Pages y firma de carga. La sesión autenticada de Eco IA en Android y la versión web pública quedan por comprobar. Véase [informe de entrega](RELEASE_1.0.md).

## Revisión de la web pública · 2 de diciembre de 2026

- Pages sirvió el marcador de versión con el SHA fuente 8f509fb. En Chrome aislado de 390 px, se verificaron MapLibre, marcador GPS con ubicación sintética, búsqueda Parque Kennedy (Miraflores), comparación a pie y en bicicleta con Geoapify HTTP 200 y persistencia de un favorito después de recargar. La calculadora funcionó con red desactivada tras cargar la pantalla. La política, la foto licenciada y los datos de reparación devolvieron 200.
- Se comprobó el formulario Firebase y el estado de invitado de Eco IA. El usuario confirmó después una sesión iniciada y una respuesta de Eco IA en Safari macOS. Quedan pendientes la recuperación de sesión y la validación integral de Safari. El GPS físico y la WebView de AppCreator24 también quedan pendientes.
- 255 pruebas de aplicación con emuladores Firebase y 28 de Eco IA aprobadas en la revisión local. El APK 1.0.0 código 2 conserva los dos escenarios Android ya ejecutados. La build 36 iOS ya se instaló y se abrió por Wi-Fi.

## Candidata web 15A–15E · QA local

- 258 pruebas en la suite raíz con Firebase Emulator Suite, más una ejecución separada del Worker con 28 aprobadas. Las suites tienen cobertura solapada. Pasaron TypeScript, Vite y build Pages bajo /EcoRuta/.
- Desde Explorar → Transporte, Chrome abrió Bayóvar, su ficha y el planificador a pie. Reconoció una respuesta de ruta sintética interceptada y recorrió inicio, pausa, reanudación y finalización. Se abrieron 3 observadores, se liberaron los 3 y quedó 0 activo. La regresión adicional reproduce un aviso tardío y llamadas duplicadas al detener un observador antes de que se resuelva su liberación.
- En Chrome se verificaron a 390 y 1440 px mapa, pantallas de Explorar, Ayuda, calculadora, Favoritos y Eco IA como invitado. En móvil se comprobó permiso GPS denegado, aviso sin WebGL 2, Escape para cerrar la ficha, foco de entrada, zoom 2× y cálculo sin red tras cargar la vista.
- Los dos artefactos excluyen el módulo del emulador, identificadores del piloto y el marcador sintético. La inspección por nombres y patrones habituales no detectó archivos de entorno, llaves privadas ni cuentas de servicio. Los avisos públicos de persistencia local, copia de reportes, autenticación y uso voluntario de contexto concuerdan con el código revisado.
- Safari WebDriver requiere habilitar automatización remota y ese ajuste se conservó. Falta ejecutar el checklist físico, probar el resumen semanal corregido en Safari y aprobar publicación. Fase 15A sigue abierta.

### Eco IA · Impacto semanal en Safari

- En GitHub Pages, el usuario confirmó sesión iniciada, estado «Disponible · Temporal» y una respuesta a «¿Cuál es mi impacto de esta semana?». Vio orientación genérica y no vio la tarjeta semanal. Se desconoce el endpoint y el estado HTTP de esa interacción.
- La versión fuente publicada y la candidata anterior reconocían la frase, pero solo consultaban el resumen local si la bandera de acciones remotas estaba activa. El modo Temporal controla la persistencia del chat y no determina ese ruteo. El cliente corregido muestra «Actividad registrada · Esta semana» con datos del dispositivo, incluso con la bandera desactivada. El flujo evita pedir un token o llamar al Worker y excluye esos turnos del contexto remoto. Conserva las acciones remotas bajo su bandera.
- El caso exacto pasa por el compositor en una sesión verificada de prueba en modo Temporal. El Worker v3 devuelve la acción semanal sin invocar al modelo en la prueba local. Las consultas genéricas, los períodos ambiguos y la apertura explícita de pantallas conservan su tratamiento. Pasaron 32 pruebas dirigidas, 262 en la suite raíz con emuladores y 28 del Worker por separado, con cobertura solapada. Pasaron TypeScript y ambos builds.
- Pendiente en Safari con la candidata: enviar la frase, comprobar la tarjeta semanal y confirmar que no hay solicitud a Eco IA. Si el navegador carece de actividad, comprobar el estado vacío. Los recorridos del iPhone no se presuponen disponibles en Safari.

### Candidata web 2.0 · Smoke final local

- Candidata de código `618567b`. Se regeneraron los dos artefactos Vite y las referencias de entrada de Pages resolvieron bajo `/EcoRuta/`. No se detectaron archivos de entorno, firmas de llaves privadas o un chunk del emulador ni el proyecto sintético de Firebase en los artefactos. El export de precaución de autenticación mantiene el nombre del emulador, pero no incorpora su implementación.
- WKWebView con almacenamiento no persistente en macOS verificó, desde una vista separada con Auth sintético, el texto exacto de impacto semanal en Temporal, 0 recorridos y cero solicitudes al asistente. En el artefacto final en loopback verificó la apertura de Explorar desde la navegación y la ruta de Eco IA. Se bloquearon solicitudes externas en ese smoke.
- Chrome aislado ya verificó 0 recorridos y 1 recorrido sintético de 1,2 km en dos contextos separados. No aparecieron regresiones que requirieran cambios de aplicación ni duplicar la cobertura existente. Safari con la candidata, GPS físico, batería y WebView Android siguen pendientes. Véase [checklist de salida y reversión](ECORUTA_2.0.md).

## Candidata académica EcoRuta 2.0 · iOS 37 y Android código 3

- Se integraron las mejoras de DOT y los cinco cambios locales del checkout principal en `dfc581e`. Las pruebas de aplicación con emuladores (263) y las del Worker por separado (28, cobertura solapada) aprobaron. TypeScript, build web, build Pages, sincronizaciones Capacitor, compilación firmada de iOS y compilación de APK/AAB aprobaron.
- Chrome sirvió el artefacto final bajo `/EcoRuta/`. A 320, 768 y 1440 px se verificaron los accesos a Inicio, Explorar y Ayuda, el envío incompleto del quiz, resultado 4/4, volver a empezarlo y ausencia de desbordamiento de página en el quiz. Este smoke bloqueó consultas externas.
- CoreDevice verificó transporte `localNetwork`, actualización directa 36 → 37, Bundle ID `com.ecoruta.app`, versión 0.7.0 y lanzamiento. Se comprobó la firma previamente. El flujo físico y la conservación funcional de datos quedan a cargo del checklist.
- Android API 36 en emulador verificó instalación y apertura del APK 1.0.0 código 3. En su WebView debug se verificaron Inicio, quiz incompleto, resultado 4/4, reinicio, cinco preguntas de Ayuda y Explorar. Firma debug, alineación ZIP y manifiesto verificados. AAB sin firma de distribución. Pendientes el Android físico, el APK de AppCreator24 y el smoke después de publicar Pages.


## Aprobación física de iOS · Build 37

El propietario confirmó **45/45 comprobaciones físicas aprobadas** en el iPhone 15 Pro Max con EcoRuta 2.0 (iOS 0.7.0, build 37): conservación de datos 5/5, arquitectura académica 10/10, búsqueda y filtros 5/5, quiz funcional 7/7, calculadora y movilidad 8/8, y funcionalidades anteriores 10/10. Cero fallidas y cero pendientes. Build 37 aprobada por el propietario para la entrega académica en iOS.

## Publicación académica web · EcoRuta 2.0

GitHub Pages confirmó el código `47130598261dea8f865e4348bdb2e947aba85585` y el artefacto se publicó en `gh-pages` como `0ef1a68809461300a013bc7f6d1179daeb53c0d5`. Artefacto previo para reversión: `315c87c6388a0f8903feb496fb0680b8834f59ad`. `main` conservó `144c079`.

Chrome aislado verificó navegación, quiz con validación y 4/4, calculadora, Ayuda, búsqueda, ficha, transferencia al planificador, MapLibre con WebGL 2 y dos rutas de Geoapify HTTP 200. Usó ubicación sintética. Las consultas de verificación también confirmaron Places HTTP 200, rechazo de origen ajeno HTTP 401, dominio autorizado en Firebase, Eco IA salud 200, preflight 204 y rechazo sin sesión 401, clima Barranco 200 y privacidad 200. No se ejecutó una nueva inferencia autenticada ni un recorrido físico desde el navegador. Se guardaron siete capturas de la web real fuera del repositorio.

El APK Capacitor 1.0.0 código 3 está disponible para prueba física. El APK AppCreator24 `ecoruta.ankt` queda pendiente de generación y descarga en el panel autenticado. Los dos checklists físicos se entregan por separado.
