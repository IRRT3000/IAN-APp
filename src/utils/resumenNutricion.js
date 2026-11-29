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

/**
 * Media diaria de calorías y proteínas de la semana (lunes a domingo) de `fechaSemana`,
 * contando solo los días con al menos una comida y nunca los posteriores a `hoy`.
 * Un día sin registrar no cuenta como 0: no significa haber comido nada.
 * @param {Array<object>} comidas
 * @param {string} fechaSemana Cualquier día de la semana que se resume.
 * @param {string} hoy Fecha local de hoy; los días posteriores no cuentan.
 * @returns {{ dias: number, mediaCalorias: number, mediaProteinas: number }}
 */
export function resumenSemanaNutricion(comidas, fechaSemana, hoy) {
  const vacio = { dias: 0, mediaCalorias: 0, mediaProteinas: 0 };
  if (!esFechaValida(fechaSemana) || !esFechaValida(hoy)) return vacio;

  const lunes = inicioSemana(fechaSemana);
  const domingo = sumarDias(lunes, 6);
  const limite = domingo < hoy ? domingo : hoy;
  if (limite < lunes) return vacio;

  const porDia = new Map();
  (Array.isArray(comidas) ? comidas : []).forEach((comida) => {
    const fecha = comida?.fecha;
    if (!esFechaValida(fecha) || fecha < lunes || fecha > limite) return;
    const previo = porDia.get(fecha) || { calorias: 0, proteinas: 0 };
    porDia.set(fecha, {
      calorias: previo.calorias + numero(comida.calorias),
      proteinas: previo.proteinas + numero(comida.proteinas ?? comida.macros?.proteinas ?? 0),
    });
  });

  const dias = porDia.size;
  if (dias === 0) return vacio;
  const totales = [...porDia.values()].reduce(
    (acc, d) => ({ calorias: acc.calorias + d.calorias, proteinas: acc.proteinas + d.proteinas }),
    { calorias: 0, proteinas: 0 }
  );
  return {
    dias,
    mediaCalorias: Math.round(totales.calorias / dias),
    mediaProteinas: Math.round(totales.proteinas / dias),
  };
}
