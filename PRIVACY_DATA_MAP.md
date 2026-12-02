# EcoRuta · Inventario técnico de datos (12E)

| Flujo | Datos | Destino y control |
| --- | --- | --- |
| Cuenta | Correo, contraseña en los formularios correspondientes, identidad y token de sesión | Firebase Authentication. El Worker de Eco IA recibe el token en Authorization y utiliza UID verificado y hash de UID para el contador. El modelo no recibe ese token ni datos de cuenta adjuntos por la app. |
| Eco IA | Texto libre enviado y, al activar contexto, hasta seis turnos previos autorizados | Worker de Cloudflare y Workers AI. El texto escrito puede incluir datos personales. Se excluyen los turnos de comandos y estadísticas locales reconocidos. Los resultados locales nunca se añaden automáticamente. |
| Historial Eco IA | Conversaciones y preferencias de contexto | Historial desactivado por defecto, aislado por UID en SQLite/IndexedDB. Conversaciones temporales en memoria. Control de borrado local. Fuera de la copia general. |
| Voz | Audio, texto reconocido y texto que el usuario elige escuchar | Dictado iOS exige modo local y permisos del sistema; audio de captura en memoria. Texto en borrador y se envía solo al confirmar. Lectura con voces locales disponibles. |
| Movilidad | GPS activo, trazas, tiempos, favoritos, colecciones, puntos frecuentes, metas, XP y logros | SQLite, IndexedDB o preferencias locales según plataforma. Geoapify recibe el texto de búsqueda y las coordenadas necesarias cuando se usan sus funciones. El modelo no recibe estas fuentes como adjuntos. Los mapas solicitan teselas y pueden revelar zona aproximada de visualización al proveedor. |
| Clima | Una de las zonas públicas de Lima | Worker ambiental revalida con MET Norway mediante puntos fijos, sin GPS del usuario. La caché meteorológica es de zonas, no de usuarios. |
| Personalización | Modalidad, intereses, distancia, tiempo, intensidad, consentimientos, descartes y accesos internos | Perfil voluntario por UID. SQLite/IndexedDB. Usa fuentes locales cuando están autorizadas y no consulta proveedores en segundo plano. Restablecer o eliminar perfil no borra otras funciones. |
| Exportaciones | Datos incluidos por elección, PDFs, PNG y copias JSON | Generación local. Compartir utiliza navegador u hoja del sistema a elección del usuario. Los archivos exportados pueden conservar coordenadas o información visible según la configuración. El perfil y los chats no se incluyen en copias generales. |
| Operación | Contadores y metadatos técnicos | Sin logs propios del contenido, tokens ni coordenadas. Cada proveedor puede tratar metadatos operativos según sus términos. La aplicación no inspeccionó registros privados de producción. |

Cloudflare documenta compromisos de no entrenamiento y retención limitada para inferencia estándar, además de excepciones de seguridad, legales y de funciones con estado, y metadatos operativos. Firebase y Geoapify tienen políticas propias. Revisar configuraciones y base jurídica antes de entregar la declaración de privacidad, un flujo de eliminación de cuenta o las etiquetas de App Store. Este inventario es técnico y no constituye una certificación. [Cloudflare](https://developers.cloudflare.com/workers-ai/platform/data-usage/) · [Firebase](https://firebase.google.com/support/privacy) · [Geoapify](https://www.geoapify.com/privacy-policy/) · [MET Norway](https://api.met.no/doc/TermsOfService)

Las comprobaciones de build 25 confirmadas por el propietario incluyen privacidad y controles. En calibración solo se autorizaron consultas sintéticas. No se exportan conversaciones, historial, estadísticas, credenciales o tokens. Las futuras trazas de Instruments deben exportar agregados sin datos personales.

El diagnóstico temporal registra en el navegador un contador, lecturas agregadas de saldo y resultados técnicos. El informe exporta estado HTTP, latencia y tamaño de respuesta cuando están disponibles. Las trazas brutas de Instruments pueden contener datos del dispositivo. Se guardan en la Mac y se documentan solo agregados de EcoRuta.

### Fase 13A

Firebase Authentication trata identidad y sesión. El avatar se guarda localmente en Preferences por UID. Chats y perfil de movilidad siguen separados por UID en SQLite/IndexedDB. Las exportaciones personales excluyen credenciales y dejan foto/conversaciones y registros compartidos fuera por defecto. Al eliminar una cuenta, EcoRuta retira esos datos aislados del dispositivo tras confirmación de Firebase. Las copias exportadas, correos y datos compartidos se gestionan aparte. ACCOUNT_13.md describe retención y límites.
