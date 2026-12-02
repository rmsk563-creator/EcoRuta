# Fase 13C · Sincronización entre instalaciones

El piloto funciona exclusivamente en desarrollo con Firebase Auth y Firestore Emulator Suite, proyecto `demo-ecoruta-13b`, cuentas sintéticas y la configuración de [13B](SYNC_13B.md). Producción solo muestra el estado desactivado. SQLite e IndexedDB conservan los registros locales. La cola, los cursores, el consentimiento y las versiones del piloto se guardan por UID en el dispositivo. Cambiar de cuenta invalida la pasada en curso. Una escritura ya confirmada por Firestore permanece hasta que se solicite su retirada.

## Copias, versiones y recuperación

- El centro de sincronización muestra categorías autorizadas, última pasada, pendientes, versiones en conflicto y opciones manuales de sincronización y borrado remoto. Iniciar sesión o habilitar una categoría requiere una selección explícita antes de enviar datos del dispositivo.
- Los favoritos solo envían un alias manual. El segundo dispositivo puede vincularlo con un favorito que ya conoce o buscar el lugar manualmente. El alias, por sí solo, carece de ubicación verificable. Las metas tienen identidad por período, fecha, tipo y modalidad. Recuperar una meta requiere confirmación y evita reemplazar una meta local incompatible.
- La descarga incremental usa el tiempo del servidor y el ID documental como cursor, en páginas de hasta 50. Cada operación conserva su ID para reintentos. La transacción compara revisiones y conserva las marcas de eliminación. La interfaz permite elegir la versión de la copia sincronizada. El original local se conserva y las revisiones antiguas no sustituyen revisiones recientes.
- La cola persiste sin Internet. Al reabrir, se puede reanudar manualmente; la reconexión también permite completar una pasada activa. Los borradores de una generación revocada requieren revisión explícita antes de seguir usando la nueva generación.

## Borrado remoto

El documento de coordinación por UID bloquea escrituras a favoritos y metas mediante reglas de Firestore y revoca la generación anterior. Tras borrar por lotes, el cliente comprueba que las colecciones estén vacías antes de reabrir. Una interrupción deja el bloqueo activo para reanudar la operación. La eliminación de cuenta exige reautenticación y conserva una marca cerrada sin contenido de favoritos o metas. El path de esa marca contiene el UID y conserva fase y generación.

Antes de producción, la comprobación de vaciado y la finalización deben delegarse a un proceso confiable con Admin SDK. Las reglas pueden hacer cumplir el bloqueo y las generaciones, pero no pueden contar las subcolecciones para demostrar que el propietario autenticado no adelantó el cierre mediante el SDK. Evaluar función HTTPS administrada o servicio dedicado, permisos IAM restringidos, reintentos idempotentes, revocación de sesión y política de retención de la marca de cierre. Verificar costes, facturación y protección contra abuso antes de activar cualquiera de esas opciones. También quedan pendientes pruebas con dos dispositivos físicos, reglas de la instancia elegida, métricas reales, políticas de privacidad y retención, y la migración voluntaria de datos compartidos. [Reglas](https://firebase.google.com/docs/firestore/security/rules-conditions) · [Transacciones](https://firebase.google.com/docs/firestore/manage-data/transactions) · [Cursores](https://firebase.google.com/docs/firestore/query-data/query-cursors)

## Categorías posteriores

| Categoría | Requisito antes de incluirla |
| --- | --- |
| Colecciones | Consentimiento propio y propiedad explícita. Sincronizar relaciones solo entre alias admitidos y probar borrado en cascada. |
| Preferencias visuales | Opt-in por cuenta, sin desplazar preferencias de la instalación antes de confirmación. Bajo volumen. |
| Personalización | Opt-in granular. Excluir Casa, Trabajo y Universidad, y separar ajustes de movilidad de datos sensibles. |
| Historial | Opt-in explícito, revisión de ubicación y retención, IDs de sesiones estables y medición del volumen. Excluir trazados detallados por defecto. |
| Estadísticas, niveles y logros | Derivar de eventos válidos deduplicados. Evitar subir totales o XP como fuente independiente. |
| Conversaciones de Eco IA | Permanecen locales. |

## Estimación económica

Supuesto por persona activa y día: 40 lecturas, 10 escrituras y 1 eliminación física, incluyendo margen para lecturas de control, transacciones, conflictos y reintentos. 60 documentos de 1,5 KiB por persona. Una recuperación adicional desde otra instalación se estima en 68 lecturas. Egreso aproximado para 30 días, sin cabeceras. Las reglas, listeners futuros e índices pueden añadir lecturas facturables. El emulador comprueba comportamiento, no costes.

| Personas activas | Lecturas/día | Escrituras/día | Borrados/día | Almacén (GiB) | Egreso/mes (GiB) |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 10 | 400 | 100 | 10 | 0,00086 | 0,017 |
| 100 | 4.000 | 1.000 | 100 | 0,0086 | 0,172 |
| 1.000 | 40.000 | 10.000 | 1.000 | 0,086 | 1,72 |
| 10.000 | 400.000 | 100.000 | 10.000 | 0,86 | 17,17 |

Cuota publicada para la base apta: 50.000 lecturas, 20.000 escrituras y 20.000 borrados al día, 1 GiB almacenado y 10 GiB de egreso mensual. En el escenario de 10.000 personas, tomando como ejemplo Standard en us-central1, las operaciones sobre la cuota costarían aproximadamente US$5,31 por 30 días, más el precio del egreso excedente. Un cierre masivo o recuperaciones simultáneas pueden superar el modelo. No se habilitó facturación. [Precios y facturación](https://firebase.google.com/docs/firestore/pricing)

## Fase 13C · Aprobación física

El usuario confirmó 60/60 comprobaciones en EcoRuta 0.7.0 build 32 sobre iPhone 15 Pro Max, con 0 fallidas y 0 no aplicables. Conservación 7/7, centro de sincronización 8/8, favoritos y colecciones 9/9, metas y estadísticas 8/8, seguridad y privacidad 8/8, diseño y accesibilidad 7/7, navegación y Eco IA 13/13. Se cierra con validación técnica en el emulador y regresión física aprobada. La sincronización real entre dispositivos sigue pendiente.
