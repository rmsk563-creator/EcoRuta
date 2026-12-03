# Roadmap

## Fase 11 — Impacto personal

- 11A completada con las 27 comprobaciones físicas de la build 17 aportadas por el propietario.
- 11B completada: 34 comprobaciones físicas de la build 18 aportadas por el propietario.
- 11C completada: XP, niveles, insignias, calendario y rachas. Las 39 comprobaciones físicas del propietario están en QA.
- 11D: informes A4 y Estudio creativo local. Build 20 instalada por Wi-Fi. Validación física pendiente.

## Fase 10 — Explorar 2.0

- 10A: descubrimiento, búsqueda y categorías comprobadas con Geoapify en Lima. Revisión en iPhone pendiente.
- 10B, build 14: el propietario verificó en iPhone sesión Firebase, favoritos anteriores, apertura de ficha, creación de colección con un lugar, persistencia tras reapertura, cambio mapa/lista y borrador de Eco IA desde un lugar.
- 10C completada: 13 verificaciones físicas aportadas por el propietario en la build 15, registradas en QA. Lanzamiento inalámbrico confirmado con Xcode 27 y CoreDevice.
- 10D completada: primera actualización inalámbrica y 21 comprobaciones físicas aportadas por el propietario, registradas en QA.

## Fase 9 — Navegación GPS

- 9A: motor, adaptador GPS en primer plano y punto de control local implementados. Validación automatizada con trazas reproducibles.
- 9B: motor conectado al mapa, maniobras de Geoapify, controles y recuperación. Prueba de calle y revisión visual en iPhone pendientes.
- 9B.1: refinamientos de créditos, brújula, posición, contraste y panel. Revisión del propietario antes de 9C.
- 9C: recálculo limitado, voz local, detección de llegada y recuperación ante problemas de GPS y conectividad. Validación de calle pendiente.
- 9D: resumen, guardado explícito e idempotente en historial, edición, estadísticas y tarjeta compartible. Prueba física pendiente.
- Navegación general durante una caminata real validada por el propietario en iPhone 15 Pro Max. Permanecen pendientes las verificaciones individuales de voz, recálculo, llegada, háptica, pantalla activa y persistencia/compartir de 9D.

## Fase 1 — Auditoría y arquitectura

- ✅ Repositorio, sitio y código auditados.
- ✅ Rama `develop/mobile-app` creada y publicada.
- ✅ Arquitectura aprobada.

## Fase 2 — Interfaz profesional

- ✅ Migración React + TypeScript + Vite.
- ✅ Shell responsive y navegación.
- ✅ Temas claro, oscuro y automático.
- ✅ Configuración persistente.
- ✅ Acerca de EcoRuta y redes oficiales verificadas.
- ✅ Pruebas automatizadas y QA visual en navegador.
- 🟡 Revisión en iPhone y Android físicos pendiente para el gate nativo.

## Fase 3 — Mapas, GPS y rutas

- ✅ Adaptador Geoapify y renderer MapLibre con carga diferida.
- ✅ Configuración segura mediante entorno y estado explícito sin clave.
- ✅ Permisos, seguimiento GPS y errores de ubicación implementados.
- ✅ Autocomplete Lima-only, geocodificación inversa y selección en mapa.
- ✅ Rutas caminar/bicicleta, trazado, distancia y duración implementados.
- ✅ Control de frecuencia, debounce, cancelación y caché temporal.
- ✅ Geoapify real validado con mapa, geocodificación y rutas caminar/bicicleta.
- 🟡 GPS y permisos nativos pendientes de iPhone/Android físicos.
- ⏸️ Transporte público diferido hasta validar datos.

## Fase 4 — Datos locales y actividad

