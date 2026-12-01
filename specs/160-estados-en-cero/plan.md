# Plan — Spec 160

1. `NutricionView.jsx` (por rangos): bloque de estado vacío cuando `totalesDia` sea 0 y no haya comidas.
2. `inicio/AnillosDelDia.jsx`: texto «Anotar» y acción al tocar para ánimo y sueño sin dato.
3. Tests `__tests__/spec160EstadosCero.test.js`; revisar spec112 (textos) y los de anillos.
4. `npm run gate`, `MEMORY.md` y valorar `TROUBLESHOOTING.md`.

## Ajustes tras la revisión (CAMBIOS_REQUERIDOS)
- **Anillos (CA-2):** `textoCifraAnillo` (`utils/anillosInicio.js`) recibe una variante por clave: solo ánimo y sueño sin dato devuelven «Anotar»; el `VACIO` «–» compartido no cambia (Entreno sigue con «–», `anillosYLeyenda.test.js:123`). `etiquetaAccesible` pasa a «Anotar ánimo»/«Anotar sueño». «Anotar» no usa `ContadorAnimado` (no es cifra). El toque ya existe (`irACheckin`), y con la Spec 158 siempre tiene destino.
- **Nutrición (CA-1) definido:** el estado vacío se activa cuando el día NO tiene comidas (no cuando los totales son 0: una comida manual de 0 kcal cuenta). Se ocultan la cifra «0 kcal», la línea «X / meta kcal» y la fila de tres macros (`NutricionView.jsx` ~830-893) y la leyenda accesible correspondiente (~759); se muestra «Registra tu primera comida de hoy» (hoy) o «Sin comidas este día» (días pasados) con el botón de registrar, más «Meta: N kcal» en pequeño si hay meta. El resto (agua, revisión semanal, resumen semanal, la regla de la Spec 102 de comida sin kcal) no cambia. El anillo de Calorías de Inicio no se toca.
- **Tests a revisar/adaptar:** nutricionV2, metaDiariaCompleta, spec156CifrasVivas, tokensV3, pulidoVisual, nutricionManualUI, registroRapido, tarjetaAgua, mediaSemanal, spec123Inicio, anillosYLeyenda, spec136InicioTextos; snapshots que cambien se regeneran y se justifican.
- **Depende de la Spec 158** (destino del check-in). Orden: 158 → 160 → 159.
