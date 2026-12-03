# EcoRuta 1.0.0 · Entrega para Brian

**Paquete Android propuesto y configurado** `com.ecoruta.app`. `versionName=1.0.0`, `versionCode=1`, Android objetivo API 36, mínimo API 24. Usa el código de la build iOS 34 como base. La ficha pública de ese paquete devolvió 404, lo cual no confirma disponibilidad ni titularidad. Brian debe verificarlo en Play Console antes de asociar la primera carga. Si ya existe un registro, comprobar su propietario y el último código de versión con Brian.

**Nombre de ficha** EcoRuta

**Descripción corta** Planifica rutas a pie y en bici y descubre lugares de Lima.

**Descripción completa**

EcoRuta te ayuda a desplazarte por Lima a pie o en bicicleta. Busca lugares, compara rutas por distancia y duración estimadas, y guarda tus destinos favoritos. Explora parques y lugares de interés, consulta estaciones y paraderos del catálogo y planifica cómo llegar caminando.

Registra tus desplazamientos compatibles, revisa tu historial y consulta tus estadísticas. Si confirmas que un trayecto activo reemplazó un viaje en automóvil, EcoRuta muestra una estimación del CO₂ evitado y su metodología.

Tus favoritos, recorridos, metas y preferencias se guardan en el dispositivo. Puedes usar las funciones principales sin crear una cuenta. Eco IA requiere una cuenta verificada, Internet y disponibilidad del servicio. El catálogo de transporte es cartográfico y de cobertura parcial. La app no ofrece horarios en vivo ni recorridos completos en transporte público.

**Categoría sugerida** Mapas y navegación. Idioma principal español. Completar con Brian ficha de desarrollador, contacto, clasificación, público objetivo, acceso para revisión, declaración de anuncios y Seguridad de los datos. La ficha de Play debe describir el binario que se suba y cualquier SDK añadido.

## Material de ficha

- Icono de 512 × 512 derivado del AppIcon original. PNG en el directorio local de entrega.
- Las capturas con prefijo Android proceden del emulador y sirven como selección para la ficha. Las de prefijo Web documentan el sitio y no acreditan el binario Android. Verificar en Play Console formatos y cantidad solicitados.
- Política prevista: https://rmsk563-creator.github.io/EcoRuta/privacidad.html. Incluye el enlace de baja por navegador en `/EcoRuta/#/profile/privacy`, requiere cuenta y reautenticación. La URL de la política se considera disponible solo después de que el despliegue dé HTTP 200 y el flujo web se pruebe.
- En Seguridad de los datos, revisar correo/token de autenticación, búsquedas o coordenadas transmitidas para mapas y rutas y el texto enviado voluntariamente a Eco IA. Los datos de movilidad persistentes son locales y la sincronización remota está desactivada. Confirmar declaración de socios/procesadores, finalidad, retención aplicable y contacto público antes de enviar. El formulario depende también de SDK, envoltorio y declaraciones del titular de Play Console.

## Capacitor · Método recomendado

Desde el proyecto, con Java 21, SDK 36 y Android Studio o herramientas de línea de comandos:

```sh
npm ci
npm run build:android
npx cap sync android
cd android
./gradlew :app:assembleDebug :app:bundleRelease
```

El APK debug se usa para emulador o pruebas controladas. El AAB release sin clave es un candidato técnico. Para subirlo hace falta firma de carga. Tras autorización del propietario, Brian puede usar Android Studio → Build → Generate Signed Bundle / APK → Android App Bundle → módulo app → seleccionar la clave de carga que corresponda → release. Mantener almacén y contraseña fuera de Git. Conservar la huella, la custodia de la clave y el acceso a la ficha. Play App Signing gestiona la firma de distribución; la firma debug no sustituye a la clave de carga.

## AppCreator24 · Alternativa condicionada

1. Cuando el sitio público esté verificado, crear una aplicación Android llamada EcoRuta en el panel. Revisar desde el inicio el identificador que permite establecer o asigna el servicio; no asumir que coincide con `com.ecoruta.app`.
2. Abrir la gestión de secciones y añadir una sección de página web que cargue la URL HTTPS de EcoRuta dentro de la aplicación. El tipo y las etiquetas exactas del panel autenticado deben comprobarse allí. Dejar EcoRuta como sección inicial y evitar menús, anuncios o SDK adicionales si el panel permite quitarlos.
3. En General Info → General, configurar un enlace de privacidad visible. Si existe un control de geolocalización para la sección, habilitar únicamente ubicación durante uso y probar la solicitud de permiso desde la web.
4. En Name and Icon, configurar icono original, versión y salida APK + AAB. Guardar para regenerar, abrir la página de descarga y obtener ambos. Inspeccionar manifiesto, `applicationId`, API objetivo 36, compatibilidad de bibliotecas nativas con páginas de 16 KiB, permisos y huella de la firma.
5. Instalar el APK de prueba y validar GPS, WebGL/MapLibre, Firebase con correo, IndexedDB después de cerrar, descargas, enlaces, Eco IA y gestión de permisos. Una WebView genérica no incluye los plugins de Capacitor. El audio, el almacenamiento, los archivos y las cookies dependen de su implementación. Confirmar la política de firma de AppCreator24 y si se puede migrar la ficha a una build Capacitor futura. Si incluye SDK de anuncios o seguimiento, actualizar política y Seguridad de los datos antes de distribuir.

