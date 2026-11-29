/**
 * Spec 119: cifras del informe mensual. Lógica pura: sin AsyncStorage y con fechas locales en texto
 * (`AAAA-MM-DD`), nunca `toISOString` ni `new Date('AAAA-MM-DD')`.
 */
import { esCardio } from './cardio';
import { nombreCanonicoEjercicio } from './nombresEjercicio';
import { obtenerFechaLocal, NOMBRES_MESES_COMPLETOS } from './dateUtilsLocal';

export const MESES_INFORME = 12;
export const MATERIA_ELIMINADA = 'Materia eliminada';

const RE_MES = /^(\d{4})-(\d{2})$/;

/** «2026-11» → «noviembre de 2026»; '' si la clave no es válida. */
export function etiquetaMes(clave) {
  const m = RE_MES.exec(String(clave ?? ''));
  if (!m) return '';
  const indice = Number(m[2]) - 1;
  if (indice < 0 || indice > 11) return '';
  return `${NOMBRES_MESES_COMPLETOS[indice].toLowerCase()} de ${m[1]}`;
}

/**
 * El mes de `hoy` y los 11 anteriores, del más reciente al más antiguo.
 * @param {string} [hoy] Fecha local `AAAA-MM-DD`.
 * @returns {Array<{ clave: string, etiqueta: string }>}
 */
export function mesesDisponibles(hoy = obtenerFechaLocal()) {
  const [anioTexto, mesTexto] = String(hoy).split('-');
  let anio = Number(anioTexto);
  let mes = Number(mesTexto);
  if (!Number.isInteger(anio) || !Number.isInteger(mes) || mes < 1 || mes > 12) {
    return mesesDisponibles(obtenerFechaLocal());
  }
  const lista = [];
  for (let i = 0; i < MESES_INFORME; i += 1) {
    const clave = `${anio}-${String(mes).padStart(2, '0')}`;
    lista.push({ clave, etiqueta: etiquetaMes(clave) });
    mes -= 1;
    if (mes === 0) {
      mes = 12;
      anio -= 1;
    }
  }
  return lista;
}

/** ¿La fecha es de este mes? (`fecha.startsWith('2026-11-')`). */
export const esDelMes = (fecha, mes) => typeof fecha === 'string' && fecha.startsWith(`${mes}-`);

const numeroFinito = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

const redondear1 = (n) => Math.round(n * 10) / 10;

const porNombre = (a, b) => String(a).localeCompare(String(b), 'es');

/** Mapa → top 3 por valor (desc) y luego por nombre. */
const top3 = (mapa, campo) =>
  [...mapa.entries()]
    .sort((a, b) => b[1] - a[1] || porNombre(a[0], b[0]))
    .slice(0, 3)
    .map(([nombre, valor]) => ({ nombre, [campo]: valor }));

const lista = (v) => (Array.isArray(v) ? v : []);
const mapa = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

/** Nombre de una materia por id, o «Materia eliminada». */
export const nombreMateria = (materias, id) => {
  const m = lista(materias).find((x) => x?.id === id);
  const nombre = String(m?.nombre ?? '').trim();
  return nombre || MATERIA_ELIMINADA;
};

function entrenosDelMes(entrenamientos, mes) {
  const delMes = lista(entrenamientos).filter((r) => esDelMes(r?.fecha, mes));
  const dias = new Set(delMes.map((r) => r.fecha));
  const fuerza = delMes.filter((r) => !esCardio(r));
  const cardio = delMes.filter(esCardio);
  // Spec 121: una vez por nombre y día (una superserie guarda un registro por ronda).
  const veces = new Map();
  const vistos = new Set();
  fuerza.forEach((r) => {
    const nombre = String(nombreCanonicoEjercicio(String(r?.ejercicio ?? '').trim()) ?? '').trim();
    if (!nombre) return;
    const clave = `${nombre}|${r.fecha}`;
    if (vistos.has(clave)) return;
    vistos.add(clave);
    veces.set(nombre, (veces.get(nombre) || 0) + 1);
  });
  return {
    dias: dias.size,
    sesionesFuerza: new Set(fuerza.map((r) => r.fecha)).size,
    minutosCardio: cardio.reduce((acc, r) => acc + Math.max(0, numeroFinito(r?.minutos) ?? 0), 0),
    top: top3(veces, 'veces'),
  };
}

function nutricionDelMes(comidas, mes, metaKcal, metaProt) {
  const delMes = lista(comidas).filter((c) => esDelMes(c?.fecha, mes));
  const dias = new Set(delMes.map((c) => c.fecha)).size;
  const kcal = delMes.reduce((acc, c) => acc + Math.max(0, numeroFinito(c?.calorias) ?? 0), 0);
  const prot = delMes.reduce((acc, c) => acc + Math.max(0, numeroFinito(c?.proteinas) ?? 0), 0);
  const meta = (v) => {
    const n = numeroFinito(v);
    return n !== null && n > 0 ? Math.round(n) : null;
  };
  return {
    dias,
    kcalProm: dias > 0 ? Math.round(kcal / dias) : null,
    protProm: dias > 0 ? Math.round(prot / dias) : null,
    metaKcal: meta(metaKcal),
    metaProt: meta(metaProt),
  };
}

