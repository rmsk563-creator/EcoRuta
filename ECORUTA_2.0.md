# EcoRuta 2.0 · Entrega UTP · 7 de diciembre de 2026

«2.0» identifica la evolución de la experiencia y la rúbrica. Para distribución se conserva 1.0.0 como versión comercial candidata. La base iOS es 0.7.0 build 34. La actualización de desarrollo es build 35 y el código de versión Android de la segunda build candidata es 2.

## Evolución y demostración

El prototipo inicial explicaba la movilidad sostenible. La versión funcional conecta mapas y rutas reales con GPS, datos locales y navegación. La build 34 añadió estaciones y paraderos verificables. Esta actualización facilita la secuencia de la rúbrica desde el mapa existente y reúne Ayuda, incidencias y comparación ambiental.

1. Inicio (Mapa). Usar la búsqueda o el acceso «Explorar Lima». La página explica el objetivo en el panel del planificador. Se conservan las cinco pestañas habituales.
2. Explorar. Seleccionar Transporte, Parques u otra categoría, buscar un nombre y abrir «Ver ficha». Para una estación, probar «Bayóvar» sin tilde. La ficha muestra la fuente, cobertura y distancia en línea recta si hay ubicación. Usar el catálogo local en modo avión. Las rutas nuevas requieren conexión.
3. Detalle. Confirmar que el destino corresponde al distrito buscado. Las fichas mantienen los datos y acciones respaldados por las fuentes existentes. Se conserva el guardado desde las tarjetas y el planificador. No se añaden imágenes sin licencia verificable.
4. Acción. Pulsar «Cómo llegar», elegir origen o pedir GPS, solicitar las rutas y elegir modalidad. Iniciar navegación solo durante una prueba segura. Finalizar y revisar el resumen. Una consulta o simulación no se convierte en recorrido.
5. Ayuda. Acceder desde el encabezado móvil o barra lateral, y desde el panel de Inicio. Incluye cinco preguntas frecuentes, correo autorizado, política, redes, y reporte. Probar campos vacíos, completar una incidencia sintética y comprobar la vista previa. WhatsApp queda desactivado hasta que exista número oficial. Si se configura más adelante, el usuario revisa y envía el mensaje en WhatsApp.
6. Impacto → Calculadora ambiental. A 4,5 km, los supuestos constantes de 4,5 y 15 km/h producen 60 y 18 minutos. Con sustitución de automóvil confirmada se estiman 0,9 kg CO₂ con el factor existente de 0,20 kg/km. Estos supuestos no representan una ruta, pendiente, tráfico ni medición GPS. La modalidad inicial viene de las preferencias, y la selección de la calculadora es temporal. El cálculo funciona sin red ni escritura en el historial.

## AppCreator24 · aplicación existente

Inspección de solo lectura en el panel de la cuenta, 2 de diciembre. La app «EcoRuta» figura con paquete `ecoruta.ankt`. Su ficha pública de Play responde 404; eso no determina reservabilidad, titularidad ni compatibilidad con futuras actualizaciones. Mantener el identificador de esta app si se elige el envoltorio. El proyecto independiente de Capacitor conserva `com.ecoruta.app`. Elegir uno con Brian antes de registrar una primera versión en Play.

1. Entrar a Aplicaciones → EcoRuta → Secciones → Nueva sección. Elegir el globo («Sección de tipo web»). La opción «HTML» abre un editor distinto.
2. En «Título sección», poner EcoRuta. En «Web que se abrirá», usar https://rmsk563-creator.github.io/EcoRuta/ **después** de verificar que sirve React. El formulario termina en «Guardar». Dejar esa sección accesible como la pantalla inicial según el diseño de menú que elija el titular.
3. Revisar permisos GPS, enlaces externos, cookies y opciones de volver atrás si el panel o el APK los ofrece. Usar solo la ubicación durante uso. La app web aporta rutas hash e historial del navegador. Un envoltorio puede interceptar el botón físico; si su WebView no respeta el historial, usar las cinco pestañas y los enlaces de vuelta visibles. El comportamiento exacto se prueba en su APK. Conservar SQLite, voz nativa iOS, ubicación en segundo plano y Live Activities solo donde ya están implementados. En AppCreator24, los datos web dependerían de IndexedDB, y los enlaces de WhatsApp requerirían verificar el manejo de ventanas y enlaces externos.
4. Verificar las secciones de privacidad y publicidad antes de guardar o generar. AppCreator24 documenta SDKs y firma propios. No asumir ausencia de anuncios, acceso a ubicación por SDK o datos técnicos adicionales. No activar su servicio Adfree ni agregar SDK nuevos sin autorización.
5. Según la documentación oficial, «Nombre e icono» habilita APK y AAB. Descargar desde «Descargar App», luego comprobar paquete, versión y SDK objetivo en el archivo generado, firmante y compatibilidad con el tamaño de página requerido por Google Play. Instalar el APK de AppCreator24 para verificar WebGL/MapLibre, permiso GPS, retroceso, Firebase, persistencia, Eco IA y enlaces. El panel revisado no demuestra el resultado en Android ni la firma del AAB.