[Documentación de AppCreator24](https://community.appcreator24.com/) · [Requisito de API de Google Play](https://support.google.com/googleplay/android-developer/answer/11926878) · [Páginas de 16 KiB](https://developer.android.com/guide/practices/page-sizes) · [Requisitos de privacidad y baja de cuenta](https://support.google.com/googleplay/android-developer/answer/10144311)

## Web · Publicación pendiente de autorización

- El candidato `npm run build:pages` usa base `/EcoRuta/` y navegación hash. La web anterior sigue sirviendo el URL original.
- En Firebase Authentication → Settings → Authorized domains, autorizar `rmsk563-creator.github.io`. Verificar sesión, correo y baja con cuenta secundaria. En GitHub Actions hacen falta los secretos web de Firebase y Geoapify declarados en el workflow. Las claves públicas de cliente se incluyen en el bundle por diseño. Restringir la clave web de Geoapify al origen público y asignar una clave distinta al cliente nativo cuando corresponda. Las URL públicas de Eco IA y ambiente entran desde `.env.github-pages`. Publish solo con pruebas de endpoints y orígenes aprobadas.
- Conservar `main`. Tras autorización para push y Pages, subir el cambio revisado desde `develop/mobile-app`, verificar el modo de Pages y ejecutar el workflow existente o usar la rama de artefactos `gh-pages` si se aprueba ese método. Registrar referencia y artefacto anterior para revertir. Comprobar la portada, enlaces hash, política, mapa, rutas, Explorar, Firebase y Eco IA autenticado desde la URL final.
- Ninguna cuenta de servicio, `.env.local`, clave de firma o secreto de Worker debe entrar al push o artefacto.

## Diferencias por plataforma

| Área | iOS build 34 | Android Capacitor 1.0.0 | Web |
| --- | --- | --- | --- |
| Persistencia | SQLite, preferencias nativas | SQLite, preferencias nativas | IndexedDB y preferencias del navegador |
| GPS | Mediante Capacitor y puente Swift para navegación activa | Mediante plugin de Capacitor en primer plano | Permiso del navegador en un origen seguro |
| Navegación con pantalla bloqueada | Puente iOS y funciones nativas validadas por fases | Sin servicio Android en segundo plano | Depende del navegador; sin servicio en segundo plano |
| Live Activities y Dynamic Island | Funciones propias de iOS | Sin estas funciones | Sin estas funciones |
| Eco IA | Firebase verificado y Worker | Firebase verificado y Worker; voz sujeta a disponibilidad local | Firebase verificado y Worker; voz sujeta al navegador |
| Pronóstico | Worker meteorológico existente | Panel de pronóstico remoto desactivado en el build por origen rechazado | Worker acepta el origen público |
| Importación y exportación | Archivos y compartir nativo | Archivos y compartir nativo, sujeto a QA | Selector y descargas del navegador |

En cuentas personales nuevas, Google puede requerir una prueba cerrada con 12 participantes durante 14 días antes de solicitar producción. La entrega del AAB y la instalación de prueba son hitos distintos de la aprobación de Google. [Requisitos de prueba](https://support.google.com/googleplay/android-developer/answer/14151465)

## Evidencia del candidato · 1 de diciembre de 2026

- Chrome con build de producción servido bajo `/EcoRuta/`: portada, mapa, Explorar, Impacto, Eco IA y Privacidad. Sin desbordamiento horizontal en las vistas probadas de 390, 768 y 1440 px. Mapa y dos rutas reales HTTP 200. El ajuste de atribución mantiene acceso a los créditos sin cubrir el zoom.
- Android 16 arm64 en emulador: APK final instalado y abierto. WebView de origen local seguro, GPS con posición sintética, mapa real, búsqueda real, dos rutas HTTP 200, Transporte, favorito guardado y recuperado después de reiniciar, base SQLite presente y Eco IA en estado correcto para invitado. Pendientes cuenta autenticada, una respuesta real de Eco IA en Android, dispositivo físico, accesibilidad física, archivos y navegación en movimiento.
- ABI nativas de 64 bits: segmentos ELF de SQLCipher alineados a 16 KiB. `zipalign` y firma debug del APK verificados. Bundle release sin firma de carga. Una comprobación de alineación no equivale a ejecutar el binario con tamaño de página de 16 KiB.
- 249 pruebas de aplicación y 28 del Worker. Ambas compilaciones web (Pages y nativa), TypeScript, sincronización Capacitor y Gradle exitosa. La regresión del piloto Firebase descubrió una carrera entre la confirmación de un borrado y la apertura de otra generación. Se acotó la operación a la generación observada y se verificaron las dos peticiones concurrentes para una misma generación. El piloto sigue excluido de los dos artefactos.
- La web pública todavía sirve la versión anterior. Geoapify y el pronóstico devuelven HTTP 200 para Pages; Eco IA devuelve HTTP 204 en preflight. Firebase confirma que el dominio Pages aún no está autorizado. La clave actual de Geoapify respondió también a un origen ajeno; crear una clave web separada con restricción de origen antes de publicarla. Mantener la configuración instalada del iPhone y acordar la estrategia de clave Android antes de distribución.
- Artefactos y huellas en `.artifacts/ecoruta-1.0.0/`. El APK de prueba y el AAB local contienen la configuración pública de cliente. Se verificó que los artefactos excluyen credenciales administrativas, archivos de entorno y el piloto de Firestore.

## Alcance de la candidata web 2.0

El smoke de WKWebView macOS corresponde a la candidata web local, con Auth sintético en la prueba de impacto semanal. La build 36 de iOS figura como instalada y abierta en el registro previo. El APK 1.0.0 código 2 fue probado en emulador. Quedan pendientes Android físico, el APK específico de AppCreator24 y la firma de distribución. Véase [checklist de salida y reversión](ECORUTA_2.0.md).
