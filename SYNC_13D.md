# Fase 13D · Seguridad de cuenta y sincronización

## Ciclo de borrado verificado

Una transacción del propietario verificado cambia el estado remoto de activo a borrado o cierre, e incrementa la generación. Las reglas rechazan escrituras de datos mientras dura el bloqueo. Solo el servidor puede eliminar documentos, reabrir la sincronización o cerrar la marca. El cliente entrega únicamente la generación y la fase; el servidor obtiene el UID del token Firebase que verifica con comprobación de revocación. El cierre exige una autenticación de los últimos cinco minutos. El servicio valida el tamaño y formato de la solicitud y no registra tokens ni contenido.

El servidor elimina hasta 50 documentos de cada categoría por transacción. Cada transacción comprueba la generación y la fase. Comprueba ambas colecciones vacías y actualiza la fase dentro de la misma transacción. Ante un fallo, la cuenta permanece bloqueada hasta que se reanude. Un reintento de una generación ya completada no vuelve a borrar. Un cierre terminado conserva la marca mínima que impide que tokens previos vuelvan a crear datos. Definir su eventual retirada tras revocar sesiones y verificar que el UID ya no puede escribir. El adaptador probado tiene puerto local 8481 y destinos de emulador fijos. Ejecutar el comando del emulador de 13B y, aparte, `npm ci --prefix firebase/sync-admin` y `npm start --prefix firebase/sync-admin`. El servicio no se incluye en el binario ni en el build web.

La aplicación confirma la eliminación, reautentica y exige borrado remoto confirmado antes de pedir a Firebase Auth que elimine la cuenta del piloto. Si falla Auth tras el cierre remoto, la cuenta puede volver a reautenticarse y repetir el cierre. La limpieza local solo afecta avatar, chats, personalización y metadatos de sincronización de ese UID. Favoritos, colecciones, metas y viajes compartidos de la instalación se conservan, igual que los datos de otras cuentas. Las copias en otros dispositivos, archivos exportados y datos guardados fuera de EcoRuta requieren tratamiento independiente. El estado de consentimiento es local y por categoría. Retirarlo detiene nuevos envíos de esa instalación; no revoca otras instalaciones ni borra automáticamente documentos remotos.

Las reglas limitan el acceso a la cuenta autenticada con correo verificado, las colecciones, los formatos, el tamaño de campos, los cambios de versión y las consultas. Las transacciones de escritura verifican operación, generación y versión; el servidor solo elimina rutas conocidas. Un propietario con un token válido puede crear nuevos datos propios al reabrir voluntariamente la sincronización. La versión y el ID de operación evitan que la cola reaplique una revisión anterior. Para producción, hace falta limitar cuotas de documentos y solicitudes de escritura a nivel de servidor si se quiere imponer un techo de gasto efectivo. Las reglas de esquema y la cola del cliente no imponen ese techo.

## Alternativas de alojamiento

| Opción | Seguridad y operación | Facturación y límites |
| --- | --- | --- |
| Cloud Functions for Firebase | Recomendada. Identidad de servicio administrada, Admin SDK, revocación y transacciones cercanas a Firestore. Añadir control de tráfico y encargarse de eliminaciones de Auth ajenas al flujo de la aplicación. | Blaze para desplegar. Franquicias y posibles cargos por cómputo, red, almacenamiento de artefactos y Firestore. |
| Cloud Run | Mismo núcleo transaccional empaquetado en contenedor. IAM administrado y control de concurrencia. Requiere publicar y mantener imagen y servicio. | Requiere cuenta de facturación. Cuota gratuita sujeta a región y configuración. |
| Cloudflare Workers | Podría validar Auth y App Check y coordinar REST de Firestore, pero requiere acceso administrativo a Google Cloud y gestión segura de identidad, revocación y reintentos. No compartir credenciales ni infraestructura de Eco IA. | Free publica 100.000 solicitudes diarias y límites de CPU. Firestore sigue sujeto a su propio plan. |
| Servicio propio | Posible con una identidad de servicio de privilegios mínimos, HTTPS, monitorización, parches y un responsable de operación. | Coste y disponibilidad dependen del alojamiento. El servidor loopback es solo una prueba local. |

