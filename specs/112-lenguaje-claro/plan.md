# Plan: Spec 112, lenguaje claro

Va al final, después de la 111. Los archivos largos se leen con grep y solo por rangos. No se pasa prettier sobre archivos completos.

1. **`utils/textosObjetivo.js`** con `ETIQUETAS_OBJETIVO` y `etiquetaObjetivo`.
   - Para encontrar todos los sitios donde se muestra un objetivo, haz grep de `objetivo` en las vistas (`renderCabeceraLista.js:~119`, `PanelConfiguracionLateral.jsx:~439`, `onboarding/base.js:135-168`, `renderPaso4Objetivo.js`, `renderEscenaCelebracion.js:145`, `renderPasosMeta.js`, `utils/gastoAdaptativo.js`, `consejoDiario.js` (los textos visibles) y `textosPerfil.js`). Aplica la función solo a los textos visibles, nunca a comparaciones ni a lo que se guarda.
   - En `CATALOGO_OBJETIVOS`, el título visible pasa a ser `etiquetaObjetivo(id)` y el `tag` se quita, o pasa a ser una subcategoría que no repita el título; decide y anota. Los nombres accesibles de los radios también cambian.
2. **Alta (RF-2):** los textos de `renderPaso2Antropometria.js:33,83,172`, `useDerivadosOnboarding.js:66-70` (`clasificacionImc` devuelve la línea neutra; revisa dónde se pinta y si su color depende del nivel, y quita el color de alarma) y `renderEscenaCelebracion.js:127`.
3. **Palabras sueltas (RF-3):**
   - «CARBOHIDRATOS (G)» en los tres modales. Comprueba que cabe en la columna o cámbialo a «CARBOHIDR. (G)».
   - `MOMENTOS_DIA` sigue con sus valores. Crea `etiquetaMomento(valor)` (con `'Post-entreno'` → «Después de entrenar») y úsala en los chips de `ModalAnotarPeso`, en la báscula, en las tarjetas (`renderizarTarjetaCambio`) y en cualquier sitio donde se muestre `momentoDia`.
   - «Nuevo chequeo» en `renderCabeceraLista.js:145`.
   - «Tendencia» en `GraficaPeso.jsx:64-65`, también en su texto leído.
   - `DIAS_SEMANA_CORTO` con «Mi»: busca con grep dónde se usa y que quepa en las celdas (`SelectorSemanal`, mapa e Inicio). Si alguna celda es demasiado estrecha, deja «X» solo ahí y anótalo.
4. **Catálogo (RF-4):**
   - Antes de cambiar nombres, averigua cómo se agrupa el historial: `historialEjercicio`, `indexarHistoriales` y `recordsEjercicio` en `progresoEjercicio.js`, y si agrupan por `idEjercicio` o por el nombre normalizado.
   - Si agrupan por `idEjercicio` y los registros lo guardan, el cambio de nombre es seguro. Para que una tarjeta vieja muestre el nombre nuevo, al mostrarla se busca por `idEjercicio` en el catálogo.
   - Si agrupan por nombre, crea `nombreCanonicoEjercicio(nombre)`, que traduce un nombre viejo al nuevo con un mapa de `sinonimos`, y aplícalo en la clave de agrupación. Revisa también `ejercicioEstancado`, `objetivoSerie` y la tarjeta compartible.
   - `sinonimos` por ejercicio en `catalogoEjercicios.js`. La búsqueda del catálogo (`CatalogoEjerciciosModal`, función de filtro) compara el texto normalizado también con los sinónimos.
   - Comentarios de `plantillasRutina.js:14,61`.
   - Revisa todo el catálogo (100 ejercicios) en busca de más palabras en inglés y anótalas.
5. **Verbo (RF-5):** `siguienteAccion.js:49` y `consejoDiario.js`. Ajusta los tests que esperan «Empezar entreno».
6. **Placeholders (RF-6):** `ModalComidaManual.jsx:~334`, `ModalAnotarPeso.jsx:~87`, `LiveModeModal.jsx` (función `anterior`, que devuelve `'0'` en edición y sin dato) y los campos de fecha del alta (`CampoNumeroAlta`, que ahora usa `placeholder="—"`; pasa el placeholder como prop: «dd», «mm» y «aaaa», y «—» se queda solo para la estatura y el peso si se decide).
7. **Tests y cierre:** tests de cada CA, `npm run gate` y snapshots justificados. Capturas en Chromium del alta, de Físico, del catálogo con «pec deck» y de Nutrición manual. Video de 30 s o menos.

## Ajustes tras la revisión (mandan sobre el resto)
- **B1. El historial va por nombre.**
  - Los registros solo guardan `ejercicio`, el nombre. Por eso se aplica ya la opción del nombre canónico.
  - **Módulo hoja `utils/nombresEjercicio.js`.** Importa solo el catálogo, nunca `progresoEjercicio`, para no crear un ciclo de imports (ver `cardio.js:47`). Contiene:
    - `MAPA_NOMBRES_ANTERIORES`, generado desde `sinonimos`: nombre viejo normalizado → nombre nuevo;
    - `nombreCanonicoEjercicio(nombre)`.
  - **Dónde se aplica:**
    - dentro de `normalizarNombre` (`progresoEjercicio.js:31`), que cubre `indexarHistoriales`, `historialEjercicio`, `recordsEjercicio`, `objetivoSerie` (`:71`) y `ejercicioEstancado`;
    - en `imagenesEjercicios.js:112-130`, la búsqueda de la imagen;
    - en las claves de `rutinas.js:109-153`;
    - en `NotaEjercicio.jsx:69,105`: lee la clave nueva y, si no existe, la vieja;
    - en los recientes de `CatalogoEjerciciosModal.jsx:130`.
  - **Para mostrar:** las tarjetas, los recientes y el historial muestran `nombreCanonicoEjercicio(registro.ejercicio)`. No se reescribe ningún registro.
  - **Test:** un registro con «Flexiones de pecho (Push-ups)» y otro con «Flexiones de pecho» salen juntos en el historial, los récords, el objetivo y la imagen, y la nota guardada con la clave vieja se sigue viendo.
