# Fase 14A · Transporte público

Auditoría del 29 de noviembre de 2026. El alcance es encontrar una estación o un paradero y planificar el acceso a pie. El catálogo es un extracto cartográfico parcial de Lima y Callao. No incluye horarios, llegadas, frecuencias, vehículos, tarifas ni itinerarios en transporte público. La ubicación puede corresponder a una plataforma o al centro cartográfico de una estación y no confirma el acceso peatonal, accesibilidad o estado operativo.

| Fuente | Disponibilidad, cobertura y decisión |
| --- | --- |
| ATU · Geovisor SIT | El geovisor lista Metro Línea 1, Metropolitano y corredores, y declara recorridos concesionados al mes de enero de 2026. Ofrece opciones de descarga. La fecha corresponde al contenido publicado, no a llegadas. El portal de datos abiertos declara reutilización y redistribución en general. No se verificó una licencia comercial específica del conjunto geográfico descargable ni un contrato estable de API. Se usa como referencia, sin republicar su dataset. |
| Metro de Lima | Línea 1 publica estaciones y horarios. El operador de Línea 2 publica sus cinco estaciones de la Etapa 1A y comunicados de servicio. Se usan para contrastar cobertura y nombres. No se verificó licencia de redistribución comercial o cuota de API para los datos de los operadores. No se incorporaron sus horarios ni comunicados. |
| Metropolitano y corredores | El geovisor y los canales ATU permiten consulta pública. El registro de un paradero no permite afirmar qué corredor pasa, si hay servicio o cuándo llega. No se integraron transbordos ni asociaciones de rutas sin datos reutilizables validados. |
| GTFS / GTFS-Realtime | Se consultaron ATU, el geovisor y catálogos de feeds. No se verificó un feed de Lima público, vigente y con licencia de reutilización comercial explícita para Schedule o Realtime. Informes de GPS transmitido a ATU no equivalen a un feed público. Alternativa futura: solicitar a ATU un feed y términos por escrito, comprobar datos, cobertura, cadencia, distribución y cuotas. |
| OpenStreetMap | Fuente cartográfica incorporada, a partir del PBF de Perú de Geofabrik. ODbL 1.0 admite uso comercial con atribución y obligaciones de compartir bajo la misma licencia la base derivada cuando corresponde. El extracto distribuido se mantiene separado, con descarga y fuente visibles. Sin llamadas a Overpass ni teselas públicas de OSM durante el uso. |
| Geoapify | MapLibre visualiza el mapa existente y el planificador usa Geoapify Routing a demanda. Places ofrece categorías de transporte pero no se usa para este catálogo. El plan publicado es 3.000 créditos/día y hasta 5 solicitudes/s, sujeto a atribución y términos vigentes. No se contrató nada. |

[Geovisor SIT](https://geovisor.atumovilidad.pe/) · [Datos Abiertos ATU](https://sistemas.protransporte.gob.pe/DatosAbiertos) · [Línea 1](https://www.lineauno.pe/estaciones/) · [Línea 2](https://metrolima2.com/linea-2/) · [Mobility Database](https://mobilitydatabase.org/) · [Transitland](https://www.transit.land/documentation/atlas/) · [Extracto de Geofabrik](https://download.geofabrik.de/south-america/peru.html) · [Licencia y atribución OSM](https://www.openstreetmap.org/copyright) · [Geoapify](https://www.geoapify.com/pricing/) · [Routing](https://apidocs.geoapify.com/docs/route-planner/routing/)

## Uso y costes

- Explorar → Transporte busca localmente por nombre, filtra por tipo, muestra la distancia en línea recta si se autorizó ubicación y abre una ficha. El mapa del planificador tiene una capa opcional agrupada. Los marcadores indican Metro, Metropolitano y paraderos. La capa de transporte se retira durante navegación activa, junto con el resto del mapa del planificador.
- El catálogo empaquetado funciona sin Internet en iOS. En la web, se puede consultar sin red tras cargar los recursos de la app. Las teselas y una ruta nueva necesitan red.
- Consultar, buscar y filtrar el catálogo consume cero solicitudes de Geoapify. Cada cálculo nuevo hacia un punto de transporte solicita una ruta de caminata, aproximadamente un crédito en condiciones normales antes de recálculos. Ejemplos: 10 y 100 caminatas nuevas pueden sumar alrededor de 10 y 100 créditos, respectivamente. Las teselas del mapa, las rutas alternativas solicitadas y los recálculos tienen su propio coste y comparten cuota. Estos valores son estimaciones.

Geoapify publica que el plan Free permite producción comercial dentro de cuotas, prestaciones y atribución. Sus términos remiten a limitaciones del plan. Confirmar las condiciones aplicables al proyecto antes de una publicación comercial. [Precios y atribución](https://www.geoapify.com/pricing/) · [Términos](https://www.geoapify.com/terms-and-conditions/)

## Prueba de proveedor

Una solicitud controlada a Geoapify Routing en modo caminata hacia Bayóvar devolvió HTTP 200, 485 m, 504,39 s y geometría MultiLineString. Es un cálculo puntual desde una coordenada pública de prueba. La entrada peatonal, el trazado en terreno y el rendimiento del iPhone se comprueban por separado.

## Reproducibilidad

El catálogo de distribución es `src/data/transit/lima.json`. Para regenerarlo, descargar el PBF de Perú y su MD5 de Geofabrik, instalar PyOsmium en un entorno Python y ejecutar `python scripts/extract-transit.py /ruta/peru-latest.osm.pbf src/data/transit/lima.json`. El proceso verifica el MD5 publicado, acota el área, selecciona etiquetas y relaciones de transporte de OSM, excluye plataformas genéricas y agrupa variantes cercanas de nombre. La cobertura depende del etiquetado; las estaciones o paraderos ausentes no se completan manualmente con datos supuestos.

El extracto es del 29 de noviembre de 2026 (21:21:19 UTC), con MD5 de origen `7f8feb28463dfb5ab3b49475b4cfba10`. El archivo descargable ocupa aproximadamente 87 KiB. Contiene 31 puntos de Metro, 27 del Metropolitano y 1.330 paraderos con nombre. Son objetos del extracto, no un inventario oficial ni un conteo de instalaciones en servicio. La ficha puede mostrar hasta tres paradas de otra modalidad a 250 m en línea recta, sin confirmar conexiones operativas.

## Pruebas

249 pruebas de aplicación, incluidas las integraciones de Firebase Emulator Suite y cuatro pruebas nuevas de transporte, más 28 del Worker y cuatro grupos Swift. Se verificó integridad de datos, búsqueda sin tildes, orden de cercanía, filtros y transferencia de un destino al planificador a pie sin consultar Geoapify Places. El renderizado real de aglomeraciones, la accesibilidad visual y el rendimiento en movimiento son parte del checklist físico.