function aguaDelMes(agua, mes, metaAgua) {
  const valores = Object.entries(mapa(agua))
    .filter(([fecha, ml]) => esDelMes(fecha, mes) && (numeroFinito(ml) ?? 0) > 0)
    .map(([, ml]) => Number(ml));
  const meta = numeroFinito(metaAgua);
  const total = valores.reduce((a, b) => a + b, 0);
  return {
    diasConDato: valores.length,
    promMl: valores.length > 0 ? Math.round(total / valores.length) : null,
    diasMeta: meta !== null && meta > 0 ? valores.filter((ml) => ml >= meta).length : 0,
    metaMl: meta !== null && meta > 0 ? Math.round(meta) : null,
  };
}

function pesoDelMes(cambiosFisicos, mes) {
  const registros = lista(cambiosFisicos)
    .filter((r) => esDelMes(r?.fecha, mes) && (numeroFinito(r?.pesoKg) ?? 0) > 0)
    .map((r) => ({ fecha: r.fecha, pesoKg: Number(r.pesoKg), creadoEn: Number(r.creadoEn) || 0 }))
    .sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : a.creadoEn - b.creadoEn));
  if (registros.length === 0) return { primero: null, ultimo: null, diferencia: null, registros: 0 };
  const primero = registros[0];
  const ultimo = registros[registros.length - 1];
  return {
    primero: { fecha: primero.fecha, pesoKg: redondear1(primero.pesoKg) },
    ultimo: { fecha: ultimo.fecha, pesoKg: redondear1(ultimo.pesoKg) },
    diferencia: registros.length > 1 ? redondear1(ultimo.pesoKg - primero.pesoKg) : null,
    registros: registros.length,
  };
}

function checkinsDelMes(checkins, mes) {
  const delMes = Object.entries(mapa(checkins)).filter(([fecha]) => esDelMes(fecha, mes));
  const animos = delMes.map(([, c]) => c?.animo).filter((v) => Number.isInteger(v) && v >= 1 && v <= 5);
  const suenos = delMes.map(([, c]) => numeroFinito(c?.suenoHoras)).filter((v) => v !== null && v > 0);
  const prom = (vals) => (vals.length > 0 ? redondear1(vals.reduce((a, b) => a + b, 0) / vals.length) : null);
  return {
    animo: { prom: prom(animos), dias: animos.length },
    sueno: { prom: prom(suenos), dias: suenos.length },
  };
}

function estudioDelMes(sesionesEstudio, materias, mes) {
  const delMes = lista(sesionesEstudio).filter((sesion) => esDelMes(sesion?.fecha, mes));
  const porMateria = new Map();
  let minutos = 0;
  delMes.forEach((sesion) => {
    const m = Math.max(0, numeroFinito(sesion?.minutos) ?? 0);
    minutos += m;
    const nombre = nombreMateria(materias, sesion?.materiaId);
    porMateria.set(nombre, (porMateria.get(nombre) || 0) + m);
  });
  return { sesiones: delMes.length, minutos, top: top3(porMateria, 'minutos') };
}

/**
 * Cifras del mes para el informe (CA-1). `vacio` es true si no hay ningún registro en ninguna área.
 * @param {{ mes: string, entrenamientos?: any[], comidas?: any[], agua?: object, metaAgua?: number|null,
 *   metaKcal?: number|null, metaProt?: number|null, cambiosFisicos?: any[], checkins?: object,
 *   sesionesEstudio?: any[], materias?: any[] }} entrada
 */
export function datosInformeMes({
  mes,
  entrenamientos,
  comidas,
  agua,
  metaAgua = null,
  metaKcal = null,
  metaProt = null,
  cambiosFisicos,
  checkins,
  sesionesEstudio,
  materias,
} = {}) {
  const entrenos = entrenosDelMes(entrenamientos, mes);
  const nutricion = nutricionDelMes(comidas, mes, metaKcal, metaProt);
  const aguaMes = aguaDelMes(agua, mes, metaAgua);
  const peso = pesoDelMes(cambiosFisicos, mes);
  const { animo, sueno } = checkinsDelMes(checkins, mes);
  const estudio = estudioDelMes(sesionesEstudio, materias, mes);
  const vacio =
    entrenos.dias === 0 &&
    nutricion.dias === 0 &&
    aguaMes.diasConDato === 0 &&
    peso.registros === 0 &&
    animo.dias === 0 &&
    sueno.dias === 0 &&
    estudio.sesiones === 0;
  return { mes, vacio, entrenos, nutricion, agua: aguaMes, peso, animo, sueno, estudio };
}