- ✅ Repositorio tipado con IndexedDB web y SQLite nativo seleccionable por plataforma.
- ✅ Esquema v2, migraciones, validación y errores de cuota/disponibilidad.
- ✅ Favoritos de lugares y rutas, edición, búsqueda, orden y eliminación.
- ✅ Historial separado de rutas consultadas mediante registro explícito.
- ✅ Filtros, detalle, eliminación y recálculo desde historial.
- ✅ Estadísticas por semana, mes y año, comparación y gráficos interactivos.
- ✅ Impacto potencial basado en sustitución declarada de automóvil y factor MTC.
- ✅ Preferencias ampliadas, privacidad, borrado y exportación/importación JSON.
- ✅ QA responsive y consola en navegador.
- ✅ Regresión MapLibre corregida y flujo real Geoapify repetido sin errores de consola.
- 🟡 SQLite, archivos y persistencia nativa pendientes de hardware iOS/Android.

## Fase 5 — iOS nativo

- ✅ Dependencias Capacitor 8 para iOS, navegador, archivos y compartir instaladas.
- ✅ Proyecto Xcode generado con Swift Package Manager, identificador `com.ecoruta.app` e icono EcoRuta.
- ✅ Descripciones de ubicación y manifiesto de privacidad configurados.
- ✅ Build Debug para simulador completado con Xcode.
- ✅ MapLibre, tiles Geoapify, atribuciones, búsqueda y rutas reales observados en WKWebView.
- ✅ Prompt de ubicación, GPS simulado y precisión recibida mediante el plugin nativo.
- ✅ SQLite creó la base v2 y conservó favoritos e historial tras terminar y volver a abrir la app.
- ✅ Exportación JSON abrió la hoja nativa de compartir y el selector de Archivos.
- ✅ Tema oscuro conservado tras reiniciar la aplicación.
- 🟡 Importación mediante el selector iOS preparada, pero pendiente de una selección manual real.
- 🟡 Firma, instalación y lista completa de pruebas en iPhone físico pendientes del propietario.
- ✅ Build firmado e instalación de `com.ecoruta.app` completados en un iPhone 15 Pro Max físico.
- 🟡 Primer arranque y pruebas físicas pendientes mediante **Run** interactivo en Xcode; el lanzamiento por terminal fue bloqueado después de instalar.
- ⏸️ Android no generado: este Mac no tiene Android Studio, JDK ni SDK/ADB instalados.

## Preparación web pública

- ✅ Build GitHub Pages separado con base `/EcoRuta/` y salida `dist-pages/`.
- ✅ Navegación hash, assets y persistencia IndexedDB compatibles con el subdirectorio.
- ✅ Workflow manual preparado; no se publica al hacer push.
- 🟡 Clave Geoapify web dedicada y restricciones pendientes de configurar en el panel del propietario.
- ⏸️ Publicación y smoke test remoto pendientes de autorización expresa.

## Fase 6 — Experiencia premium y autenticación preparada

- ✅ Splash React animado de 1,5–2 segundos reutilizando exclusivamente `assets/logo-ecoruta.png`.
- ✅ Iluminación y línea de recorrido en capas separadas, sin alterar los píxeles del logotipo.
- ✅ Movimiento reducido del sistema y preferencia local respetados.
- ✅ Transiciones ligeras para navegación, panel de ruta, resultados, favoritos, indicadores y gráficos.
- ✅ Pantallas visuales de bienvenida, inicio, registro y recuperación, siempre opcionales.
- ✅ Ajustes informa “Sin sesión”; no existe cierre de sesión hasta conectar una sesión real.
- ✅ Firebase Authentication y Supabase Auth evaluados con fuentes vigentes.
- ✅ Build web, automatización y primera compilación/arranque en simulador completados.
- 🟡 Elección e integración del proveedor detenidas hasta aprobación del propietario.
- 🟡 Rendimiento táctil, teclado y flujo visual completo pendientes de iPhone físico.

## Fase 7 — Navegación, perfil y acceso

