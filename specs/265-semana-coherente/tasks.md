# Tareas Spec 265
- [x] `datosSemanaPasada`: `primerKg`/`ultimoKg`, sueño, ánimo, agua, récords, cardio y meta de estudio (CA-3, CA-5, CA-6)
- [x] `lineasSemanaPasada`: línea de la meta de estudio (CA-6)
- [x] `sugerenciaSemana`: días cubiertos y comidas completas (CA-1, CA-2)
- [x] `sanearConstancia` conserva `firma` (CA-7)
- [x] `construirContextoSemana` y prompt: peso real y tendencia, sin peso si no hay o Físico oculto, líneas nuevas por área, reglas 8 y 9 (CA-3 a CA-6)
- [x] `firmaExplicacionSemana` y `explicarSemana` guarda la firma y lee las pestañas ocultas (CA-4, CA-7)
- [x] `MenuBienvenida`: parámetros nuevos de `datosSemanaPasada` y comparación de la firma (CA-5 a CA-7)
- [x] `__tests__/spec265.test.js` (CA-1 a CA-8)
- [ ] `npm run gate` al final (lo corre la sesión principal); esperados que cambian a propósito, abajo

## Hecho y desviaciones
- Los números de línea del plan se movieron por las specs 262 a 264: la explicación de Inicio está ahora en `MenuBienvenida.jsx` cerca de la línea 710 y el `useMemo` de la semana cerca de la 500. Mismo alcance.
- `MenuBienvenida` llama a `usePestanasOcultas()` junto a `useAreasActivas()` (paso 6 del plan).
- Esperado que cambia a propósito (CA-7): en `__tests__/spec116UI.test.js`, «con clave: muestra la explicación y la guarda para esa semana». Inicio recibe `areasActivas` por prop y el servicio firma con las áreas guardadas; el test ahora guarda esas mismas áreas (`guardarAreas(AREAS_SIN_CHECKIN)`) antes de pintar, y la entrada guardada lleva `firma: 'entreno,comida,agua,estudio|fisico'`.
- Ojo para la revisión: la firma se calcula en el servicio con `cargarAreas()` y en Inicio con `areas` (prop de App o `useAreasActivas`). En la app salen de la misma preferencia; si alguna vez Inicio recibiera otras áreas por prop, la explicación no se mostraría (vuelve el botón, sin llamada automática).
- No se actualizó `MEMORY.md` (queda para la sesión principal tras la revisión).
