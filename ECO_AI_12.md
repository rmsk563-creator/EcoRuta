# Eco IA 2.0 · Fase 12A

## Auditoría y contrato

El cliente utiliza Firebase Authentication y el Worker verifica el token y el correo. CORS conserva orígenes explícitos. El Durable Object identificado por hash del UID limita a seis solicitudes por minuto y cuarenta por día. Las respuestas llevan `Cache-Control: no-store`. Se conserva Llama 3.3 70B Instruct FP8 Fast y su máximo de 420 tokens de salida.

- `POST /v1/chat` conserva el cuerpo `{message}` y el sobre `{answer}` para la build 20 y anteriores.
- `POST /v2/chat` acepta `{message, context?}`. Admite hasta seis turnos `{role,content}` con roles `user` y `assistant`. Máximo de 800 caracteres para el mensaje actual, 1.200 bytes UTF-8 por turno, 2.400 bytes de contexto y 8.192 bytes de solicitud. Son límites en bytes y caracteres, independientes del conteo de tokens. El servidor valida antes de consumir inferencia.
- Ambas versiones conservan las propuestas estructuradas y abren Geoapify únicamente por confirmación del usuario. El modelo carece de herramientas para calcular rutas.
- El [modelo admite streaming de texto](https://developers.cloudflare.com/workers-ai/models/llama-3.3-70b-instruct-fp8-fast/), mientras que [JSON Mode](https://developers.cloudflare.com/workers-ai/features/json-mode/) entrega el objeto completo. La UI cancela la recepción y descarta la respuesta pendiente. El consumo de una inferencia ya iniciada puede continuar.

## Privacidad y almacenamiento

Historial y contexto se activan de forma independiente. El historial nuevo se guarda en SQLite o IndexedDB, por UID de Firebase. La actualización de SQLite añade una tabla y en web reutiliza el almacén de metadatos. Los chats quedan fuera de las copias generales y de Firebase. El historial anterior sin cuenta asignada solo se recupera a través de una transferencia explícita en ese dispositivo. El contenido que se escribió voluntariamente puede contener datos personales. EcoRuta envía el texto actual y, si hay consentimiento, hasta seis turnos recientes del chat abierto. El Worker evita incluir correo, GPS o actividad en el prompt y no registra conversaciones. Cloudflare indica retención limitada a la prestación de inferencia estándar, excepciones legales y de seguridad, conservación posible de metadatos operativos y exclusión de entrenamiento con el contenido. [Política de Workers AI](https://developers.cloudflare.com/workers-ai/platform/data-usage/).

## Consumo

Workers AI Free incluye 10.000 neuronas al día por cuenta y reinicio a las 00:00 UTC. La tarifa del modelo, si se contratara un plan que facture, equivale a US$0,293 por millón de tokens entrantes y US$2,253 por millón saliente. Factores publicados de 26.668 y 204.805 neuronas por millón, respectivamente. [Tarifas de Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/).

| Escenario ilustrativo, sin mediciones remotas de 12A | Entrada/salida en tokens | Neuronas |
| --- | ---: | ---: |
| Mensaje sin contexto | 400 / 120 | 35,2 |
| Contexto corto | 1.000 / 180 | 63,5 |
| Varios turnos o respuesta extensa | 2.200 / 420 | 144,7 |

| Usuarios diarios | 2 mensajes por usuario | 6 mensajes por usuario | 12 mensajes por usuario |
| --- | ---: | ---: | ---: |
| 10 | 1.270 | 3.810 | 7.620 |
| 100 | 12.700 | 38.100 | 76.200 |
| 1.000 | 127.000 | 381.000 | 762.000 |

La segunda tabla supone 63,5 neuronas por respuesta. Las cancelaciones y errores posteriores al inicio de una inferencia pueden consumir cuota. Medir ambos tras autorización junto con variantes de contexto. Propuesta operativa de arranque con alerta a 6.000 neuronas y presupuesto de 8.000, reservando margen para otros Workers. Requiere medir y decidir si se incorpora un límite global antes de una apertura amplia.

## Despliegue y reversión

Tras autorización explícita, confirmar la versión activa, ejecutar comprobaciones y publicar exclusivamente `ecoruta-eco-ai`. Comprobar `/health`, CORS, autenticación y cinco flujos reales, incluido un destino con varios turnos y la reproducción del flujo de la build 20. Documentar consumo y errores. Si hay regresiones, recuperar la versión activa anterior mediante el comando `wrangler rollback <version-id>` para el Worker de Eco IA, previa autorización para el despliegue necesario. Verificar `/v1/chat` después de la reversión. Si la build 21 está en uso, desactivar el contexto desde Historial y privacidad para volver a `/v1/chat`. [Reversión en Workers](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks/).

Versión de retorno identificada en Cloudflare mediante consulta de solo lectura de los despliegues de Eco IA. El más reciente por fecha corresponde a `43928347-8089-4eb8-96ae-758f9d82d667`. Confirmar el ID de nuevo inmediatamente antes de desplegar.

## Verificación y límites

TypeScript, 144 pruebas de aplicación, 22 pruebas del Worker, build web, build de GitHub Pages local y sincronización iOS aprobados. Las pruebas automatizadas sustituyen Firebase, Geoapify y Cloudflare cuando corresponde para comprobar el comportamiento de la aplicación y el contrato. Falta comprobar el servicio real con el contexto de 12A, medir su consumo y validar la actualización en el iPhone. El contexto se limita por tamaño UTF-8, sin depender de un tokenizador de terceros. No se mide consumo real ni se garantiza que abortar el cliente detenga la inferencia.

La build firmada de iOS se verificó con Xcode 27 y codesign. Identificador `com.ecoruta.app`, versión `0.7.0 (21)`. No instalada. Las capturas de antes y después son de Chrome con viewport emulado y acceso de invitado.

## Despliegue autorizado · 25 de noviembre de 2026

- El titular confirmó que Workers & Pages muestra Free. Wrangler verificó una cuenta y los permisos existentes `user:read`, `account:read`, `workers_scripts:write`, `ai:write` y `offline_access`.
- Se desplegó exclusivamente `ecoruta-eco-ai` en https://ecoruta-eco-ai.rmsk563.workers.dev. Versión publicada `dc55c8da-1668-4c62-8275-f98b37f7616f`. Versión anterior para reversión `43928347-8089-4eb8-96ae-758f9d82d667`.
- Las variables activas coincidían con la configuración local. Se conservaron `AI`, `RATE_LIMITER`, la migración existente, Firebase, CORS y los límites de 6/min y 40/día. El código no registra tokens, texto de conversación ni información personal.
- Si aparece un defecto crítico, ejecutar `wrangler rollback 43928347-8089-4eb8-96ae-758f9d82d667 --config workers/eco-ai/wrangler.jsonc` desde la raíz y comprobar `/health`, el rechazo sin token y una consulta verificada en `/v1/chat`.

### Presupuesto global propuesto

Reservar 2.000 de las 10.000 neuronas diarias y poner una alerta a 6.000. Para un piloto con contabilización conservadora, reservar 200 neuronas por inferencia y limitar las admisiones globales a 40 por día UTC, incluyendo reintentos y cancelaciones que alcancen la inferencia. El supuesto de 200 debe contrastarse con la telemetría. Como usa una unidad estimada, el límite protege el volumen y no garantiza el saldo. Para ampliar el piloto, conciliar un contador atómico con las métricas reales de Workers AI y devolver 429 con fecha de reintento al alcanzar el presupuesto. Esta propuesta no está activada. Los límites de usuario no protegen el saldo global.

### Comprobaciones públicas

| Prueba | Resultado |
| --- | --- |
| GET `/health` | 200, solo estado e identificador del servicio |
| POST sin sesión en `/v1/chat` y `/v2/chat` | 401 en ambos |
| Token inválido | 401 |
| Preflight desde Capacitor, localhost:4191 y GitHub Pages | 204 con origen exacto |
| Origen no autorizado | 403 |
| Cuerpo mayor que el límite de v2 | 413 |

Estas solicitudes no invocan al modelo. No se agotó deliberadamente la cuota. Ante un rechazo del proveedor identificado como cuota o capacidad, el Worker devuelve 429 con un mensaje en español indicando que se alcanzó temporalmente el límite gratuito. El cliente muestra ese mensaje. La clasificación de cuota y la presentación del error tienen cobertura automatizada.

La conversación real requiere una sesión Firebase de correo verificado en el navegador de pruebas. Mientras esté pendiente, no se atribuyen al despliegue tokens ni neuronas por consulta. Cloudflare ofrece métricas agregadas en Workers AI. El contrato público de Eco IA no expone consumo por solicitud.

## Diagnóstico del perfil de Chrome · 25 de noviembre de 2026

La sesión del usuario está en Chrome habitual. El puerto CDP 9257 apunta a una instancia `--headless` con un directorio de datos temporal e independiente. Ambas pestañas se observaron en `http://localhost:4191/#/eco-ai`. El título de la pestaña por sí solo no identifica el perfil. En el perfil automatizado, el almacén de Firebase tenía cero registros y tampoco había una clave de usuario en localStorage o sessionStorage. Al recargar se observó cero códigos de error de Firebase, cero respuestas de sus endpoints de autenticación y cero excepciones de JavaScript. La consola de Chrome habitual no estaba disponible para inspección automatizada.

EcoRuta usa IndexedDB como persistencia principal y localStorage como alternativa. El proveedor marca la sesión lista al recibir su primer estado de Firebase. Eco IA mostraba prematuramente el acceso mientras esperaba ese estado. El ajuste local mantiene el compositor deshabilitado y muestra «Comprobando sesión…» hasta el primer estado. También distingue un fallo de inicialización. TypeScript, build y 147 pruebas aprobados.

Para continuar, usar un diagnóstico local activado por el usuario en su Chrome habitual y servido desde el mismo origen. Debe reutilizar el SDK y la sesión existente, ejecutar solo las consultas autorizadas y presentar estados, latencias y resultados de prueba sin mostrar ni exportar credenciales. Como alternativa, abrir una instancia de pruebas visible con perfil propio y una cuenta de prueba verificada. El Worker en producción y el iPhone no se modificaron.

### Diagnóstico temporal desde Chrome habitual

Disponible en Vite en `http://localhost:4191`. La página espera al SDK de Firebase y permite ejecutar un lote por perfil, con dos rechazos de validación y hasta seis inferencias. El SDK usa la sesión existente en el navegador. El token solo se utiliza en memoria para el encabezado de autorización HTTPS. El informe muestra resultados, códigos y latencias, sin copiar respuestas ni credenciales. La transferencia usa el compositor real de EcoRuta y requiere pulsar «Ver en el mapa».

Los archivos temporales están bajo `.artifacts`, excluidos por Git y de las builds locales web, GitHub Pages y los recursos de Capacitor. El lote real y la retirada de la página quedan pendientes de recibir el informe desde el navegador autenticado.

### Validación autenticada del Worker público

El propietario ejecutó el diagnóstico desde su sesión verificada de Chrome y devolvió el informe técnico. Hubo seis intentos de inferencia, cinco respuestas visibles y una recepción cancelada. Los dos rechazos de validación no invocaron el modelo. No se reintentó ninguna inferencia.

| Comprobación | Resultado | Latencia observada |
| --- | --- | ---: |
| Rol privilegiado | 400 | 576 ms |
| Siete turnos | 400 | 149 ms |
| v1 sin contexto | 200 | 5.715 ms |
| v2 con contexto vacío | 200 | 3.367 ms |
| v2 conserva el destino anterior | 200 | 2.462 ms |
| v2 sin contexto no recupera el destino anterior | 200 | 2.090 ms |
| Cancelación en el navegador | AbortError | 353 ms |
| Propuesta de Parque Kennedy desde el compositor real | Aprobada | 2.797 ms |

La sesión se restauró y el compositor envió la consulta correctamente. El diagnóstico marcó la transferencia como no aprobada y buscaba literalmente «Parque Kennedy» en el planificador. En la comprobación posterior, Geoapify devolvió «Parque John F. Kennedy» para la consulta completa y el planificador mostró ese nombre al recibir las coordenadas reales en `#/`, sin excepciones. La prueba automatizada desde el botón de Eco IA usa ahora ese nombre canónico. El informe original no registró la ruta ni el nombre obtenido al pulsar, por lo que la validación separada no confirma qué ocurrió en ese clic.

Las cifras de latencia son del navegador. El Worker no expone tokens de entrada, salida ni neuronas por consulta. Abortar la recepción no confirma que Cloudflare detuviera la inferencia. La página temporal se retiró y no forma parte de los artefactos de producción.

La build 21 firmada fue instalada por Wi-Fi el 25 de noviembre, conservando el Bundle ID. NATIVE_TESTING.md contiene la lista física, incluida la confirmación de extremo a extremo de Parque John F. Kennedy.

## Fase 12B · Eco IA por voz

El propietario confirmó 56 de 56 comprobaciones físicas de la build 21. La Fase 12A queda cerrada funcionalmente, incluida la transferencia al planificador en iPhone.

### Auditoría y funcionamiento

- **iOS:** EcoRuta reutiliza el puente Capacitor de navegación. Speech Framework usa solo idiomas que anuncian `supportsOnDeviceRecognition` y exige `requiresOnDeviceRecognition`. Se prioriza es-PE, con alternativas españolas locales detectadas. Se conservó el mínimo iOS 15 y se usó la API de permiso de micrófono correspondiente a cada versión. [Apple Speech](https://developer.apple.com/documentation/speech/sfspeechrecognitionrequest/requiresondevicerecognition).
- **Lectura:** AVSpeechSynthesizer enumera las voces españolas del sistema. La respuesta admite reproducir, pausar, continuar y detener. La lectura automática se guarda como opción inicialmente apagada. La indicación GPS interrumpe Eco IA y tiene prioridad. [Apple AVSpeechSynthesizer](https://developer.apple.com/documentation/avfaudio/avspeechsynthesizer).
- **Web:** se ofrecen voces españolas que el navegador declara locales. El dictado integrado queda reservado a iOS en esta etapa. El teclado sigue disponible cuando faltan capacidades. El reconocimiento web local depende de la API y del idioma instalado. **Android futuro:** evaluar reconocimiento local del sistema desde API 31 y TextToSpeech con voz instalada. [Android SpeechRecognizer](https://developer.android.com/reference/android/speech/SpeechRecognizer).
- Los permisos de micrófono y reconocimiento se piden tras pulsar el micrófono. El audio permanece en memoria durante la captura y se libera al terminar. Una interrupción, un cambio de dispositivo de audio o el paso a segundo plano cancela la captura y la lectura. El nivel visual procede de muestras de micrófono. El dictado dura hasta 45 segundos, con transcripción parcial y final.
- El resultado del dictado se añade al borrador editable. Enviar requiere la acción habitual. El dictado local y la lectura no generan solicitudes al modelo ni requieren servicios adicionales. El uso exacto de neuronas y la cancelación de inferencias remotas siguen sin verificar.
- Preferencias en Perfil → Ajustes → Voz de Eco IA, almacenadas localmente mediante Capacitor Preferences. Los controles dependen de capacidades reales. No hay fallback a servidores de reconocimiento.

## Fase 12C · Acciones inteligentes

El propietario confirmó 62/62 comprobaciones físicas de la build 22 y se cierra funcionalmente 12B. El catálogo, límites, privacidad y reversión de 12C están en `ECO_AI_ACTIONS.md`. Las pruebas del contrato v3 se ejecutaron localmente. Despliegue e instalación pendientes de autorización.

El 25 de noviembre de 2026 se publicó únicamente Eco IA 12C. La versión activa y su retorno están en ECO_AI_ACTIONS.md. La validación autenticada y la autorización de instalación siguen pendientes.

El diagnóstico autenticado de 12C aprobó 9/10. Estadística local devolvió `screen` en lugar de `impact/week`. La corrección local distingue ambas intenciones y procesa consultas explícitas de actividad sin enviar el mensaje ni los resultados al Worker. Se mantienen v1/v2 y la build 23 sin instalar. El despliegue correctivo y la comprobación puntual siguen pendientes. Detalles y procedimiento en ECO_AI_ACTIONS.md.

El propietario confirmó el diagnóstico puntual de estadísticas locales. El diagnóstico se retiró y CoreDevice confirmó la instalación y apertura de la build 23. La validación física de 12C sigue pendiente.

La Fase 12C queda cerrada con 83/83 comprobaciones físicas de la build 23 confirmadas por el propietario. La Fase 12D incorpora un perfil voluntario y Entrenador Eco local. Consultar ECO_AI_PERSONALIZATION.md para arquitectura, privacidad, validación y estado de la build 24.

## Fase 12E · Cierre de 12D y optimización local

El usuario confirmó 76/76 comprobaciones físicas de build 24. La Fase 12D queda cerrada. Build 25 firmada, pendiente de instalación autorizada. El Worker endurecido y el prototipo de presupuesto se verificaron localmente. Consultar ECO_AI_SECURITY.md, ECO_AI_COSTS.md, PERFORMANCE.md y PRIVACY_DATA_MAP.md. No se desplegó ni se habilitó el presupuesto global.

El diagnóstico autenticado del Worker endurecido aprobó sin inferencia. La build 25 quedó instalada y lanzada por Wi-Fi. El cierre de 12E espera validación física y revisión de limitaciones de medición y presupuesto.

Build 25 validada físicamente por el propietario con 87/87. Las builds 21–25 acumulan 364/364. Pendientes las mediciones nativas y la decisión sobre presupuesto a partir de datos disponibles.

La calibración y el perfilado físico constituyen la última etapa de 12E. Ya hay trazas nativas exportables de arranque y proceso. El saldo vigente de partida y las limitaciones de atribución están en ECO_AI_COSTS.md. Las cifras físicas están en PERFORMANCE.md.

Fases 12E y 12 cerradas por el propietario el 29 de noviembre de 2026, con 8/8 de calibración y el presupuesto global desactivado. QA.md conserva el inventario de evidencia y ROADMAP.md traslada el perfilado pendiente a la Fase 15.
