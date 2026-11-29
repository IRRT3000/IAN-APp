# Spec 119: informe mensual (PDF de una página) y exportar a CSV

Esta spec cubre la idea 7 de `ideas-nuevas.md`. La pidieron el adulto mayor (quería llevarle a su médico una hoja con letra grande), QA y el gym avanzado (quería sus series en una hoja de cálculo). Todo se arma en el teléfono, sin IA ni red. ian lo aprobó en el grill-me del 2026-11-29 a las 18:43 UTC.

## Requisitos
- **RF-1. Dónde está.** En Configuración, debajo de «Respaldo», hay una sección nueva, «Informe y hoja de cálculo», con un selector de mes y dos botones: «Informe del mes (PDF)» y «Exportar a CSV». El selector ofrece el mes actual y los 11 anteriores, en formato «noviembre de 2026». Por defecto está el mes actual.
- **RF-2. Informe del mes.** Es una sola página A4 con letra grande (cuerpo de 14 pt o más, títulos de 20 pt o más), en blanco y negro y con buen contraste. Incluye:
  - Título «Informe de noviembre de 2026» y la fecha en que se generó.
  - **Entrenos:** días con entreno, sesiones de fuerza, minutos de cardio y los 3 ejercicios más hechos.
  - **Nutrición:** días con comida anotada y promedio de kcal y proteína en esos días, frente a la meta si existe.
  - **Agua:** promedio diario y días en que se cumplió la meta.
  - **Peso:** primer y último registro del mes, y la diferencia en kg con signo.
  - **Ánimo y sueño:** promedio de ánimo (1 a 5) y de horas de sueño, con los días registrados.
  - **Estudio:** minutos totales y las 3 materias con más minutos.
  - Pie: «Hecho con IXN. No sustituye la opinión de un profesional de la salud.»
  Las áreas sin datos en el mes muestran «Sin registros este mes» y no se ocultan, para que la hoja tenga siempre la misma forma.
- **RF-3. Compartir.** En el teléfono, el PDF se crea con `expo-print` (`printToFileAsync`) y se comparte con `expo-sharing`, como el respaldo. En la web se abre el diálogo de impresión del navegador sobre el mismo HTML (el usuario elige «Guardar como PDF»). El nombre es `informe-ixn-AAAA-MM.pdf`.
- **RF-4. CSV.** «Exportar a CSV» crea un archivo `ixn-AAAA-MM.csv` con una fila por registro del mes y estas columnas: `fecha, area, detalle, valor, unidad`. Por ejemplo:
  - `2026-11-03,fuerza,Press de banca serie 1,60 x 8,kg x reps`
  - `2026-11-03,cardio,Caminar,30,min`
  - `2026-11-03,comida,Arroz con pollo,650,kcal`
  - `2026-11-03,agua,,1500,ml`
  - `2026-11-03,peso,,72.4,kg`
  - `2026-11-03,animo,,4,1-5` y `2026-11-03,sueno,,7.5,h`
  - `2026-11-03,estudio,Matemáticas: Derivadas,45,min`
  El separador es la coma, los decimales usan punto (para que las hojas de cálculo los lean como números) y lleva BOM UTF-8 para que Excel muestre bien los acentos. Los textos con coma, comillas o saltos de línea van entre comillas dobles, con las comillas internas duplicadas. Un texto que empieza por `=`, `+`, `-`, `@`, tabulador o retorno lleva delante un apóstrofo, para evitar fórmulas inyectadas. Se comparte igual que el respaldo y en la web se descarga.
- **RF-5. Mes vacío.** Si el mes no tiene ningún registro, los dos botones avisan «Este mes no tiene registros» con `mostrarAlerta` y no crean archivo.
- **RF-6. Sin datos sensibles extra.** Ni el PDF ni el CSV incluyen fotos, la clave de Gemini ni apuntes de estudio. Las notas de ejercicio tampoco van.

## Criterios de aceptación
- **CA-1.** Con datos de prueba fijos de noviembre de 2026, `datosInformeMes` devuelve exactamente las cifras esperadas en cada área (días, promedios redondeados y top 3). Un mes sin datos da `vacio: true`.
- **CA-2.** `htmlInforme` contiene el título del mes, las 6 áreas y el pie. Un área sin datos muestra «Sin registros este mes». Todos los textos del usuario van escapados (`<script>` llega como `&lt;script&gt;`). El CSS fija `@page { size: A4 }`, un cuerpo de 14 pt o más y títulos de 20 pt o más.
- **CA-3.** `csvMes` da las filas del ejemplo de RF-4 para los datos de prueba, empieza con el BOM, usa punto decimal, escapa comas y comillas, y antepone `'` a `=SUMA(A1)` y a `-5 kg`. Solo incluye fechas del mes elegido.
- **CA-4.** En el teléfono (mocks), «Informe del mes» llama a `Print.printToFileAsync({ html })` y luego a `Sharing.shareAsync` con `mimeType: 'application/pdf'`. «Exportar a CSV» escribe el archivo y lo comparte con `text/csv`. En la web, el informe usa un `iframe` y su `print()`, y el CSV se descarga con un enlace. Un mes vacío muestra el aviso y hace 0 llamadas.
- **CA-5.** El selector de mes ofrece 12 meses, el actual primero, con nombres en español, en un `radiogroup` de chips con `aria-checked` (ver «Ajustes» del plan).
- **CA-7.** Ni el PDF ni el CSV contienen fotos (`uriFoto`), notas de ejercicio ni la clave de Gemini.
- **CA-6.** Gate en verde. En Chromium a 390 px, la sección cabe sin desbordar y el CSV descargado se abre con las columnas correctas. El video dura 30 s o menos.
