# Fase 13A · Cuenta y privacidad

Build 30. Firebase Authentication conserva nombre, correo, verificación y sesión. Perfil de movilidad, historial de Eco IA y avatar se aíslan por UID en este dispositivo. El avatar se recorta, reduce y vuelve a codificar como JPEG sin metadatos originales. El nombre se actualiza en Firebase. La contraseña y el cambio de correo requieren reautenticación. El nuevo correo se aplica cuando la persona usa el enlace de verificación. El usuario puede actualizar el estado al regresar. El flujo existente de recuperación sigue disponible.

La exportación personal genera un JSON separado de la copia de actividad importable. Incluye identidad de Firebase, sin contraseñas ni tokens. Foto, chats persistidos y perfil de movilidad son optativos. El otro bloque optativo incluye la actividad y preferencias compartidas de la instalación. Las conversaciones temporales no se exportan. La eliminación requiere escribir ELIMINAR y confirmar con contraseña. Una vez confirmada por Firebase, se retiran el avatar, chats guardados y perfil de movilidad de ese UID local. Si falla esa limpieza, la interfaz informa por separado y ofrece reintentar. Se conservan los registros compartidos de la instalación, las copias ya exportadas, correos ya entregados y datos en otros dispositivos. Los proveedores pueden retener registros de seguridad u operativos conforme a sus políticas. EcoRuta no confirma ni ejecuta la eliminación de esos registros.

