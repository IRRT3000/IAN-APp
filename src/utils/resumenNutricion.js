/**
 * Resumen semanal de Nutrición (Spec 061, RF-1). Lógica pura con fechas locales YYYY-MM-DD:
 * se comparan como texto, sin toISOString ni new Date('YYYY-MM-DD').
 */
import { esFechaValida } from './dateUtilsLocal';
import { inicioSemana } from './estadisticasEstudio';
import { sumarDias } from './tendenciaPeso';

const numero = (valor) => {
  const n = Number(valor);
  return Number.isFinite(n) ? n : 0;
};

/** Spec 102: sin kcal ni macros (lo mismo para la tarjeta de la lista y la confirmación al guardar). */
export const esSinCalorias = ({ calorias, proteinas, carbohidratos, grasas }) =>
  [calorias, proteinas, carbohidratos, grasas].every((v) => !(Number(v) > 0));

/** Spec 258: con meta, un día por debajo del 40 % se toma como día a medias. */
export const UMBRAL_DIA_COMPLETO = 0.4;

/**
 * Media diaria de calorías y proteínas de la semana (lunes a domingo) de `fechaSemana`,
 * contando solo los días con al menos una comida y nunca `hoy` ni los posteriores (Spec 258: hoy va a medias).
 * Un día sin registrar no cuenta como 0: no significa haber comido nada.
 * Spec 258: tampoco cuentan los días con alguna comida sin calorías ni, con `metaKcal` > 0, los de menos del
 * 40 % de la meta; se devuelven como `diasExcluidos`.
 * @param {Array<object>} comidas
 * @param {string} fechaSemana Cualquier día de la semana que se resume.
 * @param {string} hoy Fecha local de hoy; ni hoy ni los días posteriores cuentan.
 * @param {{ metaKcal?: number }} [opciones]
 * @returns {{ dias: number, mediaCalorias: number, mediaProteinas: number, diasExcluidos: number }}
 */
export function resumenSemanaNutricion(comidas, fechaSemana, hoy, { metaKcal } = {}) {
  const vacio = { dias: 0, mediaCalorias: 0, mediaProteinas: 0, diasExcluidos: 0 };
  if (!esFechaValida(fechaSemana) || !esFechaValida(hoy)) return vacio;

  const lunes = inicioSemana(fechaSemana);
  const domingo = sumarDias(lunes, 6);
  const ayer = sumarDias(hoy, -1);
  const limite = domingo < ayer ? domingo : ayer;
  if (limite < lunes) return vacio;

  const porDia = new Map();
  (Array.isArray(comidas) ? comidas : []).forEach((comida) => {
    const fecha = comida?.fecha;
    if (!esFechaValida(fecha) || fecha < lunes || fecha > limite) return;
    const previo = porDia.get(fecha) || { calorias: 0, proteinas: 0, conSinCalorias: false };
    const proteinas = comida.proteinas ?? comida.macros?.proteinas ?? 0;
    const sinCalorias = esSinCalorias({
      calorias: comida.calorias,
      proteinas,
      carbohidratos: comida.carbohidratos ?? comida.macros?.carbohidratos ?? 0,
      grasas: comida.grasas ?? comida.macros?.grasas ?? 0,
    });
    porDia.set(fecha, {
      calorias: previo.calorias + numero(comida.calorias),
      proteinas: previo.proteinas + numero(proteinas),
      conSinCalorias: previo.conSinCalorias || sinCalorias,
    });
  });

  const meta = numero(metaKcal);
  const validos = [...porDia.values()].filter(
    (d) => !d.conSinCalorias && !(meta > 0 && d.calorias < meta * UMBRAL_DIA_COMPLETO)
  );
  const diasExcluidos = porDia.size - validos.length;
  const dias = validos.length;
  if (dias === 0) return { ...vacio, diasExcluidos };
  const totales = validos.reduce(
    (acc, d) => ({ calorias: acc.calorias + d.calorias, proteinas: acc.proteinas + d.proteinas }),
    { calorias: 0, proteinas: 0 }
  );
  return {
    dias,
    mediaCalorias: Math.round(totales.calorias / dias),
    mediaProteinas: Math.round(totales.proteinas / dias),
    diasExcluidos,
  };
}
