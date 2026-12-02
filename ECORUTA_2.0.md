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

Pages todavía entrega el HTML anterior con script.js. El build preparado para /EcoRuta/ sirve la aplicación en el entorno local. Firebase aún no autoriza el dominio público. Los controles previos a publicar siguen siendo autorizar ese dominio, restringir una clave Geoapify específica, verificar la sesión y los servicios con ese origen y obtener aprobación para push y Pages. La ficha, firma y permisos del firmante Android se confirman con Brian. El AAB sin firma no se puede subir como versión final. Las indicaciones de Google Play y seguridad de datos siguen en [RELEASE_1.0.md](RELEASE_1.0.md).

No se desplegaron Workers ni se cambió el plan Spark. No se activó sincronización. Eco IA conserva sus versiones y funciones previas. En Android Capacitor, el pronóstico remoto sigue deshabilitado porque el origen nativo no está admitido. En web y AppCreator24, la disponibilidad depende del origen público y de la WebView.

## Siguiente alcance

- 14B: ampliar el piloto ODbL de ciclovías y estacionamientos, validar zonas y reutilizar Ciclismo en Explorar para servicios. No duplicar la capa existente.
- 14D: los logros ya se comparten desde el Estudio creativo. Los retos nuevos pueden usar métricas locales de recorridos guardados. Los reportes deben conservarse como acción voluntaria y quedar separados de una futura comunidad.
- 14C: Mapillary publica imágenes CC BY-SA y API. Verificar cobertura real en Lima, vigencia, atribución de autor y enlace, términos comerciales y token antes de integrar. La aplicación debería mostrar solo imágenes por lugar con cobertura demostrada y alternativa sin foto. No se solicitó token ni se activó un servicio. [Licencia](https://help.mapillary.com/hc/en-us/articles/115001770409-CC-BY-SA-license-for-open-data) · [API](https://help.mapillary.com/hc/en-us/articles/360010234680-Accessing-imagery-and-data-through-the-Mapillary-API)

## Configurar la clave web sin tocar iOS

En el directorio del proyecto, crear `.env.github-pages.local` con `VITE_GEOAPIFY_API_KEY=` seguido por la clave web. El archivo está ignorado por Git y Vite solo lo lee en modo `github-pages`. Conservar `.env.local` para los builds nativos. Para el workflow, añadir el valor como secreto de repositorio `GEOAPIFY_WEB_API_KEY` en GitHub → Settings → Secrets and variables → Actions. Evitar pegarlo en el chat o en archivos versionados. Las claves de cliente se incluyen en el JavaScript público; la protección es la restricción de origen en Geoapify. Verificar respuesta permitida con origen Pages y rechazo con un origen de prueba ajeno antes de publicar. La autorización de push y de Pages es condicional a estas pruebas, a añadir el dominio Firebase y a revisar el artefacto.

La publicación web se retoma cuando estén disponibles esas configuraciones. Tras recibirlas, estimar 30–60 min para comprobar origen, build, publicación y recorrido web, sujeto al estado de GitHub Pages. Mantener `main` y el URL original. La publicación de Play y la firma definitiva de Capacitor quedan en pausa.

## Mejoras adicionales locales

- La ficha de Parque Kennedy muestra una foto histórica revisada, con autor y CC BY-SA 3.0. Se comprueba nombre y cercanía a las coordenadas de Miraflores para excluir homónimos. Se sirve como archivo local, sin consulta a Wikimedia durante el uso. Las demás fichas conservan el mapa cuando no hay imagen verificada. [Fuente de la foto](https://commons.wikimedia.org/wiki/File:Parque_Kennedy_de_Miraflores.jpg)
- Impacto muestra dos retos semanales personales basados en recorridos GPS guardados, deduplicados y acotados a lunes–domingo. La acción de compartir logros abre el Estudio creativo existente. Los retos no otorgan XP adicional ni publican actividad. Los reportes se preparan localmente y pueden copiarse.
- Android Capacitor devuelve al usuario a la pantalla anterior mediante el historial de la WebView. Un enlace profundo sin historial vuelve al Mapa, y un diálogo abierto se cierra antes de navegar. Probar el comportamiento por separado en AppCreator24, que usa su propio contenedor.
- Infraestructura ciclista v2 añade sectores de San Isidro y Surco. El nuevo extracto incluye 815 segmentos cartográficos, 97 cicloparqueaderos y 30 puntos de reparación documentados por OSM. Las zonas son rectángulos de cobertura parcial, y «reparación» incluye talleres y autoservicio según etiqueta. Las capas se activan bajo demanda y se ocultan durante navegación activa. Cero consultas a Geoapify por cargar o filtrar dichas capas. [Procedencia, ODbL y archivos](public/infrastructure/lima-pilot-v2/NOTICE.md)
- Firebase aceptó el dominio autorizado. La clave web separada devolvió 200 en Pages y 401 desde un origen ajeno para geocodificación y estilo. La consulta de una ruta peatonal de control devolvió HTTP 200. Eco IA aceptó el preflight y el servicio meteorológico respondió 200 con el origen autorizado.