[AppCreator24](https://community.appcreator24.com/) · [API objetivo Google Play](https://support.google.com/googleplay/android-developer/answer/11926878)

## Publicación y tecnologías

GitHub Pages ya sirve EcoRuta 1.0.0 desde la rama de artefactos `gh-pages` y el enlace original. Fuente publicada: `8f509fbd7e2337fee5971dc8497b51489a8d3561`. Artefacto: `315c87c6388a0f8903feb496fb0680b8834f59ad`. `main` conserva `144c079`. Firebase reconoce el dominio y Geoapify aplica la restricción probada. Play y la firma definitiva de Capacitor quedan en pausa.

No se desplegaron Workers ni se cambió el plan Spark. No se activó sincronización. Eco IA conserva sus versiones y funciones previas. En Android Capacitor, el pronóstico remoto sigue deshabilitado porque el origen nativo no está admitido. En web y AppCreator24, la disponibilidad depende del origen público y de la WebView.

## Estado de las fases 14B–14D

- 14B: la cobertura parcial de infraestructura y reparación ciclista v2 está implementada. Queda pendiente su validación física y ampliar cobertura con fuentes verificadas.
- 14D: retos personales, Estudio creativo y borrador local de reportes implementados. La comunidad y el envío por WhatsApp siguen pendientes.
- 14C: Mapillary publica imágenes CC BY-SA y API. Verificar cobertura real en Lima, vigencia, atribución de autor y enlace, términos comerciales y token antes de integrar. La aplicación debería mostrar solo imágenes por lugar con cobertura demostrada y alternativa sin foto. No se solicitó token ni se activó un servicio. [Licencia](https://help.mapillary.com/hc/en-us/articles/115001770409-CC-BY-SA-license-for-open-data) · [API](https://help.mapillary.com/hc/en-us/articles/360010234680-Accessing-imagery-and-data-through-the-Mapillary-API)

## Configurar la clave web sin tocar iOS

En el directorio del proyecto, crear `.env.github-pages.local` con `VITE_GEOAPIFY_API_KEY=` seguido por la clave web. El archivo está ignorado por Git y Vite solo lo lee en modo `github-pages`. Conservar `.env.local` para los builds nativos. Para el workflow, añadir el valor como secreto de repositorio `GEOAPIFY_WEB_API_KEY` en GitHub → Settings → Secrets and variables → Actions. Evitar pegarlo en el chat o en archivos versionados. Las claves de cliente se incluyen en el JavaScript público; la protección es la restricción de origen en Geoapify. Verificar respuesta permitida con origen Pages y rechazo con un origen de prueba ajeno antes de publicar. La autorización de push y de Pages es condicional a estas pruebas, a añadir el dominio Firebase y a revisar el artefacto.

Este despliegue se compiló localmente con el archivo ignorado y se publicó en la rama de artefactos. Para revertir una futura publicación, conservar la fuente actual de Pages y republicar el último artefacto web validado en la rama de artefactos mediante un commit ordinario. Confirmar su SHA fuente, URL y disponibilidad. No cambiar la fuente a `main`.

## Mejoras adicionales locales

- La ficha de Parque Kennedy muestra una foto histórica revisada, con autor y CC BY-SA 3.0. Se comprueba nombre y cercanía a las coordenadas de Miraflores para excluir homónimos. Se sirve como archivo local, sin consulta a Wikimedia durante el uso. Las demás fichas conservan el mapa cuando no hay imagen verificada. [Fuente de la foto](https://commons.wikimedia.org/wiki/File:Parque_Kennedy_de_Miraflores.jpg)
- Impacto muestra dos retos semanales personales basados en recorridos GPS guardados, deduplicados y acotados a lunes–domingo. La acción de compartir logros abre el Estudio creativo existente. Los retos no otorgan XP adicional ni publican actividad. Los reportes se preparan localmente y pueden copiarse.
- Android Capacitor devuelve al usuario a la pantalla anterior mediante el historial de la WebView. Un enlace profundo sin historial vuelve al Mapa, y un diálogo abierto se cierra antes de navegar. Probar el comportamiento por separado en AppCreator24, que usa su propio contenedor.
- Infraestructura ciclista v2 añade sectores de San Isidro y Surco. El nuevo extracto incluye 815 segmentos cartográficos, 97 cicloparqueaderos y 30 puntos de reparación documentados por OSM. Las zonas son rectángulos de cobertura parcial, y «reparación» incluye talleres y autoservicio según etiqueta. Las capas se activan bajo demanda y se ocultan durante navegación activa. Cero consultas a Geoapify por cargar o filtrar dichas capas. [Procedencia, ODbL y archivos](public/infrastructure/lima-pilot-v2/NOTICE.md)
- Firebase aceptó el dominio autorizado. La clave web separada devolvió 200 en Pages y 401 desde un origen ajeno para geocodificación y estilo. La consulta de una ruta peatonal de control devolvió HTTP 200. Eco IA aceptó el preflight y el servicio meteorológico respondió 200 con el origen autorizado.

## Checklist de salida de la candidata local

1. **Safari macOS.** En ventana privada, abrir la vista sintética y enviar «¿Cuál es mi impacto de esta semana?». Esperar «Esta semana · Datos del dispositivo» y 0 recorridos. En el entorno autorizado, revisar la navegación al planificador desde Bayóvar, el zoom, el foco y el retroceso.
2. **iPhone disponible.** En la build instalada, comprobar GPS durante un desplazamiento seguro, pausa, reanudación y fin. Registrar batería, CPU y memoria con el protocolo de rendimiento. Los resultados de Chrome o WKWebView no cuentan como medición física.
3. **Android físico necesario.** Con el APK de prueba autorizado, comprobar GPS concedido y denegado, WebGL, reposo y regreso, retroceso y persistencia. El contenedor AppCreator24 requiere su propio APK para verificar el comportamiento. El APK de Capacitor no demuestra compatibilidad con ese contenedor.
4. **Autenticación.** Una sesión iniciada y una respuesta pública en Safari ya fueron confirmadas por el usuario. Quedan por comprobar restauración y resumen corregido en el entorno autorizado. La candidata local usa un emulador con datos sintéticos.
5. **Autorización antes de publicar.** Confirmar el SHA candidato y el artefacto actualmente servido, conservar una copia del artefacto de reversión y comprobar la configuración del origen público ya autorizado. Compilar con `npm run build:pages` y la configuración web restringida. Verificar que los enlaces y recursos resuelvan bajo `/EcoRuta/`, que el artefacto excluya secretos y emuladores y que pasen el smoke y las comprobaciones de los servicios para el origen autorizado.

### Comprobación local y reversión

Desde el worktree, compilar con `npm run build` y `npm run build:pages`. Ejecutar `python3 .artifacts/web-qa/final_pages_server.py` para servir solo `dist-pages` en loopback bajo `/EcoRuta/`. Para repetir WebKit, iniciar también la vista sintética de `.artifacts/safari-impact-618567b` según su README y ejecutar `swift .artifacts/web-qa/WebKitSmoke.swift`. Este ensayo usa una vista WKWebView de macOS con almacenamiento no persistente. No usa un perfil de Safari.

Disparadores de reversión tras una publicación autorizada: fallo persistente de carga en la URL original, configuración o autenticación inválida para Pages, falta de una función crítica aprobada o exposición de información. Conservar y republicar el artefacto anterior por un commit ordinario en la rama que Pages ya sirve. La última referencia registrada del artefacto público es `315c87c6`, asociada a `8f509fb`. Verificar de nuevo la referencia y la copia antes de realizar cambios. Tras revertir, comprobar URL, marcador SHA, navegación, recursos y disponibilidad. Una exposición confirmada requiere además retirar o rotar la credencial afectada con autorización. Nunca distribuir los artefactos sintéticos de QA.

## Cierre académico · 7 de diciembre

Alcance confirmado sobre las tres diapositivas disponibles. Inicio, Explorar y Ayuda tienen accesos directos en el menú principal. Inicio enlaza con Explorar, el quiz y la calculadora. La demostración usa Parque Kennedy para Inicio → Explorar → Detalle → Cómo llegar → Iniciar recorrido → Resultado, y Bayóvar para el acceso a pie al transporte público.

Las tres mejoras evaluadas son búsqueda y filtros con tarjetas y cero coincidencias, quiz de movilidad con validación, puntuación, explicación y repetición, y preferencias con calculadora de movilidad. En Mapa, los tiempos proceden de las rutas de Geoapify. El CO₂ se estima para la distancia de la ruta elegida y solo al activar la comparación con un viaje en automóvil de igual distancia. La tarifa no aplica a las modalidades activas y el costo total se identifica como no disponible. En la calculadora, la duración se estima con velocidades de referencia. Ninguna comparación agrega recorridos al historial. El catálogo de transporte carece de horarios, itinerarios a bordo y tarifas verificadas. Los reportes conservan validación, vista previa y copia; WhatsApp sigue pendiente de número oficial.

### Distribución académica

- iOS mantiene `com.ecoruta.app`. La cuenta gratuita se usa para pruebas en el iPhone. App Store queda para otra etapa.
- Android Capacitor conserva `com.ecoruta.app`, versión 1.0.0, código 3. El APK de depuración sirve para prueba directa. El AAB técnico no tiene firma de carga definitiva.
- GitHub Pages queda preparado bajo `/EcoRuta/` y requiere aprobación explícita antes de actualizar la rama de artefactos.
- AppCreator24 conserva `ecoruta.ankt`. Tras autorizar la actualización, abrir la app existente en el panel, editar o añadir una sección Web con la URL HTTPS de Pages, colocarla como entrada y revisar permisos de ubicación si el panel los ofrece. Conservar identidad, paquete y firmante. En Nombre e icono seleccionar APK y, si se necesita para Play, AAB. Descargar desde el panel y comprobar paquete, versión, API objetivo, firmante, anuncios y compatibilidad con páginas de 16 KiB. Probar la WebView en Android. La app Capacitor no prueba el comportamiento de ese contenedor.
- Play Console requiere una cuenta titular autorizada, verificación, AAB firmado, ficha, clasificación, acceso para revisión si procede, política de privacidad, Seguridad de los datos y validación de requisitos del binario. El alta cuesta US$25. Una nueva cuenta personal sujeta a prueba cerrada necesita 12 participantes durante 14 días antes de solicitar acceso a producción. Entregar APK directo, web y evidencia de pruebas al profesor si la tienda no está disponible para la fecha.

[Alta de Play Console](https://support.google.com/googleplay/android-developer/answer/6112435) · [Pruebas para cuentas personales](https://support.google.com/googleplay/android-developer/answer/14151465) · [Ayuda de AppCreator24](https://community.appcreator24.com/home)


## Aprobación física de iOS · Build 37

El propietario confirmó **45/45 comprobaciones físicas aprobadas** en el iPhone 15 Pro Max con EcoRuta 2.0 (iOS 0.7.0, build 37): conservación de datos 5/5, arquitectura académica 10/10, búsqueda y filtros 5/5, quiz funcional 7/7, calculadora y movilidad 8/8, y funcionalidades anteriores 10/10. Cero fallidas y cero pendientes. Build 37 aprobada por el propietario para la entrega académica en iOS.

## Publicación académica web verificada

Se publicó EcoRuta 2.0 en la [URL original](https://rmsk563-creator.github.io/EcoRuta/) con el código `4713059` y el commit de Pages `0ef1a68`. La reversión conserva la rama actual de artefactos y puede restaurar `315c87c6`. Véase el [resultado del smoke en producción](QA.md). La actualización de AppCreator24 debe completarse con acceso al panel. El APK nativo ya está preparado para instalarse directamente en Android.