- ✅ Mapa convertido en pantalla principal.
- ✅ Navegación principal simplificada a Mapa y Actividad.
- ✅ Perfil añadido al encabezado; Ajustes, privacidad, datos y ayuda reorganizados dentro de Perfil.
- ✅ Favoritos, historial y estadísticas conservados dentro de Actividad.
- ✅ Temas claro, oscuro y automático combinados con cinco colores de énfasis persistentes.
- ✅ Preferencias migradas de v1/v2 a v3 sin tocar SQLite, IndexedDB ni actividad.
- ✅ Textos visibles de demo, versión de prueba y desarrollo retirados.
- ✅ Build web y build iOS de simulador verificados; no se instaló 0.7.0 en el iPhone físico.
- 🟡 Firebase preparado pero sin configuración real. Registro, inicio, recuperación, persistencia y cierre requieren intervención del propietario.
- ⏸️ Flujo obligatorio Splash → acceso → mapa diferido hasta aprobar Firebase real; mientras tanto el mapa continúa disponible sin cuenta.

## Fase 8 — Experiencia móvil y Eco IA

- ✅ Navegación de cuatro secciones, Explorar real con Geoapify y presentación honesta de Eco IA preparadas en build 6.
- ✅ Backend adaptado a Workers AI con Firebase, JSON Mode validado y límites por usuario.
- ✅ Contrato de privacidad que rechaza ubicación precisa, datos personales, historial y campos adicionales.
- ✅ Cliente React preparado para conversación, errores, historial local opcional y confirmación de destinos mediante Geoapify.
- ✅ Compilación local de Wrangler, pruebas del backend y regresión completa completadas sin desplegar recursos.
- 🟡 Cuenta Cloudflare Free, revisión de facturación y autorización OAuth requieren intervención del propietario.
- ⏸️ Primer despliegue, inferencias reales, URL del cliente e instalación iOS pendientes de confirmación expresa.
- ⏳ Preparación de distribución y tiendas, solo después de aprobar hardware real, autenticación y Eco IA.

### Cierre de la Fase 11 y alcance de la Fase 12A

La comprobación física por el propietario de EcoRuta 0.7.0 (20) cierra toda la Fase 11. Las 51 comprobaciones están en QA.md. Las pendientes individuales de fases anteriores se mantienen. La Fase 12A abarca conversaciones independientes, privacidad, diseño adaptable y compatibilidad con la build 20. El despliegue del Worker y la instalación de la build 21 tienen autorización pendiente. Las fases 12B a 12E quedan fuera de esta entrega.

Eco IA 12A desplegado el 25 de noviembre de 2026. La build 21 queda pendiente de la validación autenticada y de autorización expresa para instalar mediante Wi-Fi.

La prueba autenticada de 12A se realiza mediante una página temporal en el origen local del Chrome habitual. La instalación de la build 21 requiere revisar el informe y autorizar la actualización.

La validación autenticada del Worker 12A probó ambos endpoints, contexto y cancelación. El planificador recibió correctamente el destino canónico de Geoapify en una verificación independiente. El primer clic del diagnóstico no quedó confirmado. Build 21 pendiente de instalación autorizada.

La build 21 está instalada por Wi-Fi. La validación física de la Fase 12A sigue pendiente. La Fase 12B requiere la confirmación del propietario.

La Fase 12A queda cerrada con 56/56 comprobaciones físicas confirmadas de la build 21. La Fase 12B incorpora dictado local iOS y lectura de respuestas con voces españolas del sistema en la build 22. La Fase 12C sigue fuera de alcance.

Build 22 instalada y lanzada por Wi-Fi. La validación física de voz, audio en segundo plano, VoiceOver y funcionamiento offline está pendiente.

Fase 12B cerrada con 62/62 comprobaciones físicas de la build 22 confirmadas por el propietario. Fase 12C preparada en local para build 23 y contrato v3. Pendientes autorización, pruebas del Worker público e instalación. La Fase 12D permanece fuera de alcance.

Eco IA 12C publicado con tráfico completo. La prueba autenticada de v3 y la decisión de instalar la build 23 quedan pendientes.

El diagnóstico autenticado de 12C aprobó 9/10. Estadística local devolvió `screen` en lugar de `impact/week`. La corrección local distingue ambas intenciones y procesa consultas explícitas de actividad sin enviar el mensaje ni los resultados al Worker. Se mantienen v1/v2 y la build 23 sin instalar. El despliegue correctivo y la comprobación puntual siguen pendientes. Detalles y procedimiento en ECO_AI_ACTIONS.md.

