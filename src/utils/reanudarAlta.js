/**
 * Spec 181: paso donde reanudar el alta con un borrador. Es el primero cuyo dato no pase la validación de
 * siempre (mismos límites que el alta); si todos pasan, el paso guardado. Desde ahí se avanza con «Continuar»,
 * que vuelve a validar, así que ningún dato sin validar llega al perfil.
 */
import { PASO_EXPERIENCIA, PASO_MEDIDAS, PASO_NACIMIENTO, PASO_SEXO } from '../components/onboarding/base';
import { SEXOS_PERFIL_VALIDOS } from '../services/storage';
import { EDAD_MAX, EDAD_MIN, validarEdadAlta, validarFechaAlta, validarMedidasAlta } from './validacionAlta';

export function pasoParaReanudar(b, { anioActual, hoyISO, mostrarPesoObjetivo = true }) {
  if (!b) return null;
  const nac = { dia: b.diaNac, mes: b.mesNac, anio: b.anioNac };
  const pasos = [
    [PASO_SEXO, () => SEXOS_PERFIL_VALIDOS.includes(b.sexo)],
    [
      PASO_NACIMIENTO,
      () =>
        !validarFechaAlta(nac, { anioMin: anioActual - EDAD_MAX, anioMax: anioActual - EDAD_MIN, hoyISO }).mensaje &&
        !validarEdadAlta(nac, hoyISO).mensaje,
    ],
    [
      PASO_MEDIDAS,
      () =>
        !validarMedidasAlta({
          // Spec 277 (CA-7): la estatura del borrador puede llevar un decimal; se valida redondeada.
          estaturaCm: Number.isFinite(b.estaturaCm) ? Math.round(b.estaturaCm) : b.estaturaCm,
          pesoKg: b.pesoInicialKg,
          pesoObjetivoKg: mostrarPesoObjetivo ? b.pesoObjetivoKg : null,
        }).mensaje,
    ],
    [
      PASO_EXPERIENCIA,
      () =>
        !validarFechaAlta(
          { dia: b.diaInicio, mes: b.mesInicio, anio: b.anioInicio },
          { anioMin: Math.max(1950, b.anioNac + 5), anioMax: anioActual, hoyISO }
        ).mensaje,
    ],
  ];
  for (const [paso, valido] of pasos) {
    if (paso >= b.escena) break;
    if (!valido()) return paso;
  }
  return b.escena;
}
