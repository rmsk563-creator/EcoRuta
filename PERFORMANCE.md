# EcoRuta · Rendimiento 12E

## Mediciones locales

Builds web Vite con Eco IA v3 habilitado. Tamaños del informe del bundler. La latencia de primera apertura, batería, memoria pico y CPU de iPhone siguen pendientes.

| Indicador | Build 24 | Build 25 |
| --- | ---: | ---: |
| JS de entrada | 377,94 kB | 310,35 kB |
| JS de entrada gzip | 119,36 kB | 99,42 kB |
| CSS de entrada gzip | 17,99 kB | 17,12 kB |
| MapLibre principal gzip | 293,57 kB | 293,57 kB |
| Worker MapLibre | 519,18 kB | 519,18 kB |

Perfil, Ajustes y Acerca de ahora se cargan al entrar. React, TypeScript, Vite y Capacitor conservan la arquitectura existente. MapLibre sigue separado y bajo demanda donde corresponde. El aviso de tamaño de MapLibre permanece. Un tamaño comprimido no predice latencia ni memoria en el iPhone.

Cálculo de logros en Vitest sobre la Mac, 21 tandas de cinco cálculos por variante, cuatro tandas descartadas para calentamiento y orden alternado. Recorridos GPS sintéticos cronológicos invertidos, sin evidencias históricas de bonos. El resultado completo se comparó con la implementación previa durante la medición. La optimización evita volver a interpretar fechas y seleccionar distancia fiable al ordenar y calcular. La prueba reproducible del motor final es `VITE_ECORUTA_BENCHMARK=1 npx vitest run src/data/achievementsPerformance.test.ts --reporter=verbose`.

| Registros | Antes, mediana ms | Después, mediana ms |
| ---: | ---: | ---: |
| 100 | 0,129 | 0,092 |
| 1.000 | 0,871 | 0,524 |
| 10.000 | 7,962 | 4,548 |

## Auditoría y pendientes

- Conversaciones limitadas por hilo y fuente acotada de contexto. Sin caché compartida. Para historial amplio de movilidad, las pantallas aún materializan registros en memoria. SQLite y IndexedDB tienen índices existentes. La paginación por cursor y la memoria de trazas densas requieren un ensayo específico antes de cambiar APIs.
- Informes PDF y tarjetas PNG cargan módulos de exportación al usarlos. Canvas y geometrías largas pueden aumentar memoria pico. Repetir perfilado con varios tamaños y trazas reales aisladas antes de introducir caché o reducir resolución.
- Navegación activa conserva Watch GPS y filtros. El planificador libera su observador en segundo plano y descarta callbacks de registros cancelados. Audiovisuales y voz mantienen control de interrupciones del sistema. No se incluyen estimaciones de ahorro en batería.
- El Entrenador Eco trabaja con datos ya cargados y cálculos de Impacto. La optimización de logros se aprovecha allí. Clima conserva caché y revalidación existentes, sin nuevos sensores o refrescos de red periódicos.
- Pruebas físicas pendientes: Instruments Time Profiler, Allocations, Energy Log, arranque frío y caliente, mapas y renderizado, PDF/PNG con una sesión larga. Capturar un perfil comparable de build 24/25 tras autorizar instalación.

## Protocolo físico de la build 25

Se verificó que Xcode dispone de las plantillas App Launch, Allocations, CPU Profiler, Power Profiler, Animation Hitches, System Trace y Network. Ejecutar con el dispositivo desbloqueado y un conjunto de datos de prueba. Registrar versión de iOS, modelo, estado térmico, nivel de batería, configuración de brillo, red y cambios de modo de energía. No comparar con los tiempos de Vitest en la Mac.

1. App Launch: cinco arranques tras terminar el proceso y cinco reanudaciones desde segundo plano. Medir arranque según Instruments y anotar por separado el tiempo hasta interfaz utilizable. Mantener mapas y conexión en el mismo estado para comparar.
2. Allocations y CPU Profiler: ejecutar tres pasadas con el mismo guion de 60 s. Abrir mapa, desplazar y ajustar zoom, consultar un chat existente y una acción local. Registrar media y picos de CPU, memoria inicial y pico de memoria. Probar un historial largo aislado si está disponible.
3. Power Profiler y System Trace: medir dos segmentos comparables de cinco minutos, con el planificador en reposo y con GPS activo en primer plano. Cancelar GPS y pasar a segundo plano, registrar el momento y confirmar que el observador del planificador se libera. No iniciar navegación mientras se conduce.
4. Animation Hitches y Network: repetir gestos de mapa y desplazamiento de una conversación con datos disponibles. Registrar tirones y solicitudes, y separar teselas de llamadas Eco IA. Para este guion usar respuestas almacenadas y comandos locales.
5. Si se conserva una traza de build 24, repetir con exactamente el mismo guion para obtener una comparación. La build 25 sigue sin medición física instrumentada hasta completar el protocolo. Publicar solo agregados y excluir trazas personales.

