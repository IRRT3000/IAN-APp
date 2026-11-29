# Spec 111: Mensajes honestos y coherentes

Origen: el inventario en `/mnt/project-files/ixn-noche-2/pendientes-reparar.md`, sección 111. ian aprobó las recomendaciones el 2026-11-29:
- **D1. Inicio sin nada registrado:** sale «Aún no anotas comida hoy.» con el botón «Registrar comida». Nada de ánimo vacío.
- **D2. Más días de los de la meta semanal:** sale «Meta cumplida · 4 días» en lugar de «Semana 4/3».
- **D3. Agua:** desde el doble de la meta, el mensaje pasa a ser neutro (sin «Meta cumplida»), y se explica el tope de 10 L.

Esta spec va después de la 106, porque las dos tocan `NutricionView.jsx` y la 106 ya está hecha.

## 1. Objetivo
Que ningún texto diga algo falso ni contradictorio, y que los números y los plurales se lean como los escribiría una persona.

## 2. Requisitos
- **RF-1. Un solo mensaje de calorías.**
  - Si las kcal están dentro del margen de «cumplida» (`estadoMeta` = `cumplida`) pero por encima de la meta, ya no sale «+124 kcal sobre la meta». En su lugar sale «Meta cumplida (+124 kcal)».
  - Fuera del margen, por encima, sale solo «+X kcal sobre la meta» y no sale «Meta cumplida».
  - El texto lo da una función pura, `textoExcesoKcal({ kcal, meta, estado })`.
- **RF-2. «Vas al día» solo cuando es verdad.**
  - `siguienteAccion` recibe `kcal`, `metaKcal` y `comidasHoy`.
  - Sin ninguna comida hoy, y antes de las demás reglas de proteína y agua, la sugerencia es «Aún no anotas comida hoy.» con la acción «Registrar comida» (D1). Las reglas de perfil, regreso y entreno van antes, como hoy.
  - Si las kcal pasan del 110 % de la meta, el texto es «Hoy vas por encima de tu meta de calorías.» con la acción «Ver Nutrición». Nunca dice «Vas al día».
  - «Vas al día. Sigue así.» solo sale si hay comida registrada, las kcal no pasan del 110 % y no salta ninguna otra regla.
- **RF-3. Revisión semanal con una sola regla.**
  - `gastoAdaptativo.js:155-168` dice lo mismo en todos los casos: «Necesito al menos 4 pesos repartidos en 14 días o más.»
  - Después añade el estado: «Llevas N pesos en D días.»
  - Usa plurales correctos («1 peso», «te falta 1 día» o «te faltan 3 días»). Se acaba el «Te faltan 1».
- **RF-4. Plurales.**
  - Se crea `utils/plural.js` con `plural(n, singular, plural)` y `conNumero(n, singular, plural)`, que devuelve «1 serie» o «3 series». `textosPerfil.js` pasa a usar este archivo.
  - Se aplican en:
    - «Ver 1 serie» y «Ver 3 series» (`EntrenamientosView.jsx:182`);
    - «1 materia registrada» y «3 materias registradas» (`GestionMateriasModal.jsx:157`);
    - «tiene 1 sesión registrada» (`:108`);
    - «1 foto física registrada» (`DaySummaryModal.jsx:240`).
  - Después, un grep de `(s)` y `(es)` en textos visibles de `components/` y `utils/` no encuentra ninguno.
- **RF-5. Volumen con etiqueta.** El resumen de la tarjeta del ejercicio (`EntrenamientosView.jsx:86`) dice «volumen 72 kg», no solo «72 kg».
- **RF-6. Días pasados.** `DaySummaryModal.jsx:318` deja de decir «inmutables». El texto nuevo es «Aquí ves el resumen del día. Para corregir algo, ábrelo desde Entrenos, Nutrición o Físico.».
- **RF-7. Semana con más días (D2).**
  - Cuando los días entrenados son la meta o más, la fila dice «Meta cumplida · 4 días» (o «· 1 día»).
  - Por debajo de la meta sigue «Semana 2/3».
  - El nombre accesible coincide: «Esta semana: meta cumplida, 4 días».
- **RF-8. Un solo peso en la gráfica.** Con un solo punto, el texto es «Un registro en los últimos 90 días: 72 kg. Registra tu peso otro día para ver la evolución.», con la frase del rango que corresponda.
- **RF-9. Agua (D3).** En `TarjetaAgua`:
  - Entre el 100 % y menos del 200 % de la meta, sale «Meta cumplida».
  - Desde el 200 % y por debajo del tope, sale el texto neutro «Llevas X L hoy.», sin el check de meta.
  - En el tope (`MAX_AGUA_ML`, 10 L), sale «Llegaste al tope diario de 10 L.» y el botón «+» queda deshabilitado, como ya ocurre.
  - Las cifras usan `formatearCantidadAgua`.
- **RF-10. La fecha dice el año cuando no es el actual.** Los subtítulos de pantalla (`fechaEncabezado`) y las demás etiquetas de día que hoy usan `conAnio: false` muestran el año si la fecha es de otro año distinto del actual. Por ejemplo: «Sábado, 29 de noviembre de 2025».

## 3. Fuera de alcance
- Cambiar los nombres de los objetivos o la jerga (eso es la Spec 112).
- Textos de IA.

## 4. Criterios de aceptación
- **CA-1.** `textoExcesoKcal` devuelve:
  - para meta 2000, 2124 kcal y estado cumplida: «Meta cumplida (+124 kcal)»;
  - para meta 2000 y 2500 kcal: «+500 kcal sobre la meta»;
  - por debajo de la meta: null.

  En NutricionView no salen juntos «Meta cumplida» y «sobre la meta». Hay test de RNTL.
- **CA-2.** Tests de `siguienteAccion`:
  - con 0 comidas y 0 ml a las 20 h, devuelve el id `comida-pendiente` con «Aún no anotas comida hoy.»;
  - con 9000 kcal de 2950, devuelve `kcal-alta`;
  - con comidas dentro del margen, devuelve `al-dia`.

  Los casos de perfil, regreso, entreno, proteína, agua y estancamiento siguen como estaban, y sus tests no se rompen salvo que la regla nueva los adelante (eso hay que justificarlo).
- **CA-3.** Tests del texto de la revisión semanal con 0, 1, 3 y 4 pesos y con 10 días o con 14 días o más. Ningún texto dice «Te faltan 1» ni cambia la regla de un caso a otro.
- **CA-4.** Tests de `plural` y `conNumero`. Un grep de `\(s\)` y `\(es\)` en `components/` y `utils/` (sin contar los tests) no encuentra textos visibles.
- **CA-5.** En la tarjeta del ejercicio, el texto contiene «volumen 72 kg».
- **CA-6.** «inmutables» no aparece en `src/`.
- **CA-7.** Tests de la fila de la semana: con 4 días de 3 sale «Meta cumplida · 4 días»; con 2 de 3 sale «Semana 2/3».
- **CA-8.** Con un solo punto de 251 kg, el texto empieza por «Un registro».
- **CA-9.** Tests de `TarjetaAgua` con meta de 2 L: a 2 L sale «Meta cumplida»; a 4,5 L sale «Llevas 4,5 L hoy.» sin «Meta cumplida»; a 10 L sale el texto del tope.
- **CA-10.** `fechaEncabezado('2025-11-29')`, con hoy en 2026, devuelve el texto con «de 2025». Una fecha del año actual va sin año.
- **CA-11.** `npm run gate` pasa.
