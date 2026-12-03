/**
 * Preguntas de metas y resumen editable del asistente (Spec 069).
 * El resumen se calcula con el estado en memoria del asistente, no con lo guardado.
 */
import { useMemo } from 'react';
import { guardarMetaNutricion, guardarPerfilCompletoUsuario, LIMITES_META_NUTRICION } from '../../services/storage';
import { guardarMetaAgua } from '../../services/preferenciaMetaAgua';
import { cargarMetaCuenta, guardarMetaSemanal } from '../../services/preferenciaMetaSemanal';
import { anunciarError } from '../../utils/accesibilidad';
import { METAS_AGUA_ML } from '../../utils/metaAgua';
import {
  calcularMetaAgua,
  detalleMetaNutricional,
  macrosParaKcal,
  NIVEL_ACTIVIDAD_POR_DEFECTO,
  ritmoPorDefecto,
  ritmosPermitidos,
} from '../../utils/metaNutricional';
import { PASO_ACTIVIDAD, PASO_DIAS, PASO_GRASA, PASO_PROTEINA, PASO_RITMO, PORCENTAJE_GRASA_INICIAL } from './base';
import { vibrarSeleccionBascula, vibrarToqueComparacion } from '../../services/haptics';

const PASO_KCAL = 50;
const PASO_AGUA = 500;