### Intento de medición física de build 25

CoreDevice reconoció el iPhone 15 Pro Max con iOS 27.3 por `localNetwork` y abrió EcoRuta. Instruments enumeró el mismo iPhone como Offline. El intento de Activity Monitor dirigido al PID de EcoRuta con una ventana de 15 s agotó la espera del dispositivo sin generar una traza. No se registran arranque, memoria, CPU, energía, fluidez o exportaciones como medidos. Próximo paso: probar el iPhone desbloqueado por USB-C y verificar que Instruments lo enumera como disponible antes de capturar. La validación funcional 87/87 del propietario está documentada en QA.md.

**Reanudación por USB-C.** CoreDevice confirmó `wired connected` y lanzó la build 25. Xcode 27.0 mostró el iPhone iOS 27.3 entre los destinos de compilación. Instruments CLI lo enumeró como Offline. Activity Monitor por PID falló con «Cannot find process for provided pid» y App Launch agotó la espera del dispositivo. No se obtuvieron archivos de traza. Se abrió Instruments para verificar con el propietario el selector gráfico y el estado de preparación en Xcode. La causa específica de la diferencia entre CoreDevice e Instruments sigue sin confirmar.

## Capturas físicas del 28 de noviembre de 2026

iPhone 15 Pro Max, iOS 27.3, EcoRuta 0.7.0 (25), Xcode 27.0 y USB-C. Tras reabrir Instruments, el dispositivo apareció disponible. Adjuntarse al PID externo todavía dio «Cannot find process for provided pid». Lanzar `com.ecoruta.app` desde Instruments capturó correctamente el proceso. Se guardaron y exportaron tres trazas App Launch y una de Activity Monitor.

| Medición | Resultado | Alcance |
| --- | --- | --- |
| Inicio de frameworks a estado activo | 163,64 / 176,75 / 155,64 ms. Mediana 163,64 ms. | Tres procesos nuevos. Excluye el tiempo anterior a la inicialización registrada, el tiempo hasta que el mapa está listo y la reanudación desde segundo plano. |
| Memoria física del proceso | Pico muestreado de 15,11 MiB. Entre 13,31 y 13,66 MiB después del segundo 5. | Captura de lanzamiento y estabilización, sin guion de interacción. Excluye procesos auxiliares de WebKit. |
| CPU | Pico muestreado de 19,0 %. Tras 5 s, muestras entre 0,0 y 1,7 %. El contador registró 502,16 ms de CPU. | Una ventana de Activity Monitor de 16,97 s. El pico es de las muestras disponibles. |
| Estado térmico | Fair durante la captura. | Estado del sistema. No mide energía ni batería imputable a EcoRuta. |

Metodología: exportar `life-cycle-period` y restar el primer inicio de frameworks del inicio de `Foreground - Active` para cada proceso. Usar `activity-monitor-process-live`, `activity-monitor-process-ledger` y `device-thermal-state-intervals` para las métricas de Activity Monitor. App Launch informó discrepancias de frecuencia de muestreo (1/5 ms). Los tiempos de la tabla provienen de eventos de ciclo de vida, no de los perfiles de muestreo de CPU.

Quedan por perfilar la reanudación, escenarios interactivos de mapa y chat, fluidez, energía, liberación del observador GPS y exportaciones PDF/PNG. El protocolo superior define repeticiones y condiciones comparables. Las trazas brutas se conservan temporalmente en la Mac y aquí solo se documentan agregados.

### Intentos adicionales de energía

Instruments volvió a enumerar el iPhone físico con iOS 27.3. En Power Profiler, la captura de 20 s lanzando `com.ecoruta.app` llegó al límite de tiempo y terminó con código 133 sin guardar resultado utilizable. El intento de 25 s con All Processes guardó una traza marcada como fallida. Instruments informa que Location Energy Model no admite ese modo. Ninguna pasada proporciona una medición energética atribuible a EcoRuta. Para repetir esta medición, seleccionar EcoRuta como proceso en Power Profiler en la interfaz de Instruments y usar dos ventanas comparables de cinco minutos con GPS en reposo y activo.

Para completar el perfilado interactivo, utilizar la build 25 instalada. Alternar inicio y reanudación sin terminar el proceso para la segunda medida. En las pasadas de actividad, anotar el momento de cada gesto en el mapa, la apertura y el desplazamiento de un chat guardado, la cancelación del GPS y la generación local de un PDF y un PNG. Las conversaciones deben ser existentes para preservar el cierre de la calibración. Las cifras documentadas arriba corresponden al proceso principal y no representan el conjunto de procesos WebKit ni las pantallas bajo carga.

### Captura interactiva de dos minutos

Activity Monitor guardó `eco25-guided-activity.trace` tras lanzar la build 25 en el iPhone conectado por USB-C. Se exportaron 101 muestras del proceso principal hasta 1:59, con un pico de CPU muestreado de 20,5 %. La captura aún requiere confirmar los pasos realizados y sus marcas de tiempo para atribuir métricas a reanudación, mapa, chat, GPS o exportaciones.

