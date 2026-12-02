# Eco IA · acciones inteligentes (12C)

## Auditoría y arquitectura

El Worker actual usa Firebase con correo verificado, CORS exacto y un Durable Object con 6 solicitudes por minuto y 40 al día. La versión pública previa a 12C es `dc55c8da-1668-4c62-8275-f98b37f7616f`. El modelo Llama 3.3 70B FP8 Fast usa JSON Mode. La propuesta se define como datos JSON y el código de EcoRuta conserva el control de cada operación. Una inferencia por turno, 420 tokens de salida y un máximo de seis turnos recientes de contexto solo con la preferencia activada.

`POST /v3/chat` recibe `{message, context?}` y devuelve `{answer:{reply,intent,destinationQuery,requiresMapConfirmation,action}}`. `action` es nulo o una sola propuesta del catálogo. No se añaden campos al contrato de `/v1/chat` o `/v2/chat`, usados por la build 22. El modelo no recibe herramientas de ejecución. Worker y cliente verifican la forma, el enum y las restricciones semánticas. Los valores desconocidos o inválidos se rechazan. No se aceptan URLs, comandos, SQL, coordenadas, identificadores de registros o herramientas del modelo. Las operaciones se ejecutan tras gestos del usuario. Los resultados de acciones se quedan en el dispositivo y no se incorporan al contexto del chat. Durante la navegación, la app sigue usando solo sus propios controles de inicio y finalización.

| Acción | Parámetros | Fuente y control |
| --- | --- | --- |
| `places` | Categoría verificada, zona, 1–5 lugares | Confirmar una consulta Geoapify Places. La ubicación es opcional y se usa localmente para distancia en línea recta. |
| `route` | Destino y origen público opcional | Elegir resultados verificados y confirmar cálculo. Alternativa GPS explícita. Hasta dos geocodificaciones y dos rutas por comparación inicial. |
| `itinerary` | Categoría, zona, 2–4 lugares | Una búsqueda. Elegir y ordenar paradas. Confirmar hasta tres tramos y dos modalidades por tramo. Mapa de paradas bajo demanda. Abrir un tramo en el planificador conserva las alternativas calculadas. |
| `weather` | Lima Centro, Miraflores o Barranco | Confirmar consulta. Reutiliza el componente, caché, atribución y avisos del Worker ambiental. |
| `screen` | Favoritos, Colecciones, Informe mensual, Estudio creativo o Capas ciclistas | Navegación tras pulsar el botón. Las capas reutilizan archivos OSM, fecha, límites de cobertura y atribución existentes. PDF y PNG se generan en el dispositivo. |
| `save` | Lugar público | Elegir resultado y confirmar. SQLite o IndexedDB con clave de deduplicación. |
| `collection` | Nombre de 2–45 caracteres | Confirmar creación. Preferencias locales con rechazo de nombres duplicados. Límite de 50 colecciones en esta acción. |
| `addToCollection` | Lugar público | Elegir resultado y colección local, y confirmar. En caso de que la colección deje de existir entre escrituras, puede quedar el favorito creado para el usuario. |
| `impact`, `goals` | Semana, mes o año | Consulta local. Usa Impacto, recorridos reales y progreso existente. No hay envío de resultados ni registros al modelo. |
| `goal` | Semana, mes o año, 0,10–1.000 km | Confirmar una meta nueva. Valida límites y no sustituye una meta existente. |

Zonas de descubrimiento: búsqueda alrededor de puntos públicos y filtrado por distrito cuando el proveedor incluye Miraflores o Barranco. Los resultados pueden ser parciales. Lima usa el área general existente. Sin fotos, valoraciones, tráfico o datos no disponibles. Los itinerarios son planificación por tramos. El mapa de paradas usa teselas a demanda y no genera rutas. Un cálculo fallido se reintenta mediante un botón del usuario y se mantiene el límite por ejecución.

## Cuotas y costes