Los repositorios existentes siguen usando SQLite nativo e IndexedDB web. Las preferencias de Capacitor permanecen locales. Favoritos, recorridos, estadísticas, metas, logros, colecciones y preferencias no tienen propietario Firebase en la versión vigente. Cambiar de cuenta no los mueve, duplica ni elimina. Cerrar sesión conserva también los datos aislados. La exportación normal de Ajustes y las opciones de datos del dispositivo siguen disponibles. [Gestión de usuarios de Firebase](https://firebase.google.com/docs/auth/web/manage-users) · [Eliminación de cuenta para App Review](https://developer.apple.com/help/app-review/guideline-reference/5-1-1-account-deletion/)

Apple exige iniciar la eliminación dentro de la app si permite crear cuenta. El acceso está en Perfil → Privacidad y datos. La reautenticación cumple la confirmación de identidad y la operación elimina la cuenta en vez de desactivarla. Verificar los enlaces de soporte, el texto de política de privacidad y la retención real de proveedores antes de enviar a revisión. La aceptación por Apple no se ha probado.

## Propuesta de sincronización voluntaria · 13B y posteriores

Firestore Standard es viable como candidato. No está habilitado en producción. El primer piloto debe mantenerse en el emulador con proyectos demo y sin credenciales de administración en el cliente.

| Límite gratuito publicado | Firestore Standard |
| --- | ---: |
| Bases gratuitas por proyecto | 1 |
| Almacenamiento | 1 GiB |
| Lecturas | 50.000/día |
| Escrituras | 20.000/día |
| Eliminaciones | 20.000/día |
| Transferencia saliente | 10 GiB/mes |
| Tamaño máximo por documento | 1 MiB |

Las cuotas diarias se reinician cerca de la medianoche del Pacífico. TTL, copias administradas, restauración, clonación y recuperación puntual requieren facturación. Si se supera el tramo gratuito, lecturas, escrituras, eliminaciones, índices, almacenamiento y transferencia pueden generar cargos dependiendo de la región y el producto. Como referencia publicada para Standard en us-central1, US$0,03/100.000 lecturas, US$0,09/100.000 escrituras y US$0,01/100.000 eliminaciones. Elegir región y validar latencia en Lima y tratamiento de datos antes de crear la base. Caso orientativo: 100 personas con 20 lecturas y 5 escrituras al día serían 2.000 lecturas y 500 escrituras antes de reintentos, índices y reconciliación. Medir en el piloto y agregar límites. Toda facturación requiere autorización. [Cuotas](https://firebase.google.com/docs/firestore/quotas) · [Facturación](https://firebase.google.com/docs/firestore/pricing) · [Ejemplo regional](https://firebase.google.com/docs/firestore/standard-edition?hl=en)

1. **Consentimiento y migración.** Opción desactivada por defecto. Confirmación por categoría, con vista previa del número de registros y la sensibilidad de cada tipo. Las filas heredadas son del dispositivo y no se asignan automáticamente a la primera sesión Firebase. Importar las seleccionadas en lotes idempotentes con identificadores persistentes. Registrar su progreso local y permitir reanudar o cancelar. Comenzar con favoritos y metas; excluir conversaciones, coordenadas sensibles, fotos y trazas GPS hasta evaluar consentimiento y tamaño.
2. **Separación.** Emplear rutas explícitas `users/{uid}/favorites/{id}` y equivalentes para categorías aprobadas. Denegación por defecto. Exigir coincidencia de UID y, para sincronizar, correo verificado; imponer listas de campos, tipos, tamaños, versiones e inmutabilidad del propietario. Probar cuentas A y B, invitado, credencial revocada, sesiones concurrentes y consultas con paginación. No dar lectura global a usuarios autenticados. [Security Rules](https://firebase.google.com/docs/firestore/security/rules-conditions)
3. **Local primero.** SQLite/IndexedDB siguen siendo la fuente de la UI. Adaptador Firestore en carga diferida con caché remota en memoria, cola local durable y sincronización incremental de revisiones. UUID de operación para reintentos, servidor como referencia de versión, índices limitados y sin listeners de colecciones completas. En web, usar el SDK actual; en iOS/Android con Capacitor probar suspensión, conectividad, credenciales y cuota del WebView antes de decidir si hace falta adaptador nativo. [SDK multiplataforma](https://firebase.google.com/docs/firestore/quickstart)
4. **Conflictos.** Versiones por entidad y transacciones en línea. Un cambio sobre versión vieja devuelve conflicto en vez de sobrescribir silenciosamente. Unir por identificador en favoritos; mantener versiones para edición simultánea de notas. Usar marcas de borrado para evitar resurrección desde dispositivos desconectados. Recalcular estadísticas en el dispositivo desde actividades únicas. El registro de actividades completadas debe preservar sus identificadores y métricas originales. [Transacciones](https://firebase.google.com/docs/firestore/manage-data/transactions)
5. **Desactivar y eliminar.** Ofrecer detener sincronización conservando las copias locales y un flujo aparte para borrar la copia remota. Si hay datos remotos, exigir reautenticación, bloquear nuevas escrituras, borrar y verificar todos los documentos y subcolecciones, registrar el resultado y solo entonces eliminar Auth. Diseñar la recuperación ante interrupciones. Evaluar un backend de eliminación con privilegios mínimos si no se puede garantizar el flujo desde cliente con reglas y paginación. Limpiar cachés y cola tras cambio de cuenta. Eliminar Auth por sí solo no debe darse por suficiente una vez haya Firestore.
6. **Aceptación antes de producción.** Pruebas de reglas en emulador, migración con copias aisladas, dos dispositivos con cambios simultáneos, persistencia sin red, borrado y revocación, medición de límites y revisión de privacidad. Solicitar aprobación para 13B, región, categorías y cualquier servicio adicional.

### Cierre funcional 13A · build 30

El propietario confirmó **61/61 comprobaciones físicas** en iPhone 15 Pro Max: conservación 6/6, perfil 8/8, cuenta y seguridad 10/10, privacidad/exportación 8/8, eliminación de cuenta secundaria 10/10, diseño/accesibilidad 7/7 y regresión de navegación 12/12. Cero fallidas y cero no aplicables. Confirmó correo de verificación, contraseña y recuperación, cambio de correo, exportación JSON nativa, eliminación de cuenta secundaria, VoiceOver y navegación. La Fase 13A queda cerrada funcionalmente.

La propuesta 13B se concretó en un piloto de emulador. Ver SYNC_13B.md para reglas, proyección de datos, cola local, coste, restricciones de purga y autorización pendiente.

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