[Firebase Pricing](https://firebase.google.com/pricing) · [Límites de Workers](https://developers.cloudflare.com/workers/platform/limits/) · [App Check](https://firebase.google.com/docs/app-check)

## Preparación de producción y reversión

1. Usar primero un proyecto Firebase de ensayo separado y datos sintéticos. Para el servicio real, confirmar identidad compartida con el Firebase Auth existente de EcoRuta antes de crear Firestore. Elegir y medir una región de Sudamérica cercana a Lima que admita el backend elegido, por ejemplo São Paulo, considerando latencia, precios, residencia y elección permanente de región.
2. Publicar primero reglas restrictivas y probarlas con clientes antiguos, cuentas revocadas, confirmaciones y recuperación. La consulta incremental ordena por `updatedAt` ascendente y `__name__` ascendente bajo cada subcolección, con índice ascendente automático. Comprobar los índices en ensayo antes de producción. La lista de colecciones queda limitada a favoritos mediante alias y metas. Los alias se vinculan manualmente; nunca reconstruyen direcciones o coordenadas.
3. Usar cuentas de servicio administradas y permisos mínimos. Verificar proyecto, correo y vigencia; para cerrar, exigir reautenticación y revocación. Incorporar limpieza idempotente para eliminaciones realizadas fuera del cliente nuevo, incluidas builds antiguas, soporte o consola. Documentar retención y eliminación de marcas. Para Android, preparar igualmente una página pública que permita solicitar borrado; Apple exige poder iniciarlo en la app. [Apple](https://developer.apple.com/go/?id=ar-ad-support) · [Google Play](https://support.google.com/googleplay/android-developer/answer/13327111)
4. Evaluar App Check primero en modo de observación: App Attest en iOS con integración nativa para Capacitor, Play Integrity en Android y reCAPTCHA Enterprise en web. Verificar atestación de todos los clientes admitidos y del endpoint propio antes de aplicar enforcement. Las cuotas varían por proveedor. App Check complementa la autenticación. [App Check](https://firebase.google.com/docs/app-check)
5. Preparar un piloto por lista de UID, con consentimiento por categoría y copias locales. Objetivo operativo inicial: 10 cuentas, máximo 200 elementos sincronizados por cuenta, lotes de 50, límite de pasadas por UID en servidor y tope global de operaciones antes de habilitar escrituras. Las alertas presupuestarias sirven para avisar; no bloquean cargos. Medir lecturas, escrituras, borrados, errores y tiempos de recuperación con contadores sin contenido privado. Aplicar límites también a recuperaciones y llamadas inválidas.
6. Ante fallo, desactivar las pasadas en clientes y bloquear nuevas escrituras con reglas de emergencia. Mantener el camino autenticado de eliminación bajo control. Revertir el binario/servidor sin relajar reglas ni volver a una versión que permitía reabrir desde el cliente. Mantener y reconciliar generaciones bloqueadas antes de volver a habilitar el piloto.

## Modelo de coste

Supuestos de 13C: 40 lecturas, 10 escrituras, 1 borrado por persona activa y día, 60 documentos de 1,5 KiB y 30 días. Añadimos un cierre diario por cada 100 usuarios activos, redondeando a uno mínimo, con 60 borrados adicionales, 70 lecturas (margen sobre documentos leídos y control), dos escrituras de estado y una invocación por cierre. La recuperación inicial estima 68 lecturas adicionales por instalación. Transacciones reintentadas, índices, almacenamiento de metadatos y red real requieren medición posterior.

| Usuarios activos | Lecturas/día | Escrituras/día | Borrados/día | Almacén GiB | Tráfico GiB/mes | Cierres/día |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 10 | 470 | 102 | 70 | 0,00086 | 0,02 | 1 |
| 100 | 4.070 | 1.002 | 160 | 0,0086 | 0,17 | 1 |
| 1.000 | 40.700 | 10.020 | 1.600 | 0,086 | 1,75 | 10 |
| 10.000 | 407.000 | 100.200 | 16.000 | 0,86 | 17,47 | 100 |

La cuota publicada para la base apta es 50.000 lecturas, 20.000 escrituras, 20.000 borrados diarios, 1 GiB almacenado y 10 GiB de egreso mensual. Usando tarifas de referencia Standard de us-central1, 10.000 activos representan aproximadamente US$5,38 al mes en operaciones excedentes. Egreso, cómputo, artefactos, logs y transferencias se cobran por separado según el servicio y la región. No se midieron costes reales ni se habilitó facturación. [Precios Firestore](https://firebase.google.com/docs/firestore/pricing)

## Piloto físico propuesto · Pendiente de autorización

1. Preparar un perfil de Chrome separado y una build de pruebas. Usar la misma cuenta secundaria verificada en iPhone y Mac. Confirmar primero que la sincronización está desactivada y revisar el consentimiento categoría por categoría.
2. Enviar un alias y una meta sintéticos desde iPhone, recuperarlos en Chrome y vincular manualmente el alias. Crear o editar en Chrome y recuperar el cambio en iPhone. Volver a sincronizar y reabrir para comprobar que no se duplican.
3. Desconectar iPhone, editar el mismo elemento desde ambos clientes, reconectar y revisar el conflicto. Repetir con edición frente a eliminación y verificar el resultado elegido.
4. Retirar una categoría y comprobar que los cambios pendientes dejan de salir del dispositivo; borrar la copia remota y verificar que el cliente atrasado no restaure información. Confirmar durante un borrado que la fase permanece bloqueada.
5. Reautenticar y eliminar únicamente la cuenta secundaria. Confirmar que no se puede iniciar sesión con ella, que el servidor verificó ambas colecciones vacías y que los datos compartidos y de otras cuentas siguen disponibles.

El piloto real, la activación de Firestore, el backend público y cualquier cambio de facturación requieren autorización separada.

## Evidencia técnica

- 245 pruebas de aplicación, incluidas dos de integración de sincronización con Firebase Emulator Suite, 28 del Worker y cuatro grupos Swift. Pasaron TypeScript, build web, Capacitor y compilación firmada iOS.
- Dos clientes sintéticos con el mismo UID probaron recepción en ambas direcciones, conflicto de edición contra eliminación, interrupción tras el bloqueo y reanudación. Durante el bloqueo se rechazaron escrituras con ambas generaciones, reapertura directa y eliminación física por SDK cliente. Dos solicitudes concurrentes de limpieza no duplicaron borrados. La repetición de la solicitud completada conservó los datos de la nueva generación.
- Se rechazaron ausencia de token, token inválido e intento de declarar otro UID en el cuerpo. Se comprobó aislamiento con otra cuenta, reautenticación incorrecta, baja de cuenta sintética y preservación del bloqueo tras la baja. El servidor verifica revocación con Admin SDK; la expiración y revocación con tokens firmados de producción, el tráfico bajo carga y el flujo real entre iPhone y Chrome quedan pendientes de ensayo.
- Se comprobó la ausencia del código de sincronización del piloto en los artefactos web e iOS, y la build 33 se actualizó por CoreDevice `localNetwork` sobre la 32. CoreDevice confirmó versión y apertura. La revisión física de interfaz, sesión, datos y navegación queda pendiente.

## Fase 13D · Cierre para EcoRuta 1.0

El usuario confirmó 65/65 comprobaciones físicas de la build 33 en iPhone 15 Pro Max, con 0 fallidas y 0 no aplicables. Conservación 7/7, cuenta y seguridad 8/8, sincronización 8/8, funcionamiento local y sin Internet 12/12, privacidad y eliminación 10/10, diseño y accesibilidad 7/7 y navegación y Eco IA 13/13. Acumulado de la Fase 13: 242/242.

Decisión aprobada: Firebase Spark y sincronización de producción desactivada. La Fase 13 se cierra para el alcance de EcoRuta 1.0. El piloto, sus reglas, pruebas y documentación se conservan. La activación y validación real entre dispositivos quedan aplazadas. La baja de Firebase Auth mantiene el flujo de confirmación y reautenticación, limpia los datos locales asociados al UID en esta instalación y conserva los datos compartidos y las copias externas. No se habilitan Firestore, Blaze ni Cloud Functions.