Build 23 instalada y lanzada por Wi-Fi. Cerrada la comprobación técnica de estadística local mediante confirmación del propietario. Pendiente la lista física de 12C. La Fase 12D requiere la confirmación del propietario.

Cierre oficial de la Fase 12C, 83/83 comprobaciones físicas confirmadas por el propietario. La Fase 12D incorpora personalización voluntaria y Entrenador Eco local en la build 24. La Fase 12E permanece fuera de alcance.

Build 24 firmada. CoreDevice no encontró un túnel Wi-Fi disponible hacia el iPhone. Instalación pendiente de recuperar la conexión.

Build 24 instalada y lanzada por Wi-Fi. Pendiente la validación física de la Fase 12D. La Fase 12E continúa fuera de alcance.

Se cierra la Fase 12D con 76/76 comprobaciones físicas confirmadas. Build 25 de 12E compilada y firmada. Pendientes autorización para desplegar el Worker endurecido, instalación y pruebas físicas. Activar el presupuesto global requerirá autorización separada y contrastar sus estimaciones con métricas reales. La Fase 13 sigue fuera de alcance.

Worker endurecido de Eco IA publicado con presupuesto global desactivado. Build 25 preparada, pendiente de diagnóstico autenticado previo a la instalación. El protocolo de calibración sigue sin ejecutar.

Build 25 instalada y abierta por Wi-Fi después de aprobar el diagnóstico autenticado. Pendientes comprobaciones físicas, mediciones nativas y autorización separada para calibrar el presupuesto. No se inicia la Fase 13.

Validación física funcional 12E aprobada por el propietario, 87/87 en build 25. La calibración y las mediciones nativas siguen como etapa final. La Fase 13 permanece fuera de alcance.

Fase 12E: hay mediciones físicas parciales de arranque y Activity Monitor. Continuar el perfilado interactivo y recuperar el informe de calibración antes del cierre. El presupuesto global permanece desactivado.

Fase 12E: calibración de producción terminada, 8/8. Existe una propuesta conservadora de piloto sin activar. El perfilado adicional del iPhone se registra en PERFORMANCE.md. La Fase 13 requiere autorización separada.

Calibración y limpieza del diagnóstico concluidas. Los intentos adicionales de Power Profiler no dieron una medición utilizable. El cierre del perfilado queda pendiente de una sesión interactiva y de una captura energética válida. Las limitaciones están registradas en PERFORMANCE.md.

La validación física adicional de navegación inteligente de la build 25 suma 11/11 confirmadas por el propietario. El registro detallado está en QA.md, separado del perfilado pendiente de 12E. La auditoría de cámara, rutas alternativas e integración con el sistema se presenta después del cierre de 12E. El código de navegación queda fuera de esta etapa.

Perfilado guiado de 12E: CPU y memoria agregadas de la build 25 registradas. Energía y tiempos por escenario pendientes de evidencia utilizable. Se propone el cierre con esas limitaciones explícitas. La auditoría avanzada de navegación queda programada después de ese cierre.

### Cierre oficial de 12E y de la Fase 12 · 29 de noviembre de 2026

El propietario aprobó el cierre de Eco IA 2.0 con las limitaciones técnicas documentadas. Evidencia acumulada: 214 pruebas de aplicación y 28 del Worker aprobadas, 364/364 comprobaciones físicas de las builds 21–25, 11/11 adicionales de navegación inteligente y 8/8 de calibración de Eco IA. Captura física de tres minutos, 111 muestras del proceso principal: CPU 0,20 % mediana y 30,0 % pico, memoria física 14,33 MiB mediana y 18,86 MiB pico.

