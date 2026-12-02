# Eco IA 2.0 · Seguridad y estabilidad (12E)

## Auditoría y cambios locales

| Área | Hallazgo y cambio | Riesgo o verificación residual |
| --- | --- | --- |
| Firebase | JWKS oficial, RS256 y clave identificada, proyecto emisor, audiencia, sujeto, correo verificado y fechas. Se limitó el encabezado, se comprobaron fechas enteras y se acotó a 4 s la consulta de claves. Una indisponibilidad identificada de JWKS devuelve 503. | La verificación local de firma no comprueba revocación en tiempo real. Revisar una estrategia de revocación antes de ofrecer acciones sensibles en servidores. |
| Aislamiento | La clave del contador deriva del UID verificado. Contexto y perfiles están aislados por cuenta. La app omite turnos de acciones locales del contexto. | Parte del historial de movilidad preexistente pertenece al dispositivo y solo se utiliza con consentimiento del perfil. |
| Concurrencia | El contador por usuario aplica lectura, comprobación y escritura en la misma transacción del Durable Object. Se mantienen las ventanas fijas de 6/min y 40/día. El cliente mantiene bloqueo por solicitud. | Reintentos de otros clientes pueden consumir otra admisión. No existe deduplicación distribuida de mensajes de texto. |
| Contratos | v1, v2 y v3 mantienen forma y modelo. CORS sigue usando orígenes explícitos. Lectura acotada a 4/8 KiB. Contexto con cantidad, tamaño y roles limitados. | CORS controla navegadores y la autenticación sigue siendo necesaria para clientes directos. |
| Modelo | Acción v3 revalidada como datos de un catálogo cerrado. Comandos de app inequívocos se resuelven antes de pedir token, incluso sin red con sesión restaurada. | La inyección de texto puede afectar la calidad de una respuesta. La app no ejecuta salidas fuera del catálogo ni acciones sensibles sin confirmación. |
| Red y sesiones | Sin reintentos automáticos de inferencia. Los errores de cuota, autenticación, timeout y proveedor se distinguen. La acción local no depende del cupo remoto. | Cancelar en la app no demuestra que el proveedor haya detenido la inferencia. |
| GPS y voz | Se corrige una carrera de registro/limpieza del GPS del planificador y se detiene su observador al ocultar la app. La navegación activa tiene su adaptador y mantiene su frecuencia. Dictado y lectura conservan el ciclo de audio nativo. | Medir batería e interrupciones físicas antes de cerrar. El apagado de pantalla no habilita nuevas funciones en segundo plano. |

Los cambios no añaden permisos, logs sensibles, caché compartida de conversaciones ni herramientas ejecutables. Validación de correo y separación de cuentas siguen aplicando. El prototipo de presupuesto global no está conectado al handler, ni se añadió un binding o migración. Su simulación y limitaciones están en ECO_AI_COSTS.md.

## Despliegue y reversión propuestos

1. Obtener autorización específica y confirmar en Wrangler el plan, versión activa, bindings, límites y permisos. La última versión conocida antes de 12E es `b0b98dc1-f1d7-4696-a5a8-9069da4e7a82`.
2. Empaquetar y desplegar solamente Eco IA, sin presupuesto global. Comprobar salud, rechazos, CORS y sesiones restauradas. Verificar compatibilidad con v1/v2/v3. Cualquier inferencia real requiere aprobación separada.
3. Ante una regresión, revertir con `wrangler rollback <version-id> --config workers/eco-ai/wrangler.jsonc` al ID confirmado. El contador conserva formato y clave. Revisar salud y contratos de nuevo.
4. Probar en un entorno de desarrollo el binding y la política de presupuesto con un límite separado y con autorización previa. El despliegue del endurecimiento, la activación del presupuesto y la instalación de build 25 son decisiones independientes.

### Verificación de actualización local

Miniflare arrancó un Durable Object SQLite de prueba con el formato previo, sembró 4 solicitudes del minuto y 37 del día en la clave `counter`, cerró esa instancia y abrió el código empaquetado actual con el mismo almacenamiento. De ocho solicitudes concurrentes, se admitieron dos y quedó una del día para esa cuenta. Una cuenta distinta mantuvo 39 después de su primera admisión. No se leyó ni reinició ningún contador real. El binding y la migración existentes se cotejaron en modo de solo lectura.

### Despliegue controlado

El propietario confirmó Workers Free. Se publicó únicamente `ecoruta-eco-ai` y Cloudflare confirmó el 100 % del tráfico a `68fd0b6a-c0c4-4ae7-ad9f-b5c29fb420dc`. Regresar a `b0b98dc1-f1d7-4696-a5a8-9069da4e7a82` si hay una regresión. Se conservaron binding y migración existentes, sin presupuesto global ni nuevas dependencias públicas.

Pasaron 11 comprobaciones públicas sin inferencia: salud 200, tres POST sin token y un token inválido con 401, tres orígenes admitidos con 204, origen ajeno con 403 y exceso de tamaño de v1/v3 con 413. El código mantiene el contrato v1/v2/v3. El diagnóstico autenticado de esquema y acción determinista requiere la sesión del propietario y sigue pendiente. No se realizaron inferencias ni se accedió a contadores o logs privados. La build 25 sigue sin instalación. El paquete firmado incluye las acciones locales verificadas.

### Cierre de la verificación autenticada

El propietario ejecutó el diagnóstico en su Chrome habitual y entregó `invalidSchemaStatus: 400`, `localActionStatus: 200`, `impactWeek: true` y `passed: true`. El caso válido recorrió autenticación, contador y resolución determinista, sin inferencia ni acceso a estadísticas personales. Se retiró el diagnóstico. Vite devolvió 404 para sus dos archivos y se verificó su ausencia de web, Pages, recursos de Capacitor y paquete iOS. La versión `68fd0b6a-c0c4-4ae7-ad9f-b5c29fb420dc` conservó el 100 % del tráfico. Reversión disponible a `b0b98dc1-f1d7-4696-a5a8-9069da4e7a82`. El presupuesto global sigue desactivado.

El propietario aprobó 87/87 comprobaciones físicas de la build 25. No se modificó la versión pública ni se activó el presupuesto global. La calibración autorizada está detenida en la verificación de saldo, sin inferencias.

La calibración autorizada pasó la verificación de saldo del día y se coordina desde Chrome mediante Firebase en el origen local. El presupuesto global sigue desactivado. No se introdujeron cambios en el Worker público ni en Firebase.

La calibración autorizada de 12E concluyó con 8/8 comprobaciones aprobadas según el informe del propietario. Hubo siete HTTP 200 y un aborto en Chrome. El aborto solo mide la cancelación en cliente. Los datos de consumo son agregados de la cuenta. Se agotaron los ocho intentos autorizados. La propuesta de piloto en ECO_AI_COSTS.md sigue desactivada.
