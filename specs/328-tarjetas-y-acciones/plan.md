# Plan

Enmendar CLAUDE.md, .agents/design-team.md y spec296SinCajasNuevas con fixtures/cajasPermitidas.json para permitir solo agrupaciones aprobadas. Adaptar las tarjetas y acciones locales, la cabecera y el selector semanal, vistas de Nutrición y Entrenos y sus componentes y barras, acciones fijas de las demás áreas. Probar guardas y acciones.

Comparar en Playwright con los HTML originales de 326 y datos locales ficticios equivalentes. Conservar navegación, bienvenida y lógica de registro. Corregir hallazgos antes del commit.
Autorizar solo anillos, calendario, calorías con macros, agua, comidas del día, resumen de entrenos y las cuatro guías. Acotar las variantes mediante View para los grupos autorizados y Pulsable para las acciones locales. La guarda comprueba las agrupaciones por archivo y estilo. Conservar Editar y Borrar en cada registro y Buscar junto a Anotar comida. Probar foco y áreas de 44 × 44, selector y acciones con salto de fila a 320 px con texto grande.
Enmienda tras la revisión. La Tarjeta base aplica radio y borde del sistema anterior y Boton fija sus colores al cargar el módulo. Se mantienen intactos para evitar cambios en el resto de la app. Las variantes locales leen la paleta activa durante el render.
