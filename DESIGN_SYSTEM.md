# Design System de EcoRuta

La aplicación conserva los cinco destinos de la navegación, el logotipo y los recursos nativos originales. La identidad visual usa la paleta de Apariencia mediante las variables CSS existentes. El color de acento apoya el estado y las acciones, acompañado de texto, iconos o estados accesibles.

| Elemento | Implementación |
| --- | --- |
| Espaciado | Incrementos de 4, 8, 12, 16 y 24 px en `src/design-system.css`. |
| Tipografía | Títulos fluidos desde 1,65 a 2,35 rem. El chat reserva espacio al mensaje y mantiene un encabezado compacto. |
| Controles | Objetivo de 44 px en los controles principales, etiquetas accesibles y foco visible. |
| Temas | Variables de superficie, texto y acento del tema activo. |
| Eco IA | Mensajes con jerarquía por autor, compositor que crece con el texto, panel modal de historial y acciones con iconos Lucide. |
| Adaptación | Columnas limitadas en pantallas amplias. Títulos con salto de línea, prioridades de espacio en formatos estrechos, safe areas y área visible del teclado. |
| Movimiento | Preferencia de movimiento reducido respetada por las transiciones nuevas. |

La revisión de esta etapa se concentra en Eco IA y en ajustes de Explorar, Actividad, Perfil e Impacto. Mapa, navegación, acceso, informes, Estudio creativo y ajustes mantienen sus componentes especializados. La revisión física de teclado, texto ampliado y lectores de pantalla sigue pendiente.

Chrome comprobó cinco pantallas a nueve tamaños, con 45 comprobaciones sin desbordamiento de la página. A 390 px, los cinco acentos pasaron con fuente de 20 px. El compositor quedó visible bajo un teclado simulado. Queda pendiente revisar accesibilidad con VoiceOver, contraste de componentes sobre teselas reales y comportamiento de teclado y safe areas en WKWebView. La reorganización profunda de Mapa e Impacto se reserva para una iteración posterior.

La revisión de producción de Eco IA utiliza la compilación local con el Worker público. Los resultados del flujo autenticado se registran en QA.md, diferenciados de los estados de invitado y las pruebas de emulación.

Tras el despliegue se comprobó la pantalla local de Eco IA en modo invitado a 390, 768 y 1.440 px, con tema claro y oscuro. El compositor quedó visible y no hubo desbordamiento ni excepciones de JavaScript. Los mensajes y las acciones de una conversación real requieren la validación de sesión.

### Voz de Eco IA en la Fase 12B

El compositor muestra un micrófono cuando existe un reconocedor local. El panel presenta el estado de escucha, duración, nivel medido de micrófono y transcripción parcial. Los controles de lectura se sitúan junto a Copiar. Su presencia depende de las voces locales disponibles. El panel reutiliza las superficies, colores, texto e iconos existentes, con controles de 44 px y sin transición del medidor al reducir movimiento.

### Acciones de Eco IA · 12C

Una tarjeta por propuesta, con título breve, gesto de confirmación y estados de carga, error y resultado. Las tarjetas separan origen y destino, modalidades y paradas. El gráfico de Impacto tiene una etiqueta y valores legibles. Se conservan el tema, tokens de color, controles de 44 px, teclado, módulos de voz y movimiento reducido. El mapa de paradas se carga bajo demanda.

### Perfil de movilidad y Entrenador Eco · 12D

Formulario agrupado en perfil, intereses y fuentes. Las tarjetas combinan icono, título, detalle, progreso cuando está disponible y una acción explícita. El descarte tiene etiqueta accesible y acción separada. La cuadrícula pasa de una a dos columnas a 600 px. Conserva temas, tokens, foco, objetivos táctiles de 44 px y lectura lineal. La pantalla inicial del chat conserva el título al abrir una conversación vacía.

### Fase 12E · Respuestas locales y recuperación

Eco IA presenta accesos locales como tarjetas con título, botón de apertura explícita y descarte, reutilizando los estilos y objetivos táctiles de Acciones. Mantiene el composer disponible para acciones locales con sesión restaurada y sin Internet. La carga diferida de Perfil, Ajustes y Acerca de usa el estado de espera común. Las pruebas de navegación y temas se adaptaron a la carga asíncrona. VoiceOver, fluidez y texto ampliado en la build 25 quedan pendientes de revisión física.