export function useAccionesMetas({
  rebasarSiSinTocar,
  ajusteKcal,
  aguaElegidaMl,
  diasElegidos,
  diasEntrenoSemana,
  diasPorDefecto,
  estaturaCm,
  fechaNacimientoYYYYMMDD,
  modo,
  nivelActividad,
  objetivo,
  perfilInicial,
  pesoInicialKg,
  porcentajeGrasa,
  preferenciaProteina,
  ritmoKgSemana,
  setAguaElegidaMl,
  setAjusteKcal,
  setDiasElegidos,
  setDiasEntrenoSemana,
  setNivelActividad,
  setPorcentajeGrasa,
  setPreferenciaProteina,
  setRitmoKgSemana,
  sexo,
}) {
  // En el modo metas, el peso es el actual del perfil; en el primer onboarding, el que se acaba de anotar.
  const pesoParaMetas =
    modo === 'metas' && Number(perfilInicial?.pesoKgActual) > 0 ? Number(perfilInicial.pesoKgActual) : pesoInicialKg;

  const perfilBorrador = useMemo(
    () => ({
      sexo,
      fechaNacimiento: fechaNacimientoYYYYMMDD,
      alturaCm: estaturaCm,
      pesoKgActual: pesoParaMetas,
      objetivo,
      nivelActividad,
      diasEntrenoSemana,
      ritmoKgSemana,
      preferenciaProteina,
      porcentajeGrasa,
    }),
    [sexo, fechaNacimientoYYYYMMDD, estaturaCm, pesoParaMetas, objetivo, nivelActividad, diasEntrenoSemana, ritmoKgSemana, preferenciaProteina, porcentajeGrasa]
  );

  const detalleMeta = useMemo(() => detalleMetaNutricional(perfilBorrador), [perfilBorrador]);
  const menor = detalleMeta.menor;
  const ritmosOfrecidos = useMemo(() => ritmosPermitidos(objetivo, menor), [objetivo, menor]);
  const aguaCalculada = useMemo(() => calcularMetaAgua(perfilBorrador), [perfilBorrador]);

  // Límites de los +/- de calorías: los de la meta y, para menores, nunca por debajo del 90 % del gasto.
  const kcalMin = menor
    ? Math.max(
        LIMITES_META_NUTRICION.calorias.min,
        Math.min(detalleMeta.calorias, Math.ceil((detalleMeta.gasto * 0.9) / 10) * 10)
      )
    : LIMITES_META_NUTRICION.calorias.min;
  // Para menores, el «+» tampoco pasa del 10 % sobre el gasto (ajuste suave).
  const kcalMax = menor
    ? Math.max(detalleMeta.calorias, Math.floor((detalleMeta.gasto * 1.1) / 10) * 10)
    : LIMITES_META_NUTRICION.calorias.max;
  const kcalResumen = Math.min(kcalMax, Math.max(kcalMin, detalleMeta.calorias + ajusteKcal));
  // Spec 283 (CA-3): al cambiar las kcal, la proteína y la grasa siguen su regla.
  const macrosResumen =
    kcalResumen === detalleMeta.calorias
      ? { proteinas: detalleMeta.proteinas, carbohidratos: detalleMeta.carbohidratos, grasas: detalleMeta.grasas }
      : macrosParaKcal(perfilBorrador, kcalResumen);
  const aguaResumen = aguaElegidaMl ?? aguaCalculada;
  const resumen = {
    calorias: kcalResumen,
    ...macrosResumen,
    agua: aguaResumen,
    gasto: detalleMeta.gasto,
    ajusteObjetivo: detalleMeta.ajuste,
    kcalMin,
    kcalMax,
    ajustada: kcalResumen !== detalleMeta.calorias,
    // Spec 144: nota «Consúltalo con tu médico» junto a la proteína (60 años o más).
    consultarMedico: detalleMeta.consultarMedico === true,
  };

  const seleccionarActividad = (id) => {
    vibrarToqueComparacion();
    setNivelActividad(id);
  };
  const seleccionarDias = (dias) => {
    vibrarSeleccionBascula();
    setDiasEntrenoSemana(dias);
    setDiasElegidos?.(true);
  };
  const seleccionarRitmo = (ritmo) => {
    vibrarToqueComparacion();
    setRitmoKgSemana(ritmo);
  };
  const seleccionarProteina = (id) => {
    vibrarToqueComparacion();
    setPreferenciaProteina(id);
  };
  const elegirGrasaConocida = (conocida) => {
    vibrarToqueComparacion();
    setPorcentajeGrasa(conocida ? porcentajeGrasa ?? PORCENTAJE_GRASA_INICIAL : null);
  };
  const ajustarGrasa = (delta) => {
    vibrarSeleccionBascula();
    setPorcentajeGrasa((prev) => Math.min(60, Math.max(5, Math.round((prev ?? PORCENTAJE_GRASA_INICIAL) + delta))));
  };
  const ajustarKcalResumen = (signo) => {
    vibrarSeleccionBascula();
    const siguiente = Math.min(kcalMax, Math.max(kcalMin, kcalResumen + signo * PASO_KCAL));
    setAjusteKcal(siguiente - detalleMeta.calorias);
  };
  const ajustarAguaResumen = (signo) => {
    vibrarSeleccionBascula();
    const min = METAS_AGUA_ML[0];
    const max = METAS_AGUA_ML[METAS_AGUA_ML.length - 1];
    setAguaElegidaMl(Math.min(max, Math.max(min, aguaResumen + signo * PASO_AGUA)));
  };

  /** Al entrar en el ritmo: si el guardado no vale para el objetivo o la edad, se usa el de por defecto. */
  const asegurarRitmo = () => {
    if (ritmosOfrecidos.includes(ritmoKgSemana)) return;
    const ritmo = ritmoPorDefecto(objetivo, menor);
    setRitmoKgSemana(ritmo);
    // Spec 107: el ritmo por defecto no cuenta como cambio del usuario.
    rebasarSiSinTocar?.({ ritmoKgSemana: ritmo });
  };

  /** «Saltar»: la pregunta vuelve a su valor por defecto. */
  const restablecerPregunta = (escena) => {
    if (escena === PASO_ACTIVIDAD) setNivelActividad(NIVEL_ACTIVIDAD_POR_DEFECTO);
    if (escena === PASO_DIAS) {
      setDiasEntrenoSemana(diasPorDefecto);
      setDiasElegidos?.(false);
    }
    if (escena === PASO_RITMO) setRitmoKgSemana(ritmoPorDefecto(objetivo, menor));
    if (escena === PASO_PROTEINA) setPreferenciaProteina('auto');
    if (escena === PASO_GRASA) setPorcentajeGrasa(null);
  };

  /**
   * Guarda los datos de metas, el agua y la meta de calorías. Lanza si algo falla; al reintentar se repite entero.
   * `actualizarPesoActual: false` evita que el guardado ponga el peso actual igual al inicial.
   */
  const guardarMetas = async (onPerfilGuardado) => {
    const perfil = await guardarPerfilCompletoUsuario({
      nivelActividad,
      diasEntrenoSemana,
      ritmoKgSemana: ritmosOfrecidos.includes(ritmoKgSemana) ? ritmoKgSemana : null,
      preferenciaProteina,
      porcentajeGrasa,
      onboardingCompletado: true,
      // Spec 187: las metas ya no quedan pendientes.
      metasPendientes: false,
      // Spec 189
      metasRespondidas: [],
      actualizarPesoActual: false,
    });
    // guardarPerfilCompletoUsuario no lanza: ante un fallo devuelve el perfil por defecto.
    if (perfil?.onboardingCompletado !== true) {
      throw new Error('No se pudo guardar el perfil.');
    }
    // Si luego fallan el agua o la meta, App ya tiene el perfil nuevo.
    onPerfilGuardado?.(perfil);
    // Spec 073: sin tocar el agua se guarda como automática (null) y sigue al perfil.
    await guardarMetaAgua(aguaElegidaMl);
    await guardarMetaNutricion(
      resumen.ajustada
        ? {
            modo: 'manual',
            calorias: resumen.calorias,
            proteinas: resumen.proteinas,
            carbohidratos: resumen.carbohidratos,
            grasas: resumen.grasas,
          }
        : { modo: 'auto' }
    );
    // Spec 105 (RF-e1, D2): los días elegidos pasan a ser la meta semanal de Inicio y Entrenos; con 0 días,
    // la meta es 1. Si saltó la pregunta, no se toca. Un fallo aquí no deshace lo anterior: la meta queda
    // en esta sesión (lo hace guardarMetaSemanal) y se avisa.
    // Spec 267 (CA-6): solo si la meta semanal cuenta entrenos (no pisa una meta de estudio o de cualquier área).
    if (diasElegidos && Number.isInteger(diasEntrenoSemana) && (await cargarMetaCuenta()) === 'entreno') {
      try {
        await guardarMetaSemanal(Math.max(1, diasEntrenoSemana));
      } catch {
        anunciarError('No se pudo guardar la meta semanal.');
      }
    }
    return perfil;
  };

  return {
    menor,
    ritmosOfrecidos,
    resumen,
    seleccionarActividad,
    seleccionarDias,
    seleccionarRitmo,
    seleccionarProteina,
    elegirGrasaConocida,
    ajustarGrasa,
    ajustarKcalResumen,
    ajustarAguaResumen,
    asegurarRitmo,
    restablecerPregunta,
    guardarMetas,
  };
}
