# Eco IA 12E · Cuotas y escenarios

Documentación oficial consultada el 27 de noviembre de 2026. Estos son límites publicados, no lecturas del consumo de la cuenta.

| Proveedor | Ámbito y límite publicado |
| --- | --- |
| Cloudflare Workers Free | 100.000 solicitudes/día por cuenta, reinicio 00:00 UTC. 10 ms de CPU por solicitud, 50 subsolicitudes y 128 MB por isolate. [Workers](https://developers.cloudflare.com/workers/platform/limits/) |
| Workers AI Free | 10.000 neuronas/día compartidas por cuenta, reinicio UTC. Llama 3.3 70B FP8 Fast tiene un contexto máximo de 24.000 tokens, con 26.668 neuronas por millón de tokens de entrada y 204.805 por millón de salida. La app restringe contexto y usa máximo 420 tokens de salida. La tarifa equivalente publicada para uso facturable es US$0,293/US$2,253 por millón, respectivamente. [Modelo](https://developers.cloudflare.com/workers-ai/models/llama-3.3-70b-instruct-fp8-fast/) · [Precios](https://developers.cloudflare.com/workers-ai/platform/pricing/) |
| Durable Objects Free | Solo backend SQLite. 100.000 solicitudes/día, 13.000 GB-s/día, 5 millones de filas leídas/día, 100.000 escritas/día y 5 GB totales. [Cuotas de Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/) |
| Geoapify Free | 3.000 créditos por día y hasta 5 solicitudes/s según oferta publicada. Las peticiones simples suelen costar un crédito. Teselas, ráfagas y caché influyen. Confirmar el alcance del proyecto en el panel. [Geoapify](https://www.geoapify.com/pricing/) |
| Firebase | Spark publica 1.000 correos de verificación y 150 de cambio de contraseña al día. Creación 100 cuentas/h/IP. Los 3.000 usuarios diarios de Tier 1 corresponden a Spark con Identity Platform. No se presume ese nivel para la cuenta. [Firebase](https://firebase.google.com/docs/auth/limits) |
| MET Norway | Identificación por User-Agent, evitar cargas superfluas, respetar vigencia y revalidar caché. Sin SLA. EcoRuta consulta puntos fijos mediante el Worker ambiental. [MET Norway](https://api.met.no/doc/TermsOfService) |

Cloudflare ofrece consumo agregado de neuronas en el panel oficial. AI Gateway puede presentar tokens y analítica para tráfico que lo utiliza. El contrato actual de EcoRuta no expone tokens por solicitud. No se consultó consumo privado, habilitó Gateway, guardó contenido, midió una inferencia ni estimó neuronas a partir de latencia. [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) · [AI Gateway](https://developers.cloudflare.com/ai-gateway/observability/analytics/)

## Propuesta global desactivada

Un Durable Object único para todas las cuentas de EcoRuta, antes del binding AI y después de autenticación y límite por usuario. El prototipo `BudgetLedger` usa transacciones y fecha UTC. Propuesta piloto de 8.000 neuronas presupuestadas, 450 neuronas estimadas por intento y 2 reservas en curso. Implica hasta 17 inferencias admitidas al día por esa hipótesis, con 2.000 neuronas de margen nominal frente a los 10.000 de Cloudflare. Los 450 se eligieron como reserva preliminar para mensajes largos y 420 tokens de salida. El tamaño en bytes no mide tokens ni garantiza un máximo real de neuronas. Antes de aprobarlo, contrastar el margen con métricas del proveedor y considerar la actividad de otros Workers. Un límite por sí solo no garantiza saldo ni equidad.

Cobrar la reserva al admitir, incluso si se cancela, falla o vence el timeout. Liberar solo el cupo concurrente al resolver o por vencimiento de 30 s. Cada intento nuevo necesita otra reserva. Los vencimientos protegen la recuperación del contador, sin garantizar concurrencia física del proveedor si una inferencia sigue ejecutándose. Implantar respuesta 429 con `Retry-After`, limpieza de registros antiguos y métricas agregadas sin cargas útiles antes de activar. Las cuentas múltiples comparten techo, pero pueden agotar el cupo. Considerar invitaciones piloto y límites de autenticación con autorización separada. Dejar disponibles comandos locales aunque haya 429.

## Simulación local de demanda sin limitador global

Supuestos por usuario/día: ligero 2 turnos, 1 inferencia, 400/120 tokens, 2 créditos Geoapify, 0,2 consultas de clima, 10 % en ráfaga; moderado 6, 4, 1.000/180, 8, 0,5, 20 %; intensivo 12, 9, 2.200/420, 20, 1, 25 %. Los turnos son un techo conservador de solicitudes Worker. Las cifras de clima son invocaciones, no actualizaciones upstream. Los créditos excluyen teselas. Ráfaga es concurrencia hipotética, no medida.

| Usuarios | Uso | Inferencias | Neuronas estimadas | Worker | Créditos Geoapify | Clima | Ráfaga |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 10 | Ligero | 10 | 352 | 20 | 20 | 2 | 1 |
| 10 | Moderado | 40 | 2.541 | 60 | 80 | 5 | 2 |
| 10 | Intensivo | 90 | 13.022 | 120 | 200 | 10 | 3 |
| 100 | Ligero | 100 | 3.524 | 200 | 200 | 20 | 10 |
| 100 | Moderado | 400 | 25.413 | 600 | 800 | 50 | 20 |
| 100 | Intensivo | 900 | 130.219 | 1.200 | 2.000 | 100 | 25 |
| 1.000 | Ligero | 1.000 | 35.244 | 2.000 | 2.000 | 200 | 100 |
| 1.000 | Moderado | 4.000 | 254.132 | 6.000 | 8.000 | 500 | 200 |
| 1.000 | Intensivo | 9.000 | 1.302.189 | 12.000 | 20.000 | 1.000 | 250 |

Cálculo por inferencia: `(tokens_entrada*26668+tokens_salida*204805)/1000000`. Almacenamiento central orientativo del contador por UID, con ~12 KB de SQLite vacío por objeto (Cloudflare), 0,12/1,2/12 MB para 10/100/1.000 cuentas activas, antes de metadatos, cuentas históricas y overhead. Chats, trazas y preferencias siguen en el dispositivo. Incluso con menos de 40 turnos diarios por usuario, la IA agota su cuota mucho antes que el Worker en varios escenarios. Considerar un plan comercial solo si la demanda real sostenida supera la capacidad tras reducir consultas y validar un presupuesto, o si Geoapify supera cuota/rate con el tráfico real de teselas. Durante esta fase no se contrató ningún servicio.

## Protocolo de calibración propuesto · pendiente de autorización

Propuesta de ocho intentos controlados: dos consultas simples sin contexto, dos con contexto público de longitud documentada, dos acciones de lugares públicos mediante v3 y dos cancelaciones (una simple y una contextual). Sin reintentos. Usar la misma cuenta de prueba verificada, dos grupos de cuatro separados por al menos 65 segundos y una ventana sin tráfico ajeno cuando sea posible. Registrar el consumo agregado antes y después, esperar reconciliación del panel si existe retraso y detenerse si el saldo observado no cubre la reserva de planificación.

- Capturar HTTP y latencia de extremo a extremo desde el navegador. Anotar cancelación y si el proveedor confirma terminación. Un aborto del cliente por sí solo no la demuestra.
- Consultar el panel oficial de Workers AI. Si los tokens de entrada/salida o las neuronas están desglosados por solicitud, registrar los agregados de cada categoría. Si solo hay datos agregados por ventana y existe tráfico ajeno, no atribuir diferencias a una consulta individual. El contrato actual de EcoRuta no expone métricas por solicitud.
- Planificar hasta 3.600 neuronas estimadas (8 × 450). Es una reserva estimada, no un máximo medido ni garantizado. Revisar el margen con el consumo alto observado y conservar espacio para otros Workers. Aplicar costes medidos por categoría a las nueve filas de la simulación para 10, 100 y 1.000 usuarios. No activar el mecanismo global por el resultado de unas pocas muestras.

### Calibración autorizada, a la espera del saldo del día

No se hizo ninguna inferencia de calibración. La documentación de Workers AI confirma 10.000 neuronas por día y el panel de la cuenta como fuente de consumo real. El OAuth de Wrangler usado para gestionar el Worker no acredita el saldo del día. Se solicitó al propietario confirmar el plan, el consumo, el saldo y la hora visibles en el panel. La autorización de hasta ocho intentos depende de verificar saldo suficiente.

Secuencia prevista: consulta breve, explicación, consulta con contexto público, propuesta de lugares, propuesta de ruta, propuesta de itinerario, propuesta meteorológica y solicitud cancelada. Dos grupos de hasta cuatro, separados por al menos 65 s y una comprobación de saldo cuando el panel lo permita. Las acciones se verifican como propuestas y no se ejecutan. Registrar códigos, tiempos, bytes de respuesta y resultados. La cancelación registra el tiempo hasta abortar en cliente. Detenerse ante 429, errores inesperados o saldo insuficiente. No reintentar automáticamente. Mientras no existan datos observados, conservar 8.000/450/2 como hipótesis local y los escenarios previos de 10, 100 y 1.000 usuarios como estimaciones.

**Reanudación de la calibración.** El titular reportó Workers Free, 68,49 neuronas consumidas del día, 9.931,51 disponibles y 581,07 en las últimas 24 horas. La referencia visible del gráfico fue 27 de noviembre, 21:45, sin hora exacta de lectura. El acumulado de 24 horas no sustituye la cuota de la ventana UTC. El nuevo intento de coordinación requiere un saldo vigente. El diagnóstico existente se mantuvo en el mismo origen y conserva la clave de su contador. Se habilitó copiar el informe incluso si el contador está a cero. El número real previo de intentos de Chrome no se puede deducir de los logs locales. Contar cualquier intento registrado aunque no tenga respuesta y detenerse ante un error o saldo insuficiente. No se enviaron inferencias desde las herramientas durante la reanudación.

### Lectura de partida de la calibración en Chrome

El propietario recuperó el informe con 0/8 intentos y confirmó Workers Free a las 00:02 del 28 de noviembre de 2026 en Perú (05:02 UTC). El panel mostraba 68,49 neuronas consumidas y 9.931,51 disponibles. El saldo supera la reserva estimada de 3.600. Vite devolvió HTTP 200 para la página y su módulo en el origen autorizado. La calibración se inicia en el Chrome habitual y exige actualizar el saldo entre bloques. La lectura de partida es de la cuenta, sin atribución por consulta. Los resultados se incorporarán a partir del informe de Chrome y la lectura final del panel.

## Calibración final en producción · 28 de noviembre de 2026

Informe del propietario desde Chrome, build 25 y Workers Free. Ocho intentos autorizados, ocho comprobaciones aprobadas, siete HTTP 200, cero errores HTTP y una cancelación esperada. La latencia media de las siete respuestas completas fue 4.507,43 ms. El diagnóstico no ejecutó las acciones propuestas.

| Intento | Resultado | Latencia (ms) |
| --- | --- | ---: |
| Breve | HTTP 200 | 4.145 |
| Explicativa | HTTP 200 | 4.347 |
| Contexto | HTTP 200 | 3.946 |
| Lugares | HTTP 200 | 3.252 |
| Ruta | HTTP 200 | 5.800 |
| Itinerario | HTTP 200 | 6.903 |
| Clima | HTTP 200 | 3.159 |
| Cancelación en Chrome | AbortError | 1.175 |

| Lectura del panel, hora Perú | Consumidas | Disponibles | Incremento |
| --- | ---: | ---: | ---: |
| 00:02, inicial | 68,49 | 9.931,51 | — |
| 00:08, después del primer bloque | 117,38 | 9.882,62 | 48,89 |
| 00:12, final (05:12 UTC) | 311,93 | 9.688,07 | 194,55 |

El panel registró 824,51 neuronas en la ventana móvil de 24 horas. El incremento diario observado fue 243,44, equivalente a 30,43 por intento si se divide el agregado entre ocho, y 93,24 % inferior a la reserva preventiva de 3.600. El panel mide consumo compartido y puede informar con retraso. Los incrementos no identifican consumo por consulta ni por tipo de solicitud. El informe recibido carece de tokens, bytes por respuesta y métricas del proveedor por solicitud. El aborto del navegador no acredita que se detuviera la inferencia remota.

### Propuesta de piloto · desactivada

Para un piloto supervisado de hasta 10 usuarios, proponer un techo contable de 8.000 neuronas por día UTC, reserva fija de 200 por intento (incluso si se cancela) y hasta dos reservas simultáneas. Capacidad contable: 40 intentos remotos diarios, frente a 17 con la reserva de 450. Aplicar como política del piloto un máximo de dos intentos remotos por persona al día (hasta 20 para 10 personas), conservando los límites operativos actuales hasta recibir autorización. Las acciones locales siguen disponibles. Revisar periódicamente el saldo agregado y suspender el piloto si el margen resulta insuficiente o aparecen HTTP 429 sostenidos. La reserva de 200 supera el escenario intensivo modelado (~145), pero ninguna de las ocho muestras establece un máximo real. La política conserva 2.000 neuronas nominales para tráfico compartido e incertidumbre. Si no se puede vigilar el saldo, conservar la hipótesis anterior de 450.

| Coste supuesto por intento | Capacidad teórica con 8.000 | Intentos por persona con 10 / 100 / 1.000 usuarios |
| --- | ---: | --- |
| 30,43, cociente agregado observado | 262 | 26,2 / 2,62 / 0,262 |
| 64, escenario moderado redondeado | 125 | 12,5 / 1,25 / 0,125 |
| 145, escenario intensivo redondeado | 55 | 5,5 / 0,55 / 0,055 |
| 200, reserva propuesta | 40 | 4 / 0,4 / 0,04 |
| 450, hipótesis anterior | 17 | 1,7 / 0,17 / 0,017 |

Las capacidades teóricas dividen 8.000 entre el supuesto y redondean hacia abajo. Con el límite operativo propuesto de 40, la fracción de usuarios que recibiría dos inferencias remotas diarias sería como máximo del 100 %, 20 % o 2 % con 10, 100 o 1.000 usuarios, respectivamente. Para escalar, priorizar resolución local y medir tráfico real antes de ampliar el piloto. El presupuesto global sigue desactivado.
