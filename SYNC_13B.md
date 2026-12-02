# Fase 13B · Sincronización voluntaria

La build 31 conserva SQLite/IndexedDB, Firebase Auth y los registros locales compartidos. No crea una base Firestore pública. En producción, Cuenta → Sincronización en la nube informa que está desactivada y no ofrece controles de envío. El piloto exige una ejecución Vite de desarrollo con `VITE_ECORUTA_SYNC_EMULATOR=true`, Firebase Auth emulado y proyecto fijo `demo-ecoruta-13b` por loopback. Usar un perfil de navegador aislado y solo datos sintéticos. El piloto no está destinado al iPhone ni a una cuenta real.

## Datos, consentimiento y recuperación

Se autoriza por separado favoritos y metas. La casilla general y ambas categorías empiezan desactivadas. Activarlas y entrar con una cuenta verificada no envían nada. La persona revisa elementos de la instalación y selecciona uno a uno qué copiar a su cuenta, sin modificar el registro original. El piloto admite favoritos de tipo lugar con un alias manual. No lee para el envío el campo de dirección, ID de lugar, coordenadas, rutas ni nombre previo. Usa una etiqueta neutra. Solo metas seleccionadas por período, tipo y modalidad con valor numérico, sin logros ni evidencia de recorridos.

En la cola, cada selección tiene un ID remoto UUID estable para esa cuenta y un ID de operación nuevo para cada cambio. Preferences de Capacitor persiste consentimiento, cola, versión y fecha local de última confirmación. La cola se aísla por UID. SQLite/IndexedDB siguen siendo la fuente de actividad local. La vista permite editar el alias y marcar retiradas sin red. La edición de una meta local vinculada y la eliminación individual de un favorito vinculado registran cambios pendientes con la misma cuenta. La edición del nombre de un favorito local no modifica su alias remoto. Las opciones de importación y borrado global del dispositivo son independientes de las copias remotas.

No se abren listeners de Firestore. En una pantalla activa, tras solicitar sincronización manual, la reconexión puede reanudar una pasada. Cerrar la pantalla, cerrar sesión o retirar el consentimiento detiene nuevas escrituras. Después de reabrir la app la cola se conserva y exige otra acción manual. Una escritura que Firestore ya confirmó no se puede revocar retirando el consentimiento. Se procesan hasta 50 cambios por pasada, con hasta dos intentos de transacción por cambio. Los fallos se conservan en la cola. El piloto permite hasta 200 selecciones por cuenta.

La transacción comprueba el ID de operación y la versión leída antes de escribir. El tiempo remoto sale de `serverTimestamp()`. Si la base remota difiere, se bloquea la actualización incompatible y se conserva la versión de cada lado. Una retirada se registra como valor nulo con una revisión nueva, que impide resurrección por una cola antigua. La 13C deberá ofrecer revisión de conflictos, recuperación de otro dispositivo, reconciliación de marcas, deduplicación entre instalaciones y una estrategia de titularidad explícita de los datos locales. La cola de 13B no descarga ni sobrescribe registros en SQLite o IndexedDB.

## Reglas y eliminación

