# Verificación

Las cuatro guías reutilizan las acciones de registro. Las lecturas notifican si fallaron para evitar confundir una carga fallida con un primer registro. Se probaron días pasados, filtros, historial y carga.
En la primera comparación, Estudio y Nutrición ocultaban la acción bajo el pie. Ahora la guía aparece tras el selector. En Entrenos empieza en y491 y el botón principal queda visible a 844. El enlace a planes se alcanza desplazando.
El comparador de capturas reúne 24 pares. Incluye ambos temas a 390 × 844 y 390 × 920. Estudio, Físico y Nutrición vacía toman como referencia el patrón de Entrenos. La app mantiene los márgenes seguros y el pie fijo. Las diferencias restantes incluyen iconos, cifras con separador de miles, papeleras y elementos de calendario que se alcanzan desplazando.

## Pruebas y revisión

La única ejecución de `npm run gate` pasó lint y se detuvo en Jest con 6082 pruebas correctas de 6148. Se repitieron solo los 66 casos fallidos y pasaron todos. De ellos, 52 requerían normalizar CRLF en cuatro lectores de estilos. Los demás cubrían el nuevo diseño de botones, barras y métricas, el foco, las metas y la espera de datos de Inicio. El empaquetado de Android y el escaneo de secretos pasaron por separado.

Se verificó que Estudio avisa si solo se recuperó parte de los datos y que la guía emite un solo pulso. En Nutrición una lectura fallida impide añadir comidas sobre un historial desconocido.
La revisión final aprobó el reintento de carga de comidas, la protección de escrituras y el pulso único de Nueva sesión. Pasaron las siete pruebas nuevas, ESLint en los archivos corregidos y el empaquetado con el código final.