- Workers AI Free publica 10.000 neuronas por día, compartidas por cuenta. El prompt de acciones eleva los tokens de entrada respecto de v2. No hay mediciones de inferencia v3 en el servicio real. Los parámetros, resultados de servicios, estadísticas y archivos exportados no se devuelven al modelo. La cancelación del cliente no garantiza detención remota. No se cambió el presupuesto global. [Tarifas de Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/).
- Geoapify publica 3.000 créditos/día y hasta cinco solicitudes por segundo en Free. Solicitudes simples suelen costar un crédito. Reusar caché, limitar tramos y confirmar cada comparación reduce el uso. Para cuatro paradas, una búsqueda y hasta seis rutas, sin contar teselas opcionales. [Tarifas de Geoapify](https://www.geoapify.com/pricing/).
- Clima reutiliza el Worker ambiental y su caché. Las consultas locales de impacto, metas y colecciones consumen cero inferencias adicionales.

## Despliegue pendiente y reversión

Primero confirmar la versión activa mediante Wrangler. La prueba local de empaquetado utiliza `wrangler deploy --dry-run`. Tras autorización específica, desplegar exclusivamente `ecoruta-eco-ai` con el mismo modelo, CORS, binding y rate limiter. Verificar `/health`, rechazos y una muestra limitada en los tres endpoints, incluido un cliente build 22 y las acciones de build 23. Validar en vivo que JSON Mode devuelve el catálogo esperado. Si hay regresión, revertir la versión a `dc55c8da-1668-4c62-8275-f98b37f7616f` mediante Wrangler y mantener la build 22 mientras se corrige. [JSON Mode de Workers AI](https://developers.cloudflare.com/workers-ai/features/json-mode/).

La build 23 se preparó con `VITE_ECO_AI_ACTIONS=true`. El valor predeterminado se mantiene en falso, de modo que las compilaciones normales sin el Worker nuevo sigan en v1/v2. No se autorizó instalar la build 23 con v3 antes de validar el despliegue.

## Publicación controlada de /v3/chat · 25 de noviembre de 2026

- Eco IA público: https://ecoruta-eco-ai.rmsk563.workers.dev. Versión activa `3a5794de-2fd0-43de-87b8-14dcd1c779a7`, con 100 % del tráfico. Reversión a `dc55c8da-1668-4c62-8275-f98b37f7616f` mediante `wrangler rollback <version-id> --config workers/eco-ai/wrangler.jsonc`. Tras revertir, comprobar `/health` y los contratos v1 y v2.
- El titular confirmó Workers Free en el panel. Se verificaron las mismas variables, los bindings AI y RATE_LIMITER, la migración existente y el OAuth limitado. No se configuraron gastos ni cambios de cuenta.
- Diez comprobaciones públicas sin inferencia aprobadas. Salud 200. v1, v2 y v3 sin token y v3 con token inválido 401. Preflight válido 204 para Capacitor, localhost y Pages. Origen no permitido 403. Cuerpo mayor de 8192 bytes 413. Las respuestas comprobadas de salud, autenticación y tamaño conservan `no-store`.
- La revisión de código comprobó que el Worker no escribe mensajes, tokens ni parámetros personales en logs. No se inspeccionaron logs de tráfico autenticado ni se registraron cuerpos. El Worker meteorológico conserva su configuración.
- El diagnóstico autenticado desde Chrome habitual está pendiente. Se preparó un máximo de ocho inferencias repartidas en dos bloques con 65 segundos de pausa. No ejecuta acciones ni consulta Geoapify o el clima. Permanece excluido de Git y de web/iOS. Retirarlo cuando se reciba el informe.

## Diagnóstico autenticado y corrección de estadísticas · 27 de noviembre de 2026

El propietario reportó 9 de 10 comprobaciones aprobadas desde Chrome habitual. Las ocho inferencias respondieron HTTP 200, con promedio de 3.512 ms. Los dos rechazos no invocaron el modelo. El lote no ejecutó las acciones ni hizo llamadas adicionales a Geoapify o al Worker ambiental. El contrato no expone tokens ni neuronas.

| Comprobación | HTTP | Latencia | Resultado |
| --- | ---: | ---: | --- |
| Contexto con rol privilegiado | 400 | 576 ms | Rechazo esperado |
| Mensaje de 801 caracteres | 400 | 165 ms | Rechazo esperado |
| Parques de Miraflores | 200 | 3.706 ms | places |
| Caminata y bicicleta | 200 | 3.973 ms | route |
| Tres paradas en Barranco | 200 | 6.288 ms | itinerary |
| Clima en Barranco | 200 | 2.637 ms | weather |
| Guardar lugar | 200 | 3.782 ms | save |
| Meta semanal | 200 | 2.079 ms | goal |
| Estadística local | 200 | 3.478 ms | Falló. Devolvió screen |
| Build 22 con contexto | 200 | 2.150 ms | v2 compatible |

Consulta exacta: «Muestra mi distancia recorrida esta semana utilizando mis estadísticas personales.» El resultado correcto es `{"kind":"impact","period":"week"}`. El diagnóstico solo exportó el tipo `screen`, así que se desconoce qué pantalla eligió Llama. El esquema permitía propuestas válidas de ambos tipos y el prompt enumeraba campos sin una regla clara para distinguir una cifra de actividad de una orden de abrir una pantalla. El validador comprobaba la forma de la acción, sin contrastarla con la intención del mensaje. El criterio `impact/week` del diagnóstico se conserva.

La corrección local separa consultas explícitas de actividad personal en periodos actuales de solicitudes de abrir pantallas, informes o PDF. Para esas consultas, el cliente obtiene la acción antes de pedir un token o contactar al Worker. Impacto calcula los valores con el repositorio del dispositivo. Se excluyen del contexto los turnos marcados como locales y las consultas reconocibles del historial previo. Consultas ambiguas o periodos no soportados no reciben una reinterpretación local. En v3, el Worker aplica la misma regla determinista para clientes directos y conserva autenticación, límites y contrato. El prompt mantiene una distinción explícita para el resto. v1/v2 mantienen su camino de inferencia y contrato.

### Cierre pendiente

1. Revisar el informe histórico y autorizar expresamente el despliegue de la corrección del Worker. No cambiar modelo, CORS, Firebase, migración, límites ni otros servicios. Confirmar el destino de reversión mediante Wrangler. La versión de referencia actual es `3a5794de-2fd0-43de-87b8-14dcd1c779a7`.
2. Tras publicar, preparar un diagnóstico de una sola comprobación autenticada con la consulta exacta. Debe recibir HTTP 200 y `impact/week` por la regla determinista, sin inferencia. Mantener el criterio original y el origen `http://localhost:4191`. En la app, comprobar la misma consulta sin solicitudes al Worker; esta parte está cubierta localmente por una prueba de integración.
3. Si se quiere contrastar en producción la orden explícita «Abre el informe mensual de mi actividad» con el nuevo prompt, solicitar antes autorización para una sola inferencia. No volver a ejecutar el lote de ocho.
4. Retirar la página y el módulo temporal, verificar su ausencia en Vite y en los artefactos de producción y presentar el informe para la decisión sobre la instalación.

### Despliegue de la corrección de estadística local

El 27 de noviembre de 2026 se desplegó únicamente `ecoruta-eco-ai`. Cloudflare confirmó el 100 % del tráfico en `b0b98dc1-f1d7-4696-a5a8-9069da4e7a82`. Reversión disponible a `3a5794de-2fd0-43de-87b8-14dcd1c779a7` mediante Wrangler. El Worker se publicó con la configuración existente. Salud devolvió 200, v1/v2/v3 sin token devolvieron 401 y la preconsulta CORS para localhost:4191 devolvió 204.

Las 25 pruebas del Worker aprobaron antes de publicar. La regresión de la frase exacta en v3 verifica que la acción es `impact/week` y que el binding AI no recibe llamadas. El diagnóstico de ocho consultas se reemplazó en Vite por una única comprobación autenticada de la frase exacta, sin datos de actividad o contexto. Pendiente el resultado del Chrome habitual del propietario y retirar la página temporal después de comprobarlo. Build 23 sin instalar.

### Cierre técnico del diagnóstico

El propietario confirmó que la comprobación puntual autenticada de «Estadística local» apareció como **APROBADO** en Chrome. No se conservó el informe. Se registra como confirmación del propietario sin atribuir códigos HTTP, latencia ni registros técnicos a esa ejecución. Las pruebas automatizadas verifican `impact/week` y cero llamadas al modelo para la frase exacta en v3. No se repitió el lote de ocho inferencias.

El diagnóstico temporal se retiró. Ambas rutas devuelven 404 a solicitudes directas de archivos en Vite. Se verificó su ausencia de las builds web estándar y Pages, los recursos de Capacitor y el paquete iOS firmado. El JavaScript de Eco IA en el paquete iOS coincide con el de la build web corregida. TypeScript y 199 pruebas de aplicación y 25 del Worker aprobaron en esta revisión.