Las únicas colecciones admitidas por `firebase/sync.rules` son `syncAccounts/{uid}/favorites/{id}` y `syncAccounts/{uid}/goals/{id}`. Denegación por defecto. Cada acceso exige UID propio y correo verificado. Se validan UUID, campos exclusivos, límite de alias, enum, fecha de la meta, valor máximo y versión incremental. Las consultas están acotadas y no se admiten coordenadas, direcciones, conversaciones, tokens ni credenciales como campos. [Firestore Security Rules](https://firebase.google.com/docs/firestore/security/rules-conditions)

Retirar consentimiento detiene la cola y conserva la copia remota. Borrar la copia remota es una acción separada y explícita. Desactiva la sincronización, elimina por lotes y verifica el conteo cero antes de restablecer metadatos locales. Al eliminar una cuenta verificada del emulador, primero se reautentica, luego se limpia la nube y solo si se confirma se elimina Firebase Auth. Un fallo de limpieza conserva la cuenta. La prueba con cuentas sintéticas verifica esta secuencia. Antes de producción se necesita un mecanismo de exclusión entre dispositivos o cierre del perfil remoto mantenido por servidor para evitar que un cliente concurrente vuelva a crear documentos mientras se borra la cuenta. No habilitar acceso multi-dispositivo con la protección del piloto.

## Cuotas, tamaño y costes modelados

Supuestos de planificación: por persona 20 lecturas, 5 escrituras y 1 eliminación física al día. 60 documentos almacenados por persona a 1,5 KiB incluyendo un margen estimado de metadatos. Egreso modelado como volumen documental de las lecturas durante 30 días; excluye cabeceras, índices adicionales y reintentos. Incluye solo Firestore Standard. Las marcas de borrado son escrituras. La prueba del emulador comprueba comportamiento y no mide facturación. El límite publicado por documento es 1 MiB. [Cuotas](https://firebase.google.com/docs/firestore/quotas) · [Facturación](https://firebase.google.com/docs/firestore/pricing)

| Usuarios activos diarios | Lecturas/día | Escrituras/día | Eliminaciones/día | Almacén estimado | Egreso/30 días | Coste ilustrativo / 30 días |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 10 | 200 | 50 | 10 | 0,00086 GiB | 0,0086 GiB | US$0 |
| 100 | 2.000 | 500 | 100 | 0,0086 GiB | 0,086 GiB | US$0 |
| 1.000 | 20.000 | 5.000 | 1.000 | 0,086 GiB | 0,86 GiB | US$0 |
| 10.000 | 200.000 | 50.000 | 10.000 | 0,86 GiB | 8,58 GiB | US$2,16 con facturación hipotética |

Cuota Free por proyecto para una base: 50.000 lecturas, 20.000 escrituras y 20.000 eliminaciones al día, 1 GiB de almacenamiento y 10 GiB de egreso por mes. En el caso de 10.000, el cálculo aplica a excedentes diarios de 150.000 lecturas y 30.000 escrituras por 30 días, a US$0,03 y US$0,09 por 100.000 operaciones en us-central1. Los costes reales pueden variar según región, tamaño de índices, reconexiones, operaciones por reglas y tráfico. En Free, no asumir capacidad por encima de cuota ni habilitar facturación. [Tarifa ilustrativa regional](https://firebase.google.com/docs/firestore/standard-edition)

## Ejecución local y pasos pendientes para producción

1. Con Java 21 y Firebase CLI, ejecutar `firebase emulators:start --only auth,firestore --project demo-ecoruta-13b --config firebase.sync-emulator.json`. En otro terminal usar `VITE_ECORUTA_SYNC_EMULATOR=true npm run dev -- --host 127.0.0.1`. Abrir el URL en un perfil limpio. Crear una cuenta sintética y verificarla con el enlace del emulador. Para las reglas reales en local, ejecutar `VITE_ECORUTA_SYNC_EMULATOR=true ECORUTA_TEST_SYNC_EMULATOR=1 npm test -- src/services/sync/firestoreSync.emulator.test.ts`.
2. **Producción, pendiente de autorización.** Cerrar 13C en emulador, incorporar recuperación de otros clientes, resolver exclusión durante borrado de una cuenta, medir consumo y aprobar gancho de privacidad, región y categorías. Habilitar solo entonces Firestore Standard con plan aprobado, reglas ensayadas, límites y monitoreo. No usar el archivo del emulador como configuración de despliegue. Preparar un adaptador explícito de producción separado del guardado local.
3. **Prueba real entre dispositivos, posterior.** Usar dos instalaciones aisladas y una cuenta de prueba verificada, habilitar la categoría con consentimiento, copiar una meta y un alias, probar envío y recepción incremental, edición concurrente sin red, cambio de sesión, conflicto visible, revocación y borrado verificado en los dos clientes y en Firestore. Registrar solicitudes, datos por categoría y consumo antes de habilitar otra cuenta.

## Fase 13B · Aprobación física

El usuario confirmó 56/56 comprobaciones de EcoRuta 0.7.0 build 31 en su iPhone 15 Pro Max, con 0 fallidas y 0 no aplicables. Datos 7/7, estado de sincronización desactivada 7/7, favoritos locales 9/9, metas 8/8, cuenta y privacidad 6/6, diseño y accesibilidad 7/7 y navegación 12/12. Se cierra el piloto de emulador con regresión física aprobada. La sincronización real entre dispositivos queda pendiente.

Para ejecutar las pruebas de este piloto con las reglas vigentes de 13D, iniciar también `npm start --prefix firebase/sync-admin` y abrir Vite en el puerto 4191. Véase [Fase 13D](SYNC_13D.md).
