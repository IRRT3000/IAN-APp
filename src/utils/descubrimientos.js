/**
 * Descubrimientos: relaciones entre ánimo, sueño, entreno y estudio (Spec 088, RF-3). Lógica pura.
 * Se recorren todos los días de la ventana; un día sin entrada en el resumen cuenta como «sin entreno» y 0 min.
 * Inicio pasa solo el resumen del año en curso: la ventana nunca empieza antes del 1 de enero.
 */
import { esFechaValida } from './dateUtilsLocal';
import { hayActividad } from './actividadDias';
import { sumarDias } from './tendenciaPeso';

export const VENTANA_DIAS = 60;
export const MIN_POR_GRUPO = 7;
export const UMBRAL_SUENO = 7;
export const MAX_DESCUBRIMIENTOS = 2;
const UMBRALES = { animo: 0.5, estudio: 10, entreno: 15 };

const media = (lista) => lista.reduce((a, b) => a + b, 0) / lista.length;
const coma1 = (n) => String(Math.round(Math.abs(n) * 10) / 10).replace('.', ',');
const masMenos = (d) => (d > 0 ? 'más' : 'menos');
const puntos = (d) => `${coma1(d)} ${coma1(d) === '1' ? 'punto' : 'puntos'} ${d > 0 ? 'más alto' : 'más bajo'}`;

/** Compara la media de `valor` entre los días que cumplen `enGrupoA` y los que no. */
function comparar(dias, filtro, enGrupoA, valor) {
  const usados = dias.filter(filtro);
  const a = usados.filter(enGrupoA).map(valor);
  const b = usados.filter((d) => !enGrupoA(d)).map(valor);
  if (a.length < MIN_POR_GRUPO || b.length < MIN_POR_GRUPO) return null;
  return media(a) - media(b);
}

/**
 * @param {{ checkins: object, resumenPorFecha: object, hoy: string }} datos
 * @returns {{ dias: number, lista: Array<{ clave: string, texto: string, magnitud: number }> }}
 */
export function calcularDescubrimientos({ checkins, resumenPorFecha, hoy } = {}) {
  const vacio = { dias: 0, lista: [] };
  if (!esFechaValida(String(hoy ?? ''))) return vacio;
  const resumen = resumenPorFecha && typeof resumenPorFecha === 'object' ? resumenPorFecha : {};
  const notas = checkins && typeof checkins === 'object' ? checkins : {};
  const ayer = sumarDias(hoy, -1);
  const limite = [sumarDias(hoy, -VENTANA_DIAS), `${hoy.slice(0, 4)}-01-01`].sort().pop();
  const conDatos = [
    ...Object.keys(resumen).filter((f) => esFechaValida(f) && hayActividad(resumen[f])),
    ...Object.keys(notas).filter((f) => esFechaValida(f)),
  ].filter((f) => f >= limite && f <= ayer);
  if (conDatos.length === 0) return vacio;
  const inicio = conDatos.sort()[0];

  const dias = [];
  for (let f = inicio; f <= ayer; f = sumarDias(f, 1)) {
    const r = resumen[f] || {};
    const n = notas[f] || {};
    dias.push({
      entreno: Array.isArray(r.entrenamientos) && r.entrenamientos.length > 0,
      estudio: Math.max(0, Number(r.minutosEstudio) || 0),
      animo: Number.isInteger(n.animo) ? n.animo : null,
      sueno: typeof n.suenoHoras === 'number' ? n.suenoHoras : null,
    });
  }

  const conAnimo = (d) => d.animo !== null;
  const conSueno = (d) => d.sueno !== null;
  const duermeBien = (d) => d.sueno >= UMBRAL_SUENO;
  const entrena = (d) => d.entreno;
  const candidatos = [];
  const anadir = (clave, diferencia, umbral, texto) => {
    if (diferencia === null || Math.abs(diferencia) < umbral) return;
    candidatos.push({ clave, texto, magnitud: Math.abs(diferencia) / umbral });
  };

  const d1 = comparar(dias, (d) => conAnimo(d) && conSueno(d), duermeBien, (d) => d.animo);
  if (d1 !== null) {
    anadir('sueno-animo', d1, UMBRALES.animo,
      `Los días que duermes ${UMBRAL_SUENO} h o más, tu ánimo es ${puntos(d1)}.`);
  }
  const d2 = comparar(dias, conAnimo, entrena, (d) => d.animo);
  if (d2 !== null) {
    anadir('entreno-animo', d2, UMBRALES.animo,
      `Los días que entrenas, tu ánimo es ${puntos(d2)}.`);
  }
  if (dias.some((d) => d.estudio > 0)) {
    const d3 = comparar(dias, () => true, entrena, (d) => d.estudio);
    if (d3 !== null) {
      anadir('entreno-estudio', d3, UMBRALES.estudio,
        `Los días que entrenas estudias ${Math.round(Math.abs(d3))} min ${masMenos(d3)}.`);
    }
  }
  const d4 = comparar(dias, conSueno, duermeBien, (d) => (d.entreno ? 100 : 0));
  if (d4 !== null) {
    const pct = (grupo) => Math.round(media(grupo.map((d) => (d.entreno ? 100 : 0))));
    const bien = pct(dias.filter((d) => conSueno(d) && duermeBien(d)));
    const poco = pct(dias.filter((d) => conSueno(d) && !duermeBien(d)));
    anadir('sueno-entreno', d4, UMBRALES.entreno,
      `Cuando duermes ${UMBRAL_SUENO} h o más entrenas el ${bien} % de los días; si duermes menos, el ${poco} %.`);
  }

  const lista = candidatos
    .sort((a, b) => (b.magnitud !== a.magnitud ? b.magnitud - a.magnitud : a.clave < b.clave ? -1 : 1))
    .slice(0, MAX_DESCUBRIMIENTOS);
  return { dias: dias.length, lista };
}