La Fase 15 recibe el perfilado pendiente: energía sin traza válida, memoria total incluyendo WebKit, tiempos por acción, fluidez y liberación instrumentada del GPS. Quedan por validar la navegación continua en segundo plano y la disponibilidad completa de mapas offline. El presupuesto global de Eco IA sigue desactivado. Consultar NAVIGATION_AUDIT.md para la evaluación previa a una nueva autorización.

### Navegación avanzada antes de la Fase 13

NAV-A implementada para EcoRuta 0.7.0 build 26. Validación física personal pendiente. NAV-B cubrirá rutas inteligentes y continuidad sin Internet. NAV-C evaluará segundo plano y pantalla bloqueada como prioridad previa a 1.0.0, con especial atención a ciclistas. Android se mantiene en la planificación previa al lanzamiento oficial. NAV-D contempla Live Activities y Dynamic Island como ampliación opcional. Las siguientes subfases y la Fase 13 requieren autorización separada.

### Cierre funcional NAV-A

NAV-A queda cerrada funcionalmente. El propietario aprobó el checklist físico completo de EcoRuta 0.7.0 build 26 en iPhone 15 Pro Max: caminata y bicicleta, cámara dinámica, 2D/3D, zoom, flecha, vista libre, recentrado, ruta completa, voz, pausa, reanudación, llegada, modo oscuro, texto grande, VoiceOver y movimiento reducido. Confirmó conservación de la sesión y datos. La medición energética instrumentada sigue pendiente en Fase 15.

NAV-B implementada en build 27. Resultados de Geoapify, criterios de deduplicación y límites en NAVIGATION_AUDIT.md. Validación física pendiente del propietario. NAV-C, NAV-D y Fase 13 requieren autorización separada.

### Cierre funcional NAV-B

El propietario confirmó **30/30 comprobaciones físicas**, 0 no aplicables, en EcoRuta 0.7.0 build 27 sobre iPhone 15 Pro Max: conservación de datos 4/4, rutas alternativas 7/7, navegación sin Internet en primer plano 11/11 y regresión NAV-A 8/8. Confirmó selección de trazados, comparación, recuperación de red y recálculo. La evidencia automatizada de esa build fue 223 pruebas de aplicación y 28 del Worker. La continuidad en segundo plano se evalúa en NAV-C.

NAV-C implementada en build 28 con Core Location y voz Swift en sesión activa iOS. Validación física pendiente de recorridos bloqueados, interrupciones de audio, precisión y energía. NAV-D y Fase 13 siguen pendientes de autorización. No se abrió una integración Android, pero se definió el contrato del puente para reutilizarlo.

### Cierre funcional NAV-C · build 28

El propietario confirmó **40/40 comprobaciones físicas** en el iPhone 15 Pro Max, con cero fallidas y cero no aplicables: conservación 4/4, caminata 7/7, bicicleta 6/6, GPS y segundo plano 7/7, conectividad 5/5, audio/permisos/interrupciones 6/6 y regresión 5/5. Aprobó pantalla bloqueada 1, 5 y 15 min, voz, Bluetooth, llamadas, recuperación, Modo de bajo consumo y trazado sin Internet. El recálculo requiere que EcoRuta vuelva a estar visible y tenga red y posición fiable. Energía, rendimiento por escenario y liberación instrumentada quedan en Fase 15.

NAV-D implementada en build 29 como Live Activity local y Dynamic Island. Pendiente validación física del propietario. Pruebas de energía, rendimiento y recursos se mantienen en Fase 15. La Fase 13 espera autorización.

### Cierre funcional NAV-D y navegación inteligente avanzada

El propietario confirmó **46/46 comprobaciones físicas** en iPhone 15 Pro Max con EcoRuta 0.7.0 build 29, sin fallidas ni no aplicables: conservación 4/4, Dynamic Island 8/8, Live Activities 7/7, caminata y bicicleta 6/6, estados y ciclo de vida 10/10, accesibilidad y compatibilidad 5/5, regresión 6/6. NAV-A, NAV-B, NAV-C y NAV-D quedan cerradas funcionalmente. Conservan sus límites de sistema, conectividad y actualización local. El recálculo requiere volver a EcoRuta con red y posición reciente. Energía, fluidez, memoria total y liberación de recursos instrumentadas siguen en Fase 15.

