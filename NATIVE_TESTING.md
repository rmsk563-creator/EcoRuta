# Instalación y prueba en iPhone

El proyecto `ios/` ya existe, compila con Xcode y fue ejecutado en simulador y en un iPhone 15 Pro Max físico. La instalación física de la demo 0.6.0 (build 2) se realizó como actualización sobre `com.ecoruta.app`, sin desinstalar la versión anterior.

La versión 0.7.0 (build 3) de la Fase 7 se compiló y abrió únicamente en el simulador. No se instaló sobre el iPhone físico; el dispositivo conserva 0.6.0 y sus datos hasta autorizar una actualización posterior.

## Requisitos

- Mac con Xcode actualizado.
- iPhone conectado por cable o disponible para desarrollo inalámbrico.
- Apple ID añadido en Xcode y un equipo de firma seleccionado.
- API key Geoapify separada para la aplicación móvil. Debe considerarse pública, vigilarse y rotarse si se abusa.

## Preparar el paquete

```bash
npm install
npm run build
npx cap sync ios
npx cap open ios
```

Repite `build` y `sync` después de cada cambio web. `npx cap open ios` abre el proyecto Xcode generado.

## Instalar en tu iPhone

1. Conecta el iPhone al Mac por cable, desbloquéalo y acepta **Confiar en este ordenador**.
2. Añade tu Apple ID en **Xcode > Settings > Accounts** si todavía no aparece.
3. En Xcode abre el target **App**, entra a **Signing & Capabilities**, activa firma automática y selecciona tu equipo.
4. Si `com.ecoruta.app` no está disponible para tu equipo, usa un identificador único, por ejemplo uno basado en tu nombre, y refleja el mismo valor en `capacitor.config.ts` antes de volver a sincronizar.
5. Selecciona tu iPhone como destino de ejecución y pulsa **Run**.
6. Si iOS lo solicita, activa **Developer Mode** y reinicia el teléfono. En versiones que lo requieran, autoriza el perfil en **Ajustes > General > VPN y gestión de dispositivos**.
7. Abre EcoRuta y concede ubicación **Mientras se usa la app** solo cuando pruebes el mapa.

No se necesita publicar en App Store para esta instalación de desarrollo.

## Después de cada cambio

```bash
npm run build
npx cap sync ios
```

## Permisos de ubicación configurados

`Info.plist` ya incluye descripciones claras para:

- `NSLocationWhenInUseUsageDescription`
- `NSLocationAlwaysAndWhenInUseUsageDescription`

Texto actual:

> EcoRuta usa tu ubicación solo mientras utilizas el mapa para establecer el origen y seguir tu posición.

No se solicita ni se implementa ubicación en segundo plano.

## SQLite y archivos

`@capacitor-community/sqlite` 8.1.1 queda seleccionado automáticamente en iOS. En el simulador se verificó la creación de la base v2, dos favoritos, un recorrido confirmado y su persistencia después de terminar y reabrir la aplicación. Antes de distribuir y en el iPhone físico falta:

- repetir creación y migración de la base v2 en hardware;
- cerrar y reabrir la app para verificar persistencia física;
- probar borrado individual y total;
- probar importación/exportación con el selector real del sistema;
- revisar la documentación de SQLCipher y las obligaciones de exportación criptográfica aplicables a App Store y Google Play.

El código no activa cifrado de base de datos en esta fase, pero el plugin enlaza SQLCipher incluso para bases no cifradas.

## Estado físico de la demo 0.6.0

Verificado el 18 de noviembre de 2026:

- Xcode finalizó la compilación `Debug-iphoneos` con firma automática y `BUILD SUCCEEDED`.
- El perfil pertenece al equipo `C3AMZ7K6T2`, contiene el UDID del iPhone conectado y vence el 25 de noviembre de 2026.
- CoreDevice actualizó la instalación existente de 1.0 (build 1) a 0.6.0 (build 2), sin ejecutar una desinstalación.
- La aplicación abrió y su proceso, WKWebView, red y GPU permanecieron activos después del arranque.
- Capturas del dispositivo confirmaron el splash nativo original, el splash animado con el mismo logo, la bienvenida, el acceso sin cuenta, la navegación principal y el tema oscuro.
- El mapa y la pantalla de planificación se renderizaron en el dispositivo.

La automatización de Xcode no puede tocar la pantalla física ni conceder permisos en nombre del usuario. GPS real, escritura en buscadores, cálculo de rutas en esa ejecución, persistencia después de una edición, importación/exportación y enlaces externos deben completar la lista manual siguiente antes de declararlos aprobados en hardware.

## Lista de aceptación física manual

1. Abre el proyecto en Xcode y selecciona el equipo de firma.
2. Selecciona el iPhone como destino y pulsa **Run**.
3. Concede ubicación “Mientras se usa la app”.
4. Comprueba precisión, actualización del punto GPS y la opción **Detener GPS**.
5. Busca dos lugares de Lima y compara caminar/bicicleta.
6. Cambia entre tema claro y oscuro.
7. Revisa safe areas, teclado, orientación vertical y una rotación horizontal.
8. Guarda un lugar y una ruta, cierra completamente la app y confirma que reaparecen.
9. Registra un recorrido realizado y comprueba Historial y Estadísticas.
10. Exporta, elimina e importa una copia JSON.
11. Abre Facebook, TikTok, YouTube y la metodología MTC; confirma que se muestran fuera de WKWebView.
12. Fuerza el cierre desde el selector de apps, vuelve a abrir y repite los conteos de favoritos e historial.

No se debe considerar aprobado el gate nativo hasta completar esta lista en hardware real.

## Estado Android

Android no se generó en esta fase porque el Mac evaluado no tiene Android Studio, Java, SDK ni ADB. Instalar esas dependencias y ejecutar emulador/hardware será un gate separado; ninguna función Android se considera probada.
## EcoRuta build 15 · USB y Wi-Fi

Xcode 27.0 y CoreDevice detectaron el iPhone físico por USB como emparejado y habilitado como destino de ejecución. CoreDevice confirmó la actualización de EcoRuta 0.7.0, build 14 a 15, con el identificador `com.ecoruta.app`. El propietario resolvió la autorización de seguridad de iOS y confirmó la apertura.

El 24 de noviembre de 2026, con el cable desconectado y ambos equipos en la misma Wi-Fi, Xcode ofreció el iPhone como destino. CoreDevice reportó `paired`, `localNetwork` y `connected`, verificó la build 15 e informó que lanzó EcoRuta correctamente. Para las próximas actualizaciones, usar preferentemente el mismo destino por Wi-Fi con una build de desarrollo firmada. La primera instalación por Wi-Fi se comprobará al actualizar.

El propietario confirmó las 13 comprobaciones físicas de 10C enumeradas en `QA.md`. Las pruebas individuales de navegación ya registradas permanecen pendientes. Para la futura build 16, comprobar primero el transporte `localNetwork`, instalar la actualización firmada sobre `com.ecoruta.app`, verificar el número de build y lanzarla. Usar USB-C si falla la conexión inalámbrica. La etapa de investigación 10D no incluye compilación ni instalación.

