# Plan Spec 282

`constancia.js` (568 líneas), `MenuBienvenida.jsx` (869) y `EntrenamientosView.jsx` (1562) solo con grep y rangos. Sin claves guardadas nuevas: el plan solo se lee.

## 1. Siguiente acción (CA-1, CA-2)
`src/utils/siguienteAccion.js`:
- JSDoc (líneas 60-78): `@param {boolean} [d.descansoPlanHoy] - Spec 282: el plan en curso dice que hoy toca descansar` y `@param {number} [d.diasQuedanSemana] - Spec 282: días que quedan en la semana, hoy incluido`.
- Regla `entreno` (líneas 160-169): la condición añade `&& d.descansoPlanHoy !== true`. Dentro, `const quedan = Number.isInteger(d.diasQuedanSemana) && d.diasQuedanSemana >= 1 && d.diasQuedanSemana <= 7 ? d.diasQuedanSemana : null;` y `const texto = quedan !== null && faltan > quedan ? \`Aún no entrenas hoy. ${plural(quedan, 'Queda', 'Quedan')} ${conNumero(quedan, 'día', 'días')} en la semana.\` : \`…texto de hoy…\`;`.

`src/components/MenuBienvenida.jsx`:
- Importar `cargarPlanCero` de `../services/planCero` y `resumenPlan` de `../utils/planCero`.
- Estado `const [planCero, setPlanCero] = useState(null);` antes de la llamada a `siguienteAccion` (línea 421), junto a los demás estados del componente. El efecto que lo lee va junto al del borrador (líneas 285-296), con el mismo patrón: `useEffect(() => { let vivo = true; cargarPlanCero().then((e) => { if (vivo) setPlanCero(e); }).catch(() => {}); return () => { vivo = false; }; }, []);`. Inicio se monta en cada visita (comentario de la línea 284), así que tras entrenar el plan se vuelve a leer.
- En la llamada a `siguienteAccion` (líneas 421-457):
  - `descansoPlanHoy: resumenPlan(planCero, fechaHoy)?.descansoHoy === true,`
  - `diasQuedanSemana: Array.isArray(motivacion.semana?.dias) ? motivacion.semana.dias.filter((x) => x.fecha >= fechaHoy).length : undefined,`

## 2. Textos de la ventana (CA-3, CA-4)
`src/utils/constancia.js`:
- `textoVentana` (líneas 103-110): la rama `desdeInicio` (línea 108) pasa a `${verbo} ${conNumero(v.activos, 'día', 'días')} desde tu primer registro`. Comentario «Spec 282: sin denominador mientras la ventana es corta».
- `textoDiasActivosVentana` (líneas 151-157): tras la rama de `total === 1`, `if (v.desdeInicio) return conNumero(v.activos, 'día activo', 'días activos');`.
- `ContadorAnimado` de `TarjetaConstancia.jsx:113-119` corta la cifra por delante (`cifraVentana.slice(String(activos).length)`). Con «2 días activos» sigue valiendo. No se toca.

## 3. Entrenos (CA-5)
`src/components/EntrenamientosView.jsx:397-400`:
```js
const lineaVentanaEntrenos = useMemo(() => {
  const v = ventanaActividad({ fechas: fechasEntreno(entrenamientos), hoy: hoyDinamico });
  return v?.desdeInicio ? null : textoVentana(v, 'Entrenaste');
}, [entrenamientos, hoyDinamico]);
```
El comentario de la línea 396 añade «Spec 282 (CA-5): no mientras la ventana es corta (ya está la fila de la semana)».

## 4. Tests
`__tests__/spec282.test.js`:
- CA-1: `siguienteAccion` con meta 3, 1 hecho, sin ejercicios hoy y `descansoPlanHoy: true` → no da `entreno`. Sin él, sí. Render de `MenuBienvenida` (patrón de `spec123Inicio.test.js`) con `planCero` guardado (Sesión A ayer) → sin «Aún no entrenas hoy».
- CA-2: meta 4, 0 hechos, `diasQuedanSemana: 3` → «Aún no entrenas hoy. Quedan 3 días en la semana.». Con 5 quedan → «Te faltan 4 días esta semana.». Con meta 3, 0 hechos y 1 día → «Aún no entrenas hoy. Queda 1 día en la semana.».
- CA-3 y CA-4: `textoDiasActivosVentana` y `textoVentana` con `{ activos: 2, total: 8, desdeInicio: true }` y con la ventana completa. El caso de R3-22 con `ventanaActividad`.
- CA-5: render de Entrenos (patrón de `spec116UI.test.js:140`) con 4 días de historial → sin `linea-ventana-entrenos`. Con 20 días → «Entrenaste N de los últimos 14 días».
- Tests que fijan los textos viejos y se actualizan a propósito (anotar en `tasks.md`): `spec116Logica.test.js:47-49,71`, `spec182PulidoRonda2.test.js:21`, `spec136InicioTextos.test.js:127,233`, `spec116UI.test.js:107-111,140`, y los de `spec150Constancia.test.js` que esperen «N de M días activos» con la ventana corta (grep `días activos`). También `siguienteAccion.test.js:31,120` si sus casos traen `diasQuedanSemana` (hoy no lo traen, así que no cambian).
- Correr antes y después: `siguienteAccion`, `spec123Inicio`, `spec143Caminar`, `spec187MetasPendientes`, `spec203a206`, `spec257`, `spec116Logica`, `spec116UI`, `spec116App`, `spec136InicioTextos`, `spec150Constancia`, `spec182PulidoRonda2`, `spec277`, `spec278`, `spec125Plan` y `spec282`.

## Impacto en el resto de la app
| Qué se toca | Quién más lo usa (grep) | Qué podría romperse | Cómo se protege |
|---|---|---|---|
| `siguienteAccion` (dos datos opcionales) | Inicio, tests de la siguiente acción | Otras reglas que dependan del orden | Sin los datos nuevos, todo igual. En día de descanso, la regla se salta como cuando ya entrenó hoy. |
| Lectura del plan en Inicio | `services/planCero` (solo lectura) | Parpadeo de la tarjeta al llegar el plan | Hasta leerlo vale `null` (sin descanso). La tarjeta ya espera a `motivacion.cargado && datosCargados`. Si parpadea en las pruebas, se espera también al plan (anotar en `tasks.md`). |
| `textoVentana` / `textoDiasActivosVentana` | `TarjetaConstancia` (cifra y lectura), `EntrenamientosView`, consejo de la semana | Textos de otras pantallas que usen la fracción | Grep de los dos nombres: solo esos tres usos. La ventana completa no cambia. |
| Línea de Entrenos | `EntrenamientosView` | Perder un dato útil a los nuevos | La fila de la semana sigue. La línea vuelve a los 14 días. |
| Guardas de texto | `sinRachas`, `mensajesHonestos`, `spec112LenguajeClaro` | Palabras vetadas | Textos sin «racha» ni reproches. |
