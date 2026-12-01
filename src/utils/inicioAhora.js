/**
 * «Inicio → Ahora» de un ejercicio (Spec 151, CA-2): primer registro frente a la mejor marca actual, en peso máximo y
 * 1RM estimado, con la diferencia en kg y en % y el periodo («en 6 semanas»). Lógica pura sobre el historial por día
 * de `historialEjercicio` (ascendente, ya resumido con `resumirSeries`). Sin objetos Date de cadenas ISO.
 */

import { formatearDecimal } from './formatoNumero';
import { esFechaValida } from './dateUtilsLocal';

const MS_DIA = 86400000;

/** Días naturales entre dos fechas locales YYYY-MM-DD (b − a). 0 si alguna no es válida. */
export function diasEntre(a, b) {
  if (!esFechaValida(a) || !esFechaValida(b)) return 0;
  const aUtc = (f) => {
    const [y, m, d] = f.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((aUtc(b) - aUtc(a)) / MS_DIA);
}

/** «en 5 días», «en 6 semanas», «en 3 meses», «en 1 año y 2 meses». */
export function textoPeriodo(dias) {
  const n = Math.max(0, Math.round(Number(dias) || 0));
  if (n === 0) return 'el mismo día';
  if (n < 14) return `en ${n} ${n === 1 ? 'día' : 'días'}`;
  if (n < 60) {
    const semanas = Math.round(n / 7);
    return `en ${semanas} semanas`;
  }
  const meses = Math.round(n / 30.44);
  if (meses < 12) return `en ${meses} meses`;
  const anios = Math.floor(meses / 12);
  const resto = meses % 12;
  const textoAnios = `${anios} ${anios === 1 ? 'año' : 'años'}`;
  return resto === 0 ? `en ${textoAnios}` : `en ${textoAnios} y ${resto} ${resto === 1 ? 'mes' : 'meses'}`;
}

/** Diferencia con signo: «+10», «+2,5», «0». */
const conSigno = (valor) => (valor > 0 ? `+${formatearDecimal(valor, { decimales: 2 })}` : formatearDecimal(valor, { decimales: 2 }));

/** «+10 kg (+16 %)»; sin % si el inicio era 0. */
export function textoDiferencia(metrica) {
  if (!metrica) return '';
  const kg = `${conSigno(metrica.diferenciaKg)} kg`;
  if (metrica.diferenciaPct === null) return kg;
  const pct = metrica.diferenciaPct > 0 ? `+${metrica.diferenciaPct}` : String(metrica.diferenciaPct);
  return `${kg} (${pct} %)`;
}

const compararMetrica = (inicio, ahora) => {
  const diferenciaKg = Math.round((ahora - inicio) * 100) / 100;
  return {
    inicio,
    ahora,
    diferenciaKg,
    diferenciaPct: inicio > 0 ? Math.round((diferenciaKg / inicio) * 100) : null,
  };
};

/**
 * Primer registro con peso frente a la mejor marca hasta hoy. null con menos de dos días con peso (CA-2: con un solo
 * registro no se muestra). El periodo va del primer día con peso al último.
 */
export function calcularInicioAhora(historial) {
  const dias = (Array.isArray(historial) ? historial : []).filter(
    (d) => d && esFechaValida(d.fecha) && Number(d.pesoMaximo) > 0
  );
  if (dias.length < 2) return null;
  const inicio = dias[0];
  const ultimo = dias[dias.length - 1];
  const mejorPeso = Math.max(...dias.map((d) => d.pesoMaximo));
  const mejor1RM = Math.max(...dias.map((d) => Number(d.mejor1RM) || 0));
  const diasPeriodo = diasEntre(inicio.fecha, ultimo.fecha);
  return {
    fechaInicio: inicio.fecha,
    fechaUltima: ultimo.fecha,
    sesiones: dias.length,
    dias: diasPeriodo,
    periodo: textoPeriodo(diasPeriodo),
    pesoMaximo: compararMetrica(inicio.pesoMaximo, mejorPeso),
    // Sin 1RM estimable (todas las series de más de 12 reps) no se compara.
    mejor1RM: mejor1RM > 0 ? compararMetrica(Number(inicio.mejor1RM) || 0, mejor1RM) : null,
  };
}

/** Texto para lectores de pantalla y para la imagen de compartir. */
export function etiquetaInicioAhora(nombre, datos) {
  if (!datos) return '';
  const kilos = (t) => t.replace(/ kg/g, ' kilos').replace(/ %/g, ' por ciento');
  const partes = [
    `${nombre ? `${nombre}, ` : ''}inicio y ahora ${datos.periodo}`,
    `Peso máximo: de ${formatearDecimal(datos.pesoMaximo.inicio, { decimales: 2 })} a ${formatearDecimal(
      datos.pesoMaximo.ahora,
      { decimales: 2 }
    )} kilos, ${kilos(textoDiferencia(datos.pesoMaximo))}`,
    datos.mejor1RM
      ? `1RM estimado: de ${formatearDecimal(datos.mejor1RM.inicio)} a ${formatearDecimal(datos.mejor1RM.ahora)} kilos, ${kilos(
          textoDiferencia(datos.mejor1RM)
        )}`
      : null,
  ];
  return partes.filter(Boolean).join('. ');
}