1. Abrir EcoRuta desde el iPhone. Si aparece «Desarrollador no confiable», revisar Ajustes → General → VPN y gestión de dispositivos y confiar en el perfil propio de desarrollo.
2. Conectar ambos equipos a la misma red Wi-Fi con IPv6 habilitado. En Xcode, abrir **Xcode → Open Developer Tool → Device Hub** y comprobar que el iPhone aparece en **Physical Devices**.
3. Tras validar la apertura, desconectar el cable y mantener desbloqueado el iPhone. Confirmar que Xcode lo ofrece como destino y que CoreDevice muestra transporte `localNetwork` o equivalente inalámbrico. Lanzar EcoRuta de nuevo como prueba de extremo a extremo.

[Instrucciones de Device Hub de Apple](https://developer.apple.com/documentation/xcode/managing-your-simulated-and-physical-devices-in-device-hub)
## EcoRuta build 16 · Piloto ciclista

El 25 de noviembre de 2026, Xcode 27.0 detectó el iPhone 15 Pro Max sin cable. CoreDevice confirmó `localNetwork` y túnel conectado, instaló EcoRuta 0.7.0 (16) sobre la build 15 existente, verificó `com.ecoruta.app` y lanzó la aplicación por Wi-Fi. Mantener Wi-Fi como primera opción para las próximas actualizaciones firmadas.

En hardware, comprobar persistencia de datos existentes y capas activadas, ficha de estacionamiento, guardado y colecciones, apertura con y sin red, estado durante navegación, tema claro y oscuro, GPS y medición de memoria y fluidez.
## EcoRuta build 17 · Impacto

El propietario aprobó las 21 comprobaciones físicas de la build 16 enumeradas en `QA.md`. Se conservan los pendientes individuales de navegación. Para la build 17, comprobar las cinco pestañas y la ocultación durante navegación, filtros, periodos, metodología, contraste, actividad sin Internet, y conservación de sesión, historial y lugares guardados tras actualizar por Wi-Fi.

CoreDevice confirmó la actualización 16 → 17 por `localNetwork` y el lanzamiento de `com.ecoruta.app` en el iPhone 15 Pro Max el 25 de noviembre de 2026. La revisión visual y funcional queda pendiente.
## EcoRuta build 18 · Metas personales

Xcode 27 reconoció el iPhone 15 Pro Max. CoreDevice confirmó `localNetwork`, actualizó EcoRuta 0.7.0 de build 17 a 18 y lanzó `com.ecoruta.app` por Wi-Fi el 25 de noviembre de 2026.

La build 17 tiene 27 comprobaciones físicas aprobadas por el propietario, enumeradas en `QA.md`. La próxima comprobación en iPhone debe verificar migración de SQLite, datos y sesión conservados, estado sin metas, creación y cancelación, cambio de periodo, persistencia tras reabrir, respaldo, contraste, movimiento reducido, uso sin red y respuesta háptica al alcanzar una meta mediante un recorrido válido.
## EcoRuta build 19 · Logros y rachas

El 25 de noviembre de 2026 Xcode 27 reconoció el iPhone 15 Pro Max. CoreDevice registró `localNetwork`, instaló EcoRuta 0.7.0 (19) sobre la build 18 y lanzó `com.ecoruta.app`. No se ejecutó desinstalación.

Las 34 comprobaciones físicas de la build 18 están registradas en `QA.md`. En la build 19 quedan por verificar dentro del iPhone migración y conservación de datos, XP e insignias derivadas, calendario, rachas, comparación tras eliminar o corregir actividad, restauración de copias, modo sin red, movimiento reducido, celebración agrupada y háptica tras un recorrido real.
## EcoRuta build 20 · Informes y Estudio creativo

CoreDevice confirmó la build 20 instalada sobre la 19 por `localNetwork`, sin desinstalar. El lanzamiento remoto inicial quedó bloqueado por el estado de bloqueo de la pantalla. La verificación del visor y de la hoja de compartir requiere interacción del propietario.

La build 19 tiene 39 comprobaciones físicas del propietario registradas en `QA.md`. En la build 20, comprobar continuidad de sesión y datos, informe de varias páginas en el visor de iOS, PNG en los tres formatos, controles de privacidad, generación sin red, hoja nativa, cancelación y «Guardar en Archivos» cuando el sistema lo ofrezca. Completar esta revisión con el propietario antes de declarar validada físicamente la fase.

### Build 20 cerrada y preparación de build 21

El propietario confirmó en iPhone físico las 51 comprobaciones de la build 20 detalladas en QA.md. Las pendientes anteriores conservan su estado. Para la build 21, tras autorizar y verificar el Worker, comprobar detección por CoreDevice con transporte localNetwork, actualizar com.ecoruta.app sin desinstalar y verificar sesión, datos, teclado, safe areas, accesibilidad, historial sin red, separación entre cuentas y reanudación desde el historial. La build 21 se prepara localmente y queda pendiente de instalación y validación física.

### Lista física de EcoRuta 0.7.0 (21) · Fase 12A

Estas comprobaciones requieren interacción del propietario. Usa mensajes de prueba públicos y evita escribir información personal.

1. Abre EcoRuta, comprueba el icono y splash originales. Al cerrar y volver a abrir, confirma que la sesión y el estado de correo verificado se conservan.
2. En Eco IA, comprueba que el estado «Disponible» aparece tras restaurar la sesión y que el compositor se habilita.
3. Crea dos conversaciones. Envía una consulta distinta en cada una y verifica que sus mensajes y títulos quedan separados.
4. Activa el contexto. Escribe «Quiero visitar el Parque de la Exposición en Lima» y luego «¿Y si voy en bicicleta?». Comprueba que conserva el destino.
5. Desactiva el contexto. Prueba una referencia a un destino en otra conversación y comprueba que no reutiliza el lugar anterior.
6. Activa el historial. Guarda una conversación de prueba, cierra y reabre EcoRuta. Comprueba que puedes recuperarla y leerla sin conexión.
7. Con tus conversaciones de prueba a salvo, revisa el aviso de desactivación del historial. Si aceptas el borrado de los chats persistentes, crea un chat temporal y comprueba que no reaparece al reabrir EcoRuta.
8. Con el historial activo y chats de prueba, busca por título y contenido, cambia un título y verifica que se conserva.
9. Elimina solo una conversación de prueba y comprueba que la confirmación funciona y el otro chat permanece accesible.
10. Copia una respuesta y verifica su contenido al pegarla en una nota temporal.
11. Simula un fallo de conexión durante una solicitud, vuelve a conectarte y usa «Reintentar» si aparece. Comprueba que no duplica el mensaje.
12. Pulsa detener mientras Eco IA está respondiendo. Comprueba que vuelve el compositor y no aparece una respuesta tardía.
13. Solicita Parque Kennedy en Miraflores. Comprueba que aparece una propuesta real y que Geoapify se consulta al pulsar «Ver en el mapa».
14. Confirma que se abre el planificador con el lugar seleccionado. «Parque John F. Kennedy» es la denominación válida devuelta por Geoapify.
15. Selecciona un origen público y compara las rutas a pie y en bicicleta. Comprueba trazado, distancia y tiempo.
16. Abre y cierra el teclado. Prueba texto de varias líneas, desplazamiento y retrato/horizontal. Revisa que el compositor y la navegación respeten las safe areas.
17. En tema claro y oscuro, revisa contraste, jerarquía, textos, respuesta visual, fluidez y facilidad para localizar los controles.
18. Cambia entre Verde Eco, Azul Océano, Turquesa, Morado y Naranja. Comprueba controles y estados activos. Restaura tu preferencia si lo deseas.
19. Con VoiceOver, recorre el encabezado, las sugerencias, el campo, los mensajes y el historial. Confirma etiquetas, orden, anuncios y foco al cerrar el panel. Comprueba texto ampliado.
20. Confirma favoritos, colecciones, historial, metas, XP, logros, preferencias, cinco pestañas, Explorar, teselas, capas, clima, navegación, Impacto, PDF y Estudio creativo. Usa registros existentes para verificar conservación.

El 25 de noviembre de 2026, CoreDevice verificó `localNetwork` y el túnel conectado antes de actualizar EcoRuta de build 20 a 21. El primer intento se interrumpió por cierre de la conexión remota. Se confirmó de nuevo la build 20 y se reintentó sin desinstalar. CoreDevice confirmó `com.ecoruta.app` 0.7.0 (21). La firma del paquete se verificó con codesign y el equipo Apple Development configurado. La lista física de esta sección sigue pendiente.

El intento de apertura remota devolvió `FBSOpenApplicationErrorDomain 7 (Locked)`. El propietario debe desbloquear el iPhone y abrir EcoRuta para comenzar la lista física.

### Validación física de EcoRuta 0.7.0 (22)

1. Abre EcoRuta y confirma icono, splash, sesión y datos de la build 21. El propietario confirmó 56/56 comprobaciones de esa build y la Fase 12A está cerrada.
2. Abre Eco IA. Pulsa el micrófono por primera vez y revisa los avisos de reconocimiento y micrófono. Prueba un permiso denegado y confirma que el teclado sigue funcionando.
3. Dicta una frase sin datos personales. Revisa idioma, medidor con voz y silencio, contador y texto parcial.
4. Pulsa Terminar, edita la transcripción y comprueba que permanece como borrador hasta que pulses Enviar. Repite con Cancelar y comprueba que se conserva el texto previo.
5. Con el idioma local disponible, dicta sin Internet y comprueba que puedes editar el borrador. El envío requiere conexión.
6. Lee una respuesta. Prueba pausa, continuación, detener y cambio de conversación. Comprueba que la lectura automática está apagada inicialmente.
7. Desde Ajustes, cambia voz y velocidad. Prueba lectura automática y reinicia EcoRuta para comprobar las preferencias.
8. Durante captura y lectura, pasa a segundo plano, cambia el dispositivo de audio y verifica una interrupción real cuando sea posible. Comprueba que no se mantiene el audio de Eco IA.
9. Cambia de Eco IA a una navegación con voz. Comprueba que las indicaciones GPS tienen prioridad y no se superponen.
10. Comprueba teclado, orientación, tema, acentos, texto ampliado, movimiento reducido y VoiceOver. Confirma que la app de texto y sus funciones anteriores siguen disponibles.

CoreDevice confirmó `localNetwork` y el túnel conectado. Se actualizó de 21 a 22 y después se instaló la revisión final de Ajustes sobre la misma build 22. En ambos casos CoreDevice verificó `com.ecoruta.app` y lanzó EcoRuta. La ficha del paquete firmado informa 0.7.0 (22). La lista de voz queda pendiente de revisión física.

### Fase 12C · lista física después del despliegue autorizado

1. Confirmar sesión, datos existentes, texto, dictado y lectura.
2. Pedir parques en Miraflores y cultura en Barranco. Cancelar una búsqueda. En otra, confirmar Geoapify y revisar fichas, ubicación voluntaria y atribución.
3. Comparar rutas con origen seleccionado y con GPS autorizado. Abrir una modalidad en el mapa y comprobar que la navegación solo se inicia desde sus propios controles.
4. Probar un itinerario de tres lugares. Cambiar su orden, retirar una parada, calcular y abrir el mapa de paradas y uno de los tramos.
5. Consultar clima de las zonas disponibles, abrir capas ciclistas y revisar cobertura y fuentes.
6. Probar guardado confirmado, duplicados, colección nueva y añadir un lugar. Crear una meta de prueba, comprobar que conserva otras metas y abrir el informe mensual y Estudio creativo.
7. Comprobar valores locales de Impacto, confirmaciones, cancelaciones, red, temas, colores, tamaños, VoiceOver y teclado.

### Checklist físico · EcoRuta 0.7.0 (23)

Usa lugares públicos y datos de prueba para las operaciones de guardado. La confirmación del diagnóstico web del propietario cierra la comprobación puntual de Estadística local. La siguiente lista corresponde al iPhone.

1. Abre EcoRuta. Comprueba icono y splash. Tras cerrar y volver a abrir, verifica tu sesión de Firebase, conversaciones, preferencias de voz, favoritos, colecciones, recorridos, metas, logros, estadísticas y preferencias de apariencia.
2. Pide «Busca tres parques en Miraflores». Antes de confirmar, comprueba que solo aparece la propuesta. Confirma la consulta y revisa los nombres, direcciones, fichas y atribución. Si pruebas distancias, autoriza la ubicación solo en ese momento.
3. Pide comparar caminata y bicicleta entre dos lugares públicos. Selecciona resultados de origen y destino, confirma el cálculo y comprueba estimaciones reales. Abre una alternativa en Mapa. Comprueba que la navegación requiere iniciar el recorrido desde sus propios controles.
4. Pide un itinerario de hasta cuatro lugares culturales en Barranco. Reordena, quita y reincorpora una parada. Abre el mapa de paradas. Antes de calcular, verifica el número de alternativas. Abre un tramo y comprueba que respeta el orden elegido.
5. Pide el pronóstico de Barranco. Confirma la consulta y comprueba zona, hora, fuente y estado de actualización. Repite con otra zona solo si lo necesitas.
6. Pide abrir las capas ciclistas. Confirma la apertura y revisa ciclovías, estacionamientos, atribución y alcance del piloto.
7. Propón guardar un lugar de prueba. Cancela y verifica que no se agregó. Luego confirma el guardado y repítelo para comprobar que queda un solo favorito.
8. Crea una colección de prueba y añade el lugar por confirmación. Repite la adición y comprueba que no se duplica. Verifica que el botón de apertura enfoca las colecciones.
9. Pide crear una meta semanal de distancia. Cancela si ya tienes una meta de ese periodo. Si pruebas confirmar, comprueba que se conserva cualquier meta existente. Repite la confirmación solo para comprobar que no crea duplicados.
10. Envía «Muestra mi distancia recorrida esta semana utilizando mis estadísticas personales». Compara la tarjeta con Impacto. Con la sesión ya cargada, desconecta Wi-Fi y datos móviles, y repite. Debe mostrar los datos del dispositivo. Una conversación que dependa del Worker debe indicar que no hay Internet.
11. Pide «Abre el informe mensual de mi actividad». Confirma que abre Mis informes con el periodo mensual. Comprueba que puedes generar el PDF local y abrir el Estudio creativo.
12. Cierra una propuesta antes de confirmarla. Prueba una solicitud externa sin conexión y restablece la red. Verifica mensajes, reintento manual y que pulsar dos veces un botón ocupado no duplique la operación.
13. Dicta una solicitud, edita la transcripción y confirma que permanece como borrador hasta que pulses Enviar. Prueba pausa, continuación, detener y prioridad GPS en la lectura de respuestas.
14. Revisa el teclado, texto ampliado, VoiceOver, áreas seguras, orientación, modo claro/oscuro y los cinco acentos. Comprueba que las etiquetas, el foco y los estados de confirmación siguen siendo comprensibles.
15. Comprueba mapa y rutas normales, Explorar, Actividad, Impacto, preferencias, informes, Estudio creativo y navegación GPS. Distingue las funciones de red de las disponibles sin conexión.

CoreDevice confirmó `localNetwork` conectado, instalación de EcoRuta 0.7.0 (23) sobre 0.7.0 (22) y lanzamiento de `com.ecoruta.app`. Se verificó el paquete con codesign. No se ejecutó desinstalación ni borrado. La lista física sigue pendiente.

### Comprobación física · EcoRuta 0.7.0 (24)

El propietario confirmó 83/83 comprobaciones físicas de la build 23. La Fase 12C se cierra con el desglose de QA.md.

1. Abre y vuelve a abrir EcoRuta. Confirma sesión, voz, conversaciones, favoritos, colecciones, recorridos, metas, logros, preferencias y Estadística local.
2. Como perfil nuevo, verifica que la personalización está apagada. En Perfil → Ajustes → Personalización de Eco IA, elige modalidad, distancia, tiempo, intensidad, intereses y prioridad.
3. Activa solo una fuente. Abre una conversación nueva y verifica que el Entrenador Eco respeta las demás exclusiones. Activa metas y actividad para comparar el progreso con Impacto.
4. Desactiva datos móviles y Wi-Fi con EcoRuta abierto. Prueba tarjetas locales, descarte, persistencia al volver y acceso a datos almacenados. Las funciones de red requieren conexión.
5. Con conexión, consulta un pronóstico en Explorar y vuelve al chat con clima autorizado. Verifica zona, procedencia, vigencia y el estado cuando la caché no esté disponible.
6. Descarta una tarjeta, cambia de conversación y reabre. Comprueba que sigue descartada. Prueba restablecer y eliminar un perfil de prueba. Verifica que los recorridos, metas y favoritos siguen accesibles.
7. Con una segunda cuenta de prueba, comprueba que no aparecen preferencias, descartes ni accesos de la primera. Las fuentes locales existentes requieren nuevo consentimiento.
8. Sigue los accesos a una categoría de Explorar, una meta, un favorito y el planificador. Confirma que ninguna tarjeta crea una meta o inicia GPS por sí sola.
9. Comprueba VoiceOver, foco, texto ampliado, temas, acentos, safe areas, orientación, movimiento reducido, voz, teclado y las acciones de 12C.

El paquete firmado se verificó con codesign. CoreDevice enumeró el iPhone 15 Pro Max como `unavailable`, sin transporte `localNetwork` ni túnel disponible. La instalación y el checklist físico permanecen pendientes hasta recuperar la conexión.

#### Pruebas específicas de migración y consentimiento

10. Tras la primera apertura de build 24, compara al menos un recorrido, un favorito, una conversación, una meta y el XP con los datos que ya veías en build 23. Repite tras cerrar y abrir. Comprueba que SQLite puede guardar un perfil nuevo y recuperarlo después de reabrir.
11. Prueba las fuentes por separado. Con solo metas, comprueba que se ve el objetivo sin progreso medido. Autoriza además actividad y comprueba semana, mes, año, racha y próximos logros cuando existan. Desautoriza actividad y verifica que esos cálculos dejan de aparecer en el Entrenador.
12. Autoriza lugares guardados y comprueba que una tarjeta permite abrir un favorito o colección por tu decisión. Autoriza accesos recientes y usa una tarjeta. Desactiva esa fuente en Ajustes, guarda y verifica que el acceso deja de alimentar recomendaciones.
13. Desactiva la personalización y conserva las preferencias. Comprueba que desaparece el Entrenador y que Eco IA 12C, dictado, lectura y contexto opcional funcionan. Vuelve a activarla y comprueba que recupera el perfil.
14. Usa una cuenta secundaria únicamente si tienes una de prueba. Confirma que la segunda cuenta no recibe el perfil, los descartes ni los accesos recientes de la primera, y que sus fuentes están inicialmente desactivadas. Los registros históricos del dispositivo siguen visibles en sus pantallas habituales.
15. Tras eliminar solo un perfil de prueba, comprueba que puedes volver a crearlo y que las listas de conversaciones, favoritos y recorridos siguen intactas. El perfil no aparece en la copia general.

CoreDevice recuperó el túnel `localNetwork` y confirmó actualización de EcoRuta 0.7.0 (23) a 0.7.0 (24), firma del paquete y apertura de `com.ecoruta.app`. No se ejecutó desinstalación ni borrado. La migración SQL v5→v6 pasó `PRAGMA integrity_check` en una base sintética, conservó los registros de cinco tablas y añadió la tabla de personalización. La comprobación de persistencia en la base real del propietario queda para la lista física.

### Build 25 · validación física tras autorización

El usuario confirmó 76/76 comprobaciones físicas de build 24. La build 25 está firmada y no instalada.

1. Comprobar actualización sobre la 24, sesión, identidad y datos.
2. Probar apertura en frío y caliente, carga de Perfil/Ajustes/Acerca de y controles de Eco IA.
3. Con sesión restaurada, probar metas y accesos sin conexión. Con red, revisar respuestas de sesión vencida, cuota o proveedor sin reintentos automáticos.
4. Iniciar GPS en Mapa, salir de la app y comprobar que el observador del planificador se libera. Revisar navegación activa, dictado, audio externo, interrupciones y apagado de pantalla.
5. Medir en Instruments con trazas aisladas arranque, consumo de memoria, energía y exportación PDF/PNG.
6. Verificar navegación, legibilidad, VoiceOver, texto ampliado, cinco acentos, claro/oscuro, retrato/horizontal y áreas seguras. Confirmar Impacto, mapas, clima, voz y persistencia.

#### Checklist ampliado de la build 25

1. Abre EcoRuta y comprueba logo, splash, sesión, correo verificado y acceso tras cerrar y volver a abrir. Compara conversaciones, perfil de movilidad, descartes, favoritos, colecciones, recorridos, metas, logros, XP y preferencias con la build anterior.
2. Con una sesión ya cargada, desactiva Wi-Fi y datos móviles. Escribe «Muestra mi distancia recorrida esta semana», «Muestra mis metas semanales», «Consulta mis metas mensuales», «Muestra mis logros» y «Muestra mi racha». Comprueba el resultado local o el acceso y compara con Impacto.
3. Sin red, escribe «Abre personalización», «Abre favoritos» y «Abre Mapa». Confirma que se muestra un botón de acceso y que la pantalla solo cambia al pulsarlo. Prueba una consulta de red sin conexión y revisa el mensaje.
4. Abre una conversación nueva con Entrenador Eco. Comprueba fuentes, tarjetas, metas, descartes y preferencia por cuenta. La desactivación de una fuente debe excluir sus datos del entrenador tras guardar.
5. En el planificador, inicia y detén el GPS. Repite al pasar a segundo plano. Comprueba la cancelación y la posibilidad de volver a activarlo. Verifica por separado que las indicaciones de una navegación activa conservan su funcionamiento.
6. Simula perder la conexión durante una función de red con datos de prueba. Confirma mensajes, cancelación y reintento manual. No intentes agotar la cuota pública. Los errores de sesión, límite, proveedor y timeout ya tienen comprobaciones locales.
7. Comprueba texto y voz, dictado editable, lectura, contexto opcional y acciones de 12C. Si la revisión física necesita nuevas inferencias reales, pide autorización separada o usa conversaciones existentes para verificar la interfaz.
8. Revisa las funciones existentes: Mapa, Actividad, Explorar, clima, capas, favoritos, navegación, metas, logros, informes PDF y Estudio creativo.
9. Revisa los cinco acentos, claro/oscuro, retrato y horizontal, teclado, safe areas, texto ampliado y VoiceOver. Verifica el orden de lectura y de foco, las etiquetas de acciones y el estado de carga de Perfil, Ajustes y Acerca de.
10. Ejecutar el guion reproducible de PERFORMANCE.md para arranque en frío y caliente, memoria, CPU, energía, GPS y fluidez. No registrar contenido personal. Las mediciones de la Mac quedan separadas de las trazas del iPhone. El protocolo de consumo de neuronas y sus ocho intentos requieren autorización independiente.

CoreDevice confirmó `localNetwork` conectado, actualización de EcoRuta 0.7.0 (24) a 0.7.0 (25) y lanzamiento de `com.ecoruta.app`. Se verificó la firma del paquete. No se ejecutó desinstalación ni borrado. Quedan pendientes la comprobación física, la verificación de datos y sesión y las mediciones nativas.

El propietario confirmó 87/87 comprobaciones físicas de EcoRuta 0.7.0 (25) y la conservación de sesión y datos. El desglose y las 364 comprobaciones acumuladas de las builds 21–25 están en QA.md.

El propietario restableció la detección de Instruments al reabrirlo. Se registraron tres capturas App Launch y una Activity Monitor por USB-C, dirigidas al Bundle ID de EcoRuta build 25. Consultar PERFORMANCE.md para resultados, metodología y alcance.

### Navegación inteligente · 11 comprobaciones físicas adicionales

El propietario confirmó 11/11 en el iPhone 15 Pro Max con la build 25. QA.md contiene el checklist completo, con seguimiento, voz, desviación y recálculo, pausa, bloqueo de 30 s, desconexión y recuperación, llegada y guardado. La pasada corresponde a validación funcional. Instruments conserva evidencias independientes de arranque y recursos; queda pendiente el perfilado por escenario. La navegación prolongada en segundo plano y la cobertura completa de mapas sin conexión quedan fuera de esta evidencia.

Cerradas oficialmente 12E y 12. El perfilado pendiente pasa a la Fase 15. La validación de segundo plano continuo y mapas offline completos requiere pruebas específicas.

### Checklist físico · NAV-A build 26

1. Confirmar apertura y conservación de sesión, favoritos, recorridos, estadísticas y conversaciones.
2. Planear una ruta real a pie con un giro y otra en bicicleta. Iniciar cada recorrido en un lugar seguro; en bicicleta, hacer cambios de pantalla con el vehículo detenido.
3. Observar la cámara en seguimiento y alternar 2D cenital y 3D inclinada. Comprobar que la vía y los créditos sean legibles y que la perspectiva vuelva a aplicarse al recentrar.
4. Caminar recto, detenerse y cambiar de dirección. Confirmar flecha fluida con rumbo fiable y punto sin rumbo; comprobar que la cámara evita rotaciones bruscas al detenerse.
5. Comparar zoom de aproximación a un giro y al alejarse en ambas modalidades, incluyendo tramos con giros cercanos.
6. Arrastrar y ampliar el mapa; confirmar vista libre hasta pulsar Centrar. Abrir Ruta completa y regresar al seguimiento.
7. Revisar la tarjeta de próxima maniobra, distancia y tiempos estimados. Verificar que coincidan con la voz en una maniobra real. Silenciar y reactivar la voz.
8. Pausar, reanudar y llegar. Confirmar la finalización y el resumen, grabando el recorrido solo si se desea.
9. Repetir en tema claro, oscuro y con otro color de acento. Revisar texto grande, VoiceOver, movimiento reducido, orientación horizontal y áreas seguras.
10. Registrar saltos, recortes o pérdida de fluidez con modalidad, ubicación aproximada y condición del GPS. Las mediciones instrumentadas de energía permanecen en Fase 15.

Instalación técnica verificada el 29 de noviembre de 2026. CoreDevice confirmó túnel conectado por `localNetwork`, build 25 antes de la actualización y EcoRuta 0.7.0 build 26 después. Firma de desarrollo válida y el perfil incluyó el dispositivo. Lanzamiento confirmado por CoreDevice. La instalación actualizó `com.ecoruta.app` sin desinstalación ni operaciones de borrado. La inspección visual en el iPhone y la comprobación de datos de usuario corresponden al checklist físico.

### Cierre funcional NAV-A

NAV-A queda cerrada funcionalmente. El propietario aprobó el checklist físico completo de EcoRuta 0.7.0 build 26 en iPhone 15 Pro Max: caminata y bicicleta, cámara dinámica, 2D/3D, zoom, flecha, vista libre, recentrado, ruta completa, voz, pausa, reanudación, llegada, modo oscuro, texto grande, VoiceOver y movimiento reducido. Confirmó conservación de la sesión y datos. La medición energética instrumentada sigue pendiente en Fase 15.

### Checklist físico · NAV-B build 27

1. Abrir y confirmar sesión, historial, estadísticas, favoritos y conversaciones.
2. Comparar bicicleta entre Parque Kennedy y Puente de los Suspiros. Buscar una alternativa. Si aparece, comparar métricas, tocar ambos trazados y verificar que la tarjeta y el énfasis visual cambian juntos. Probar también selección accesible desde la tarjeta.
3. Comparar caminata entre Parque Kennedy y Parque del Amor. Si el proveedor devuelve el mismo trazado, verificar que se conserve una sola opción de caminata.
4. Iniciar un recorrido. Verificar cámara, 2D/3D, zoom, flecha, vista libre, voz y recentrado. Probar pausa y reanudación.
5. Mantener EcoRuta visible y desconectar Internet en un punto seguro. Verificar GPS, trazado, distancia medida, tiempo, progreso y voz de maniobras disponibles. Algunas teselas pueden desaparecer.
6. Desviarse de forma segura sin conexión. Confirmar el aviso de que no se puede recalcular. Restaurar red y continuar con señal GPS válida. Verificar que se solicita una ruta una sola vez y que la distancia ya medida se conserva.
7. Probar señal imprecisa o detención, y verificar que el recálculo no se dispara por posiciones imprecisas. Revisar la indicación si se vuelve a la ruta original.
8. Finalizar y revisar recorrido y estadísticas. Confirmar estados claros en tema oscuro, texto grande y movimiento reducido.

La prueba se realiza en primer plano. Evitar manipular el teléfono mientras se pedalea.

CoreDevice verificó el transporte Wi-Fi `localNetwork`, la actualización firmada de EcoRuta 0.7.0 build 26 a build 27 y el lanzamiento con `com.ecoruta.app`. No se desinstaló la aplicación ni se ejecutaron operaciones de borrado. Pendiente el checklist físico de arriba para validar uso y datos en pantalla.

### Cierre funcional NAV-B

El propietario confirmó **30/30 comprobaciones físicas**, 0 no aplicables, en EcoRuta 0.7.0 build 27 sobre iPhone 15 Pro Max: conservación de datos 4/4, rutas alternativas 7/7, navegación sin Internet en primer plano 11/11 y regresión NAV-A 8/8. Confirmó selección de trazados, comparación, recuperación de red y recálculo. La evidencia automatizada de esa build fue 223 pruebas de aplicación y 28 del Worker. La continuidad en segundo plano se evalúa en NAV-C.

### Checklist físico · NAV-C build 28

- Confirmar inicio, sesión y datos. Iniciar una ruta con ubicación exacta y permiso Cuando se usa. Ver el aviso previo y el indicador de iOS al ocultar la aplicación. Probar permiso denegado, ubicación aproximada y revocación durante un recorrido, sin borrar datos.
- Caminata: en tres recorridos seguros, bloquear el iPhone durante **1, 5 y 15 minutos**. Incluir al menos una maniobra dentro de cada ventana. Tras desbloquear, comparar voz, trazado, progreso, distancia y tiempo activo. Registrar el GNSS disponible y cualquier hueco.
- Bicicleta: repetir **1, 5 y 15 minutos** en condiciones seguras, con el teléfono sujeto y sin manipularlo en movimiento. Detenerse para cambiar permisos, red o configuración y al revisar los resultados.
- Abrir otra app mientras EcoRuta está activa. Volver y verificar que el estado corresponde a la misma sesión. Repetir con música, llamada y Bluetooth. Confirmar que se interrumpe el aviso cuando corresponde y que los siguientes avisos válidos pueden oírse. Desconectar la salida Bluetooth sin alterar la sesión de ubicación.
- Desconectar Internet con ruta cargada, bloquear y recorrer un tramo. Desbloquear, verificar que se conservan geometría y métricas. Desviarse de forma segura y restablecer red. Verificar recálculo único al volver a EcoRuta con una ubicación reciente.
- Pausar y bloquear. Confirmar que no avanza la distancia ni el tiempo activo, y que cesa el indicador de uso al terminar otras solicitudes de ubicación. Reanudar, confirmar una sola llegada y guardar una sola vez.
- En una sesión de prueba aislada, forzar el cierre y reabrir. Confirmar recuperación pausada hasta el último registro disponible. No esperar rastreo continuo con el proceso terminado.
- Repetir en Modo de bajo consumo, señal imprecisa, tema oscuro, VoiceOver y movimiento reducido. Confirmar regresión de cámara NAV-A y comparación de rutas NAV-B.
- Instruments: medir CPU/memoria durante una ventana identificada de GPS activo y otra después de pausar; incluir auxiliares WebKit. Para energía y liberación del observador se necesita una traza utilizable por escenario. Registrar cobertura y resultado en PERFORMANCE.md sin copiar coordenadas personales.

CoreDevice confirmó por Wi-Fi `localNetwork` la actualización sobre EcoRuta 0.7.0 build 27 y la versión instalada 0.7.0 build 28. Firma válida con el mismo Bundle ID. El intento remoto de apertura se rechazó porque el iPhone estaba bloqueado; requiere desbloqueo. Se conserva la aplicación existente y no se ejecutaron operaciones de borrado.

### Cierre funcional NAV-C · build 28

El propietario confirmó **40/40 comprobaciones físicas** en el iPhone 15 Pro Max, con cero fallidas y cero no aplicables: conservación 4/4, caminata 7/7, bicicleta 6/6, GPS y segundo plano 7/7, conectividad 5/5, audio/permisos/interrupciones 6/6 y regresión 5/5. Aprobó pantalla bloqueada 1, 5 y 15 min, voz, Bluetooth, llamadas, recuperación, Modo de bajo consumo y trazado sin Internet. El recálculo requiere que EcoRuta vuelva a estar visible y tenga red y posición fiable. Energía, rendimiento por escenario y liberación instrumentada quedan en Fase 15.

### Checklist físico · NAV-D build 29

1. Abrir EcoRuta y comprobar cuenta, historial, favoritos, estadísticas y conversaciones.
2. Con Live Activities habilitadas en iOS, iniciar una caminata con al menos un giro. Verificar una sola actividad compacta. Mantener pulsada para revisar versión expandida. Con otra actividad simultánea, comprobar la presentación mínima si iOS la ofrece.
3. Bloquear el iPhone. Comprobar identidad visual, modalidad, próxima maniobra, metros de giro, distancia restante y llegada estimada cuando haya señal fiable. Confirmar que no aparecen calles, destino explícito, cuenta ni coordenadas.
4. Tocar la tarjeta o isla. Verificar que abre la misma sesión. Pausar desde la app, bloquear y verificar que dice pausa sin ETA. Reanudar y verificar que reaparecen métricas tras un fix válido.
5. Repetir en bicicleta en una ruta segura con el iPhone sujeto. Configurar y revisar con la bicicleta detenida. Comparar icono, giro y voz con la ruta real.
6. Perder conexión con ruta cargada. Verificar que la actividad indica sin conexión cuando iOS lo comunica. Desviarse con seguridad y comprobar el estado de ruta pendiente. Reabrir con red y GPS fiables para observar el recálculo.
7. Si iOS deja de actualizar, verificar que la tarjeta indica actualización pendiente y oculta estimaciones. Al recuperar señal, confirmar que los valores se vuelven a actualizar. No forzar apagados peligrosos en movimiento.
8. Confirmar llegada, finalizar y comprobar retirada de la actividad. Repetir con un final anticipado. Probar recuperación tras interrupción del proceso: la sesión vuelve pausada y se limpia la tarjeta anterior.
9. Desactivar Live Activities en Ajustes del sistema y verificar que el recorrido, el GPS y la voz siguen operativos. Comprobar claro, oscuro, texto grande y VoiceOver. Si hay un iPhone compatible sin Dynamic Island, revisar pantalla bloqueada y regreso a la app.

CoreDevice confirmó instalación inalámbrica de 0.7.0 build 29 sobre build 28 por `localNetwork`. Se verificaron las firmas y los perfiles de `com.ecoruta.app` y `com.ecoruta.app.NavigationWidget`. El lanzamiento remoto fue rechazado por bloqueo del iPhone. Quedan pendientes la apertura y el checklist NAV-D.

### Cierre funcional NAV-D y navegación inteligente avanzada

El propietario confirmó **46/46 comprobaciones físicas** en iPhone 15 Pro Max con EcoRuta 0.7.0 build 29, sin fallidas ni no aplicables: conservación 4/4, Dynamic Island 8/8, Live Activities 7/7, caminata y bicicleta 6/6, estados y ciclo de vida 10/10, accesibilidad y compatibilidad 5/5, regresión 6/6. NAV-A, NAV-B, NAV-C y NAV-D quedan cerradas funcionalmente. Conservan sus límites de sistema, conectividad y actualización local. El recálculo requiere volver a EcoRuta con red y posición reciente. Energía, fluidez, memoria total y liberación de recursos instrumentadas siguen en Fase 15.

### Checklist físico · Fase 13A build 30

1. Confirmar apertura, sesión principal, logo e icono. Verificar favoritos, colecciones, recorridos, metas, estadísticas, logros y conversaciones.
2. Abrir Perfil → Gestionar cuenta. Comprobar nombre, correo y estado verificado. Probar elegir y quitar foto local. Desde una cuenta de prueba independiente, verificar que no se muestra la foto de la cuenta principal.
3. Con una cuenta de prueba independiente, editar el nombre y comprobar que persiste tras cerrar e iniciar sesión. Probar sesión caducada o volver a autenticar cuando corresponda.
4. Cambiar la contraseña de esa cuenta con una contraseña actual errónea y luego correcta. Verificar que la anterior deja de autenticar. Probar recuperación desde correo de prueba.
5. Solicitar el cambio a otra dirección de prueba. Comprobar que el correo previo se conserva hasta confirmar el enlace. Volver a EcoRuta, actualizar el estado y verificar el acceso con el nuevo correo.
6. En Privacidad y datos, alternar historial y contexto con la cuenta de prueba. Confirmar que desactivar historial advierte antes de borrar conversaciones. Exportar sin opciones y con las opciones elegidas. Verificar que el JSON omite claves, credenciales y tokens.
7. **Solo con cuenta de prueba**, abrir el flujo de eliminación. Cancelar, intentar con texto de confirmación incorrecto y con clave equivocada, y finalmente eliminar. Confirmar que deja de autenticar y que los datos de la instalación y los de otra cuenta se conservan. No borrar la cuenta principal.
8. Revisar tema claro, oscuro, acentos, texto grande, VoiceOver y el teclado en Perfil, Cuenta y Privacidad.
9. Repetir una ruta breve con NAV-A/B/C/D, bloqueo y Live Activity. Comprobar que la navegación funciona tras volver al mapa.

CoreDevice verificó EcoRuta 0.7.0 build 30 después de actualizar por Wi-Fi sobre la build 29. Firma válida de aplicación y extensión. El iPhone estaba bloqueado y el sistema rechazó el lanzamiento remoto. Pendiente apertura física y checklist de 13A.

### Cierre funcional 13A · build 30

El propietario confirmó **61/61 comprobaciones físicas** en iPhone 15 Pro Max: conservación 6/6, perfil 8/8, cuenta y seguridad 10/10, privacidad/exportación 8/8, eliminación de cuenta secundaria 10/10, diseño/accesibilidad 7/7 y regresión de navegación 12/12. Cero fallidas y cero no aplicables. Confirmó correo de verificación, contraseña y recuperación, cambio de correo, exportación JSON nativa, eliminación de cuenta secundaria, VoiceOver y navegación. La Fase 13A queda cerrada funcionalmente.

### Checklist físico · Fase 13B build 31

1. Confirmar apertura, sesión, icono, favoritos, recorridos, estadísticas, objetivos, logros y conversaciones.
2. Abrir Perfil → Gestionar cuenta → Sincronización en la nube. Verificar el estado desactivado y que no se ofrecen botones de envío en esta build.
3. Sin Internet, crear, editar y retirar un favorito y una meta de prueba; verificar que los cambios locales sobreviven al cierre y reapertura de la app. No usar registros que se quieran conservar para las operaciones de eliminación.
4. Revisar tema claro/oscuro, texto ampliado y VoiceOver. Confirmar que privacidad y exportación siguen disponibles.
5. Probar un recorrido breve con la pantalla bloqueada y verificar Dynamic Island y Live Activities. El piloto de Firestore se valida por separado en el emulador y no se prueba con la cuenta real.

CoreDevice confirmó la actualización por `localNetwork`, firma válida de la app y extensión, build 31 instalada y lanzamiento de `com.ecoruta.app`. No se desinstaló EcoRuta. La build 31 incluye solo el estado desactivado de la nube.

## Fase 13B · Aprobación física

El usuario confirmó 56/56 comprobaciones de EcoRuta 0.7.0 build 31 en su iPhone 15 Pro Max, con 0 fallidas y 0 no aplicables. Datos 7/7, estado de sincronización desactivada 7/7, favoritos locales 9/9, metas 8/8, cuenta y privacidad 6/6, diseño y accesibilidad 7/7 y navegación 12/12. Se cierra el piloto de emulador con regresión física aprobada. La sincronización real entre dispositivos queda pendiente.

## Build 32 · Checklist físico Fase 13C

1. Abrir EcoRuta y comprobar que el splash y el mapa cargan. Verificar versión 0.7.0 build 32.
2. Abrir Perfil y verificar la sesión y el estado de correo. Entrar a Cuenta → Sincronización en la nube y comprobar el estado desactivado.
3. Comprobar favoritos y colecciones existentes. Abrir un favorito en el mapa, guardarlo o editarlo localmente y verificar su persistencia tras reabrir.
4. Revisar recorridos, estadísticas, metas, logros e informes anteriores. Verificar que se conservan las conversaciones y preferencias.
5. Planificar a pie y en bicicleta, iniciar, pausar y finalizar en una prueba segura. Revisar Live Activities, Dynamic Island y navegación de regreso a la aplicación.
6. Revisar tema oscuro, texto grande y VoiceOver en Perfil y Cuenta, incluida la pantalla de sincronización desactivada.

La prueba de dos clientes, conflictos y borrado es del emulador. El checklist de la build distribuida comprueba regresión física y el estado desactivado.

CoreDevice confirmó transporte `localNetwork` conectado y la actualización sobre 0.7.0 build 31. Verificó 0.7.0 build 32 con Bundle ID `com.ecoruta.app` y confirmó el lanzamiento. Se verificó la firma del paquete iOS y de su extensión. Queda pendiente ejecutar el checklist físico.

## Fase 13C · Aprobación física

El usuario confirmó 60/60 comprobaciones en EcoRuta 0.7.0 build 32 sobre iPhone 15 Pro Max, con 0 fallidas y 0 no aplicables. Conservación 7/7, centro de sincronización 8/8, favoritos y colecciones 9/9, metas y estadísticas 8/8, seguridad y privacidad 8/8, diseño y accesibilidad 7/7, navegación y Eco IA 13/13. Se cierra con validación técnica en el emulador y regresión física aprobada. La sincronización real entre dispositivos sigue pendiente.

## Build 33 · Checklist físico Fase 13D

CoreDevice actualizó 0.7.0 build 32 a build 33 por Wi-Fi con transporte `localNetwork`. Firma, Bundle ID `com.ecoruta.app`, versión y lanzamiento confirmados.

1. Abrir la app, confirmar sesión, correo verificado y avatar. Revisar Cuenta → Sincronización en la nube y confirmar estado desactivado.
2. Revisar Privacidad y datos, cancelar el diálogo de eliminación sin confirmar, y verificar que la sesión permanece activa. No usar la cuenta principal para probar eliminación.
3. Confirmar que se mantienen favoritos, colecciones, datos de recorridos, estadísticas, metas, logros, preferencias y conversaciones de Eco IA.
4. Probar Mapa, navegación, voz, pantalla bloqueada, Live Activities y Dynamic Island en una salida segura. Al volver, verificar que mapa y controles se recuperan.
5. Revisar modo oscuro, acentos, VoiceOver, texto ampliado y movimiento reducido. Comprobar Eco IA con una función local y revisar Explorar.
6. Cerrar y volver a abrir la app. Confirmar sesión y persistencia local.

El piloto con sincronización remota y baja de la cuenta secundaria tiene un [protocolo separado](SYNC_13D.md).

## Fase 13D · Cierre para EcoRuta 1.0

El usuario confirmó 65/65 comprobaciones físicas de la build 33 en iPhone 15 Pro Max, con 0 fallidas y 0 no aplicables. Conservación 7/7, cuenta y seguridad 8/8, sincronización 8/8, funcionamiento local y sin Internet 12/12, privacidad y eliminación 10/10, diseño y accesibilidad 7/7 y navegación y Eco IA 13/13. Acumulado de la Fase 13: 242/242.

Decisión aprobada: Firebase Spark y sincronización de producción desactivada. La Fase 13 se cierra para el alcance de EcoRuta 1.0. El piloto, sus reglas, pruebas y documentación se conservan. La activación y validación real entre dispositivos quedan aplazadas. La baja de Firebase Auth mantiene el flujo de confirmación y reautenticación, limpia los datos locales asociados al UID en esta instalación y conserva los datos compartidos y las copias externas. No se habilitan Firestore, Blaze ni Cloud Functions.

## Build 34 · Checklist físico Transporte

1. Abrir EcoRuta y verificar sesión, datos existentes y el estado desactivado en Perfil → Cuenta → Sincronización en la nube.
2. Abrir Explorar → Transporte. Buscar Bayóvar sin tilde, filtrar Metro y abrir su ficha. Repetir con Metropolitano y Paradero de bus. Revisar fecha, fuente, enlace de descarga y aviso de cobertura.
3. Con ubicación permitida, verificar cercanía y etiqueta «en línea recta». Denegar ubicación y comprobar que la búsqueda sigue disponible.
4. Desde una ficha, planificar caminata. Elegir origen, calcular, comprobar una ruta a pie y verificar que la aplicación identifica el destino como una estación o parada, sin horarios ni llegadas en vivo.
5. En Mapa → Capas del mapa, activar Transporte público y una capa ciclista. Ampliar un grupo, abrir un marcador y verificar símbolos, persistencia del selector y atribución.
6. Iniciar una navegación segura y verificar que el mapa activo omite las capas. Probar pantalla bloqueada, Live Activities y Dynamic Island. Volver al planificador y comprobar que restaura las capas elegidas.
7. Con modo avión, volver a Explorar y comprobar catálogo y fichas. Confirmar que una ruta nueva informa que requiere conexión.
8. Revisar tema claro y oscuro, tamaño de texto, VoiceOver y movimiento reducido. Comprobar Eco IA, Explorar general y favoritos.

CoreDevice confirmó instalación por Wi-Fi (localNetwork) sobre build 33, versión 0.7.0 build 34 y lanzamiento con Bundle ID com.ecoruta.app. Firma de la app y extensión verificada. Pasaron TypeScript, build web, sincronización Capacitor y compilación iOS.

## EcoRuta 2.0 · QA físico

- Desde Mapa, abrir Explorar Lima y Ayuda en el panel del planificador. Revisar las cinco preguntas, correo, redes y política.
- En el reporte, comprobar validación, vista previa editable desde el formulario y copia. WhatsApp no tiene enlace mientras no exista número.
- En la calculadora comparar 4,5 km, confirmar sustitución y revisar 60 min, 18 min y 0,9 kg. Probar sin Internet y confirmar que no se añade actividad.
- Buscar Parque Kennedy en Miraflores, comprobar foto y atribución. No confundir con homónimos.
- Activar capas de ciclovías, estacionamiento y reparación. Verificar ficha y atribución en San Isidro y Surco. Comprobar que se ocultan al iniciar la navegación y regresan al planificador.
- Revisar Impacto, retos de la semana, Estudio creativo y conservación de sesión/datos. Repetir modo oscuro, VoiceOver o TalkBack, texto ampliado y botón Atrás.

## EcoRuta académica · iOS build 37 y Android código 3

iOS 0.7.0 build 37 instalada y lanzada por CoreDevice sobre la build 36 con transporte `localNetwork`, sin desinstalación. Android Capacitor 1.0.0 código 3 compilado y abierto en el emulador API 36. El [checklist interactivo local](.artifacts/ecoruta-2.0/Checklist-academico-build37.html) distingue iPhone, Android nativo, web y AppCreator24. Permite guardar el progreso en el navegador y descargar los resultados. Marcar únicamente pruebas realmente ejecutadas.


## Aprobación física de iOS · Build 37

El propietario confirmó **45/45 comprobaciones físicas aprobadas** en el iPhone 15 Pro Max con EcoRuta 2.0 (iOS 0.7.0, build 37): conservación de datos 5/5, arquitectura académica 10/10, búsqueda y filtros 5/5, quiz funcional 7/7, calculadora y movilidad 8/8, y funcionalidades anteriores 10/10. Cero fallidas y cero pendientes. Build 37 aprobada por el propietario para la entrega académica en iOS.