El pico de memoria física fue 16,72 MiB cerca de 1:56. Excluye procesos auxiliares de WebKit.

### Pasada guiada de la build 25 · 29 de noviembre de 2026

Activity Monitor guardó una traza de 180 s en el iPhone 15 Pro Max conectado por USB-C. El usuario confirmó que completó reposo, regreso desde Inicio, interacción con el mapa, activación y cancelación del GPS, desplazamiento por un chat guardado y exportaciones locales PDF y PNG. La captura contiene 111 muestras del proceso principal hasta 179,87 s. CPU muestreada: mediana 0,20 % y pico 30,0 %. Memoria física: mediana 14,33 MiB y pico 18,86 MiB. La memoria excluye procesos auxiliares de WebKit. Sin marcas por acción, los valores describen la pasada completa. La traza no mide latencia de reanudación, cadencia de cuadros, duración de las exportaciones ni liberación efectiva del observador de ubicación.

Se inició una captura separada con Power Profiler en modo Launch y EcoRuta como destino. El usuario confirmó que la secuencia de reposo, GPS activo y cancelación se realizó sin interrupciones en el iPhone. Al detener la captura, Instruments se cerró en la Mac y se detectó un informe de fallo del proceso. No se recuperó una traza energética utilizable. La observación funcional y las muestras de CPU/memoria no permiten estimar energía o consumo de batería.

La Fase 12E queda lista para una decisión de cierre con limitaciones explícitas. Se conservan las métricas observadas y el protocolo para las mediciones que aún no tienen evidencia por escenario.

Cierre de 12E autorizado con estas limitaciones. Trasladados a la Fase 15: energía, memoria total con WebKit, tiempos por acción, fluidez y verificación instrumentada de liberación del GPS.

### NAV-C · build 28

Configurado filtro de distancia según modalidad y Modo de bajo consumo, registro nativo local, suspensión de actividad visual oculta y desactivación de audio entre avisos. La instalación física se verificó. La primera apertura remota quedó pendiente porque iOS rechazó la solicitud con el dispositivo bloqueado. Todavía no hay una medición instrumentada de la build 28. La prueba comparativa de CPU, memoria, energía y liberación de Core Location requiere el iPhone desbloqueado y una sesión activa de prueba con momentos identificables.

## Fase 15 · Inicio

El artefacto publicado incluía un chunk Firestore del emulador de aproximadamente 362 KiB sin usarlo en producción. Se añadieron condiciones de compilación en la integración de autenticación. En el nuevo build local, ambas variantes excluyen `emulatorRemote` y la carpeta Pages baja aproximadamente de 4,8 a 4,5 MiB en disco. Es tamaño de artefacto, no transferencia inicial ni latencia. Pasaron 255 pruebas de aplicación (incluidos emuladores Firebase) y 28 del Worker. El cambio queda local.
Las mediciones físicas de energía, memoria WebKit, fluidez y GPS se mantienen pendientes de instrumentos. Revisar más adelante los chunks de MapLibre y PDF por separado sin cargarlos adelantosamente.

### Candidata web · Medición reproducible en Chrome local

Referencia `24d5026`, Chrome headless con aceleración gráfica por software, loopback, caché desactivada, estilo cartográfico sintético y solicitudes remotas interceptadas. Se midieron cinco secuencias por ancho. Tiempo de mapa desde navegación hasta montaje del canvas y control GPS. Se registró aparte el final del splash. Las demás pantallas se midieron desde el cambio de hash hasta la señal DOM correspondiente. La consulta DOM empleó intervalos de 55 ms. Son latencias locales, sin medir teselas remotas, Safari ni rendimiento físico.

| Señal | Mediana 390 px | Mediana 1440 px |
| --- | ---: | ---: |
| Canvas y control GPS | 406 ms | 416 ms |
| Final de splash | 1.888 ms | 1.902 ms |
| Explorar | 72 ms | 70 ms |
| Ayuda | 61 ms | 62 ms |
| Calculadora | 61 ms | 60 ms |
| Favoritos | 60 ms | 61 ms |
| Eco IA como invitado | 61 ms | 61 ms |

En las diez cargas se solicitaron 38 archivos JavaScript que sumaron 2.155.785 bytes sin comprimir de archivos únicos. Se observaron desde el destino CDP de la página, incluida la descarga del worker del mapa. Ninguna carga solicitó los chunks de PDF, html2canvas o ReportsPage. No hubo base para alterar el punto de carga de esos módulos. El cierre del observador GPS se verificó en Chrome usando posiciones sintéticas y permisos de navegador aislado. No mide consumo de batería ni confirma el GPS físico.

Tamaño lógico final, sumando tamaños de archivo: 4.338.678 bytes para el build general y 4.340.534 para Pages, 109 archivos en cada uno.