### Cuenta y sincronización

13A implementa gestión de cuenta y datos personales para la build 30. La validación física permanece pendiente. Propuesta Firestore en ACCOUNT_13.md. 13B (sincronización voluntaria), 13C (dispositivos y conflictos) y 13D (seguridad y privacidad integral) requieren autorización separada. La sincronización se mantiene desactivada.

### Cierre funcional 13A · build 30

El propietario confirmó **61/61 comprobaciones físicas** en iPhone 15 Pro Max: conservación 6/6, perfil 8/8, cuenta y seguridad 10/10, privacidad/exportación 8/8, eliminación de cuenta secundaria 10/10, diseño/accesibilidad 7/7 y regresión de navegación 12/12. Cero fallidas y cero no aplicables. Confirmó correo de verificación, contraseña y recuperación, cambio de correo, exportación JSON nativa, eliminación de cuenta secundaria, VoiceOver y navegación. La Fase 13A queda cerrada funcionalmente.

13B implementa el piloto local de consentimiento y cola para favoritos con alias y metas en Firestore Emulator. La build 31 conserva la sincronización de producción desactivada. 13C deberá cerrar lectura entre dispositivos, conflictos y exclusión durante el borrado concurrente. 13C, 13D, habilitación en producción y facturación requieren autorización.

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

## EcoRuta 2.0 · Entrega Diseño de Interfaces UTP

Inicio → Explorar → Detalle → Acción, Ayuda, borrador de reportes, calculadora ambiental, foto con licencia y retos semanales. 14B amplía cobertura ciclista con extracto ODbL y reparación de bicicletas. 14D añade retos desde recorridos GPS guardados y reutiliza Estudio creativo. Mapillary queda en evaluación para 14C. WhatsApp queda desactivado hasta contar con un número oficial. [Alcance y pruebas](ECORUTA_2.0.md)

## Estado de entrega · 2 de diciembre

Web pública 1.0.0 verificada para mapas, GPS sintético, rutas y almacenamiento local. La validación del contenedor AppCreator24 y de Eco IA autenticada queda en el checklist físico. 14B disponible con el extracto ODbL ampliado; 14C es evaluación; 14D dispone de retos y reportes locales, con comunidad y WhatsApp pendientes. Fase 15 iniciada al excluir del build local el módulo del emulador de sincronización.

### Candidata web local de Fase 15

Mediciones de arranque y pantallas documentadas. Regresión y corrección de avisos tardíos y limpieza duplicada del observador web, con recorrido sintético validado de Bayóvar. El usuario confirmó una sesión iniciada y una respuesta de Eco IA en Safari público. El resumen semanal corregido y la navegación básica de la candidata pasaron en WKWebView aislado de macOS. Quedan pendientes Safari con la candidata, validación autenticada restante, rendimiento físico y aprobación de publicación. Véanse QA.md y PERFORMANCE.md.

## Cierre académico confirmado · 7 de diciembre

Priorizar navegación Inicio → Explorar → Detalle → Acción → Resultado, búsqueda con filtros, quiz con retroalimentación y calculadora de movilidad. La instalación iOS de desarrollo y el APK de prueba permiten demostrar la entrega sin depender de revisiones de tiendas. Quedan por validar los dispositivos físicos y por autorizar la actualización de Pages y del contenedor AppCreator24. App Store, Mapillary, comunidad y sincronización comercial quedan para después.


## Aprobación física de iOS · Build 37

El propietario confirmó **45/45 comprobaciones físicas aprobadas** en el iPhone 15 Pro Max con EcoRuta 2.0 (iOS 0.7.0, build 37): conservación de datos 5/5, arquitectura académica 10/10, búsqueda y filtros 5/5, quiz funcional 7/7, calculadora y movilidad 8/8, y funcionalidades anteriores 10/10. Cero fallidas y cero pendientes. Build 37 aprobada por el propietario para la entrega académica en iOS.