- **I2. Sitios de `objetivo`.**
  - **Se cambian** (solo el texto visible y el nombre accesible):
    - `renderizarTarjetaCambio.js:88`;
    - `PanelConfiguracionLateral.jsx:563`, con `etiquetaObjetivo(...)` antes del `toUpperCase()`;
    - `renderCabeceraLista.js:130`.
  - **No se tocan:**
    - `base.js:46,69`, `storage.js:41-62,565`, `metaNutricional.js`, `gastoAdaptativo.js:109`, `consejoDiario.js:9,130`, `renderPasosMeta.js:129,136`;
    - los prompts de Gemini, que conservan el valor interno.
- **I3. CA-1.** El grep se limita al contexto de objetivo. «Volumen» como volumen de carga se queda: `TarjetaCompartirEntreno`, `ModalProgresoEjercicio` y `EntrenamientosView`.
- **I4. Días de la semana.**
  - Una sola constante exportada, `DIAS_SEMANA_CORTO` (L, M, Mi, J, V, S, D), para `MonthBlock.jsx:77`, `SelectorSemanal.jsx:24` (que hoy usa su propio array empezando en domingo, así que hay que respetar el orden con un mapeo) y `motivacionEntrenos.js:12`.
  - Hay que comprobar en Chromium que «Mi» cabe en la celda más estrecha del mapa a 320 px. Si no cabe, en esa cabecera se usa «X» y se anota.
- **I5. Lista final de traducciones del catálogo (D3).** Los paréntesis en español (Gemelos, Glúteo, Cuerda, Mancuerna) se quedan.

  | Línea | Antes | Después |
  |---|---|---|
  | 80 | Aperturas en máquina (Pec Deck) | Aperturas en máquina |
  | 86 | Flexiones de pecho (Push-ups) | Flexiones de pecho |
  | 167 | Remo en polea baja (Gironde) | Remo en polea baja |
  | 203 | (Chin-ups) | Dominadas con las palmas hacia ti |
  | 302 | Hip thrust con barra | Empuje de cadera con barra |
  | 332 | Sentadilla Goblet con mancuerna | Sentadilla con mancuerna al pecho |
  | 389 | (OHP) | Se quita: Press militar de pie con barra |
  | 443 | Pájaros en máquina (Pec Deck inverso) | Aperturas inversas en máquina |
  | 611 | (Ab Roller) | Rueda abdominal |
  | 617 | (Russian Twists) | Giros rusos |
  | 641 | (Bicycle crunches) | Abdominales de bicicleta |
  | 647 | (Mountain climbers) | Escaladores |

  - Cada término en inglés queda en `sinonimos`, junto con el nombre viejo completo.
  - CA-4 pasa a decir: «ningún `nombre` contiene un término de esta lista».
- **I6. Búsqueda.**
  - El filtro de `CatalogoEjerciciosModal.jsx:97-110` normaliza acentos y mayúsculas, como `normalizarBusqueda` si ya existe, y busca también en `sinonimos`. Los ejercicios personalizados se tratan como `sinonimos: []`.
  - Test: «pajaros», «pec deck» y «goblet» encuentran sus ejercicios.
- **I7. Placeholders.**
  - Se cambian: `ModalPesoObjetivo.jsx:83`, `ModalAnotarPeso.jsx:99` y `ModalComidaManual.jsx:~334`.
  - Revisar con grep cualquier `placeholder="0"` en `ModalMetaNutricion` y `ModalAnalisisComida`.
  - En `LiveModeModal.jsx:884,902` solo cambia el `'0'` que devuelve `anterior()`.
- **I8. Tests que hay que ajustar por «Empezar ejercicio»:** `consejoDiario.test.js:262`, `siguienteAccion.test.js:27`, `cardioUI.test.js:326` e `inicioV2.test.js:49-58`.
- **I9. IMC.**
  - Sin IMC, la línea neutra no se pinta: `clasificacionImc` devuelve `''`, y `renderPaso2Antropometria.js:182` no pinta nada.
  - `imcClassificationText` deja de usar colores de alarma y pasa a `textSecondary`.
- **M10.** Se usa «CARBOHIDRATOS (G)» y se comprueba en Chromium a 320 px. Si desborda, se cambia a «CARBOHIDR. (G)» y se anota.
- **M12.** Los greps de los criterios excluyen `__tests__` y los comentarios.
- **Snapshots que cambian:** `caracterizacionCambioFisico` y `caracterizacionOnboarding`. Se justifican en `tasks.md`.
- **Re-revisión (menores):**
  - Añade un test que compruebe que una comida y una rutina con el mismo nombre no cambian, porque `normalizarNombre` también se usa en `comidasRecientes.js:46` y en `rutinas.js`.
  - `imagenesEjercicios.js` importa el módulo hoja; no copia el mapa.
  - Añade un test que compruebe que los nombres normalizados del catálogo siguen siendo únicos.
  - Notas: se guardan siempre con la clave canónica. Si existen la clave canónica y la vieja, gana la canónica.
