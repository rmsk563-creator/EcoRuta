# Eco IA · Personalización y Entrenador Eco (12D)

## Cierre de la fase anterior

El propietario confirmó en su iPhone 15 Pro Max las 83/83 comprobaciones de EcoRuta 0.7.0 (23). Estadística local funcionó sin Internet y coincidió con Impacto. La Fase 12C queda cerrada. El desglose se conserva en QA.md.

## Auditoría y diseño

Eco IA 12C usa versiones 1, 2 y 3 del Worker para conversación y propuestas. La personalización añade una capa independiente al inicio del chat. Sus tarjetas navegan a funciones internas y pasan parámetros locales de categoría o periodo. No convierten datos del usuario en mensajes ni añaden instrucciones al contexto.

- **Perfil y Ajustes.** Un formulario guarda modalidad, distancia habitual, tiempo, intensidad declarada, intereses y prioridad. La personalización y cada fuente se habilitan voluntariamente. El usuario puede desactivar, restablecer o eliminar su perfil. Intensidad es una preferencia de interfaz sin inferencias médicas.
- **Actividad, metas e Impacto.** El motor reutiliza cálculos existentes. Las metas de semana, mes y año solo muestran progreso medido cuando se autorizan los recorridos. Rachas y próximos logros se derivan del historial local autorizado. Las tarjetas solo abren Impacto. Crear o cambiar metas mantiene las confirmaciones existentes.
- **Explorar y Mapa.** Los intereses eligen categorías existentes. La modalidad preselecciona el planificador cuando corresponde. Distancia, tiempo e intensidad se muestran como preferencias de planificación. No se convierten en un itinerario estimado sin consultar un proveedor. El usuario decide abrir Explorar o Mapa.
- **Favoritos y Colecciones.** Usa solo lugares ya guardados cuando se autoriza esa fuente. No utiliza direcciones frecuentes ni búsquedas recientes escritas por el usuario. Las rutas guardadas se transfieren localmente al planificador.
- **Accesos usados.** Si se activa esta fuente, guarda hasta cuatro identificadores de funciones abiertas desde Entrenador Eco. No guarda coordenadas, destinos o conteos globales de navegación.
- **Clima.** Usa en memoria un pronóstico que ya se consultó mediante el Worker existente. Señala ausencia, obsolescencia, zona y fuente MET Norway. Con información vigente, muestra temperatura disponible y un consejo existente o un recordatorio acorde a la modalidad. No afirma que un trayecto sea seguro. Abrir Explorar puede activar la carga normal de la pantalla tras el gesto del usuario.

## Persistencia y privacidad

SQLite migra de v5 a v6 mediante una tabla aditiva. IndexedDB v6 reutiliza el almacén de metadatos. Ambos guardan el perfil y un máximo de 80 descartes por UID local. Ni las copias generales ni la sincronización remota incluyen el perfil. Eliminarlo borra solo su registro. Las fuentes existentes de rutas, metas y lugares siguen perteneciendo al almacenamiento del dispositivo. Su uso por el Entrenador Eco necesita autorización individual en cada perfil. Los perfiles y descartes sí están aislados por UID. La app no reatribuye el historial anterior a cuentas individuales.

El motor es una función determinista sin consultas de red. Se ejecuta sobre referencias de datos ya cargadas. No guarda copias de trayectos, estadísticas o pronósticos. Los resultados salen de la app solo si el usuario usa posteriormente una función de red con su flujo habitual. No se modifica el Worker, Firebase, Geoapify ni el servicio ambiental. El presupuesto de la personalización es cero inferencias y cero consultas externas automáticas. La visualización de pronóstico guardado depende de la caché de la sesión y de su vigencia.

## Validación

Los casos automatizados cubren inactividad inicial, autorizaciones de fuentes, aislamiento, migración IndexedDB v5 a v6, perfil y descartes persistentes, exclusión de copias, progreso sin escrituras, clima ausente u obsoleto y cero llamadas del motor en modo desconectado.

La revisión en Chrome aislado utilizó datos de prueba explícitos. Entrenador Eco mostró progreso al desconectar la red y permitió descartar una tarjeta sin solicitudes externas. Se revisó el ancho a 320, 390, 768 y 1366 px. La prueba con 10.000 recorridos sintéticos midió el motor en Chrome y no representa mediciones de memoria o latencia en iPhone.

La build objetivo es 0.7.0 (24), con Bundle ID `com.ecoruta.app`. La implementación no requiere cambios públicos.

Resultado técnico: 207 pruebas de aplicación, 25 del Worker y TypeScript aprobaron. Se generaron las builds web y Pages localmente, se sincronizó Capacitor y Xcode firmó la build 24. Un perfil de prueba con dos intereses y dos fuentes ocupó 176 bytes serializado. Con 10.000 recorridos sintéticos la mediana tras calentamiento fue 23,9 ms en Chrome local. Se constató cero solicitudes externas durante la revisión aislada. La vista temporal se retiró.

CoreDevice confirmó la instalación 23 → 24 y el lanzamiento inalámbrico. Se verificó la migración SQL de forma aislada sin leer la base privada del dispositivo. El checklist físico actualizado en NATIVE_TESTING.md cubre la persistencia real y el comportamiento por cuenta.
