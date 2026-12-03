/**
 * Meta nutricional orientativa a partir del perfil (Spec 028, RF-3).
 * Funciones puras: no leen almacenamiento ni el reloj salvo por el parámetro de fecha.
 */
import {
  OBJETIVOS_PERFIL_VALIDOS,
  PERFIL_USUARIO_BASE,
  SEXOS_PERFIL_VALIDOS,
  calcularEdadExacta,
} from '../services/storage';

import { METAS_AGUA_ML, metaAguaMasCercana } from './metaAgua';

/**
 * Fórmulas documentadas en specs/069-metas-automaticas/spec.md (§3).
 * Compatibilidad campo a campo: un perfil sin los datos nuevos da los números de la Spec 028.
 */

/** Factor de la Spec 028 (perfil sin actividad ni días de entreno). */
export const FACTOR_ACTIVIDAD = 1.55;

/** Ajustes en % de la Spec 028 (perfil sin ritmo). */
export const AJUSTE_POR_OBJETIVO = {
  Mantenimiento: 0,
  Volumen: 0.1,
  'Definición': -0.2,
  'Recomposición': -0.1,
};

/** Factor base por actividad diaria fuera del gimnasio. */
export const NIVELES_ACTIVIDAD = { sedentaria: 1.2, ligera: 1.3, activa: 1.4, muy_activa: 1.5 };
export const NIVEL_ACTIVIDAD_POR_DEFECTO = 'ligera';
export const FACTOR_POR_DIA_ENTRENO = 0.05;
export const DIAS_ENTRENO_POR_DEFECTO = 3;
const FACTOR_MIN = 1.2;
const FACTOR_MAX = 1.9;

/** kcal por kg de peso corporal; ritmo × 7700 / 7 = kcal al día. */
export const KCAL_POR_KG = 7700;
export const RITMOS_POR_OBJETIVO = {
  'Definición': [0.25, 0.5, 0.75],
  Volumen: [0.25, 0.5],
};
const RITMO_POR_DEFECTO = { 'Definición': 0.5, Volumen: 0.25 };

export const PROTEINA_G_KG = { normal: 1.6, alta: 2.0, muy_alta: 2.2 };
export const PROTEINA_AUTO_POR_OBJETIVO = {
  Mantenimiento: 1.6,
  Volumen: 1.8,
  'Definición': 2.0,
  'Recomposición': 2.0,
};
// Spec 267: sin entrenamiento de fuerza, 1,2–1,6 g/kg según objetivo (ISSN, Spec 069; Leidy y cols., 2015).
export const PROTEINA_SIN_PESAS_POR_OBJETIVO = {
  Mantenimiento: 1.2,
  Volumen: 1.4,
  'Definición': 1.6,
  'Recomposición': 1.6,
};
const PROTEINA_LEGADO_G_KG = 2;
// Spec 144: 60+ y sedentario → proteína automática prudente; desde 60 años, nota «Consúltalo con tu médico».
export const EDAD_PRUDENTE = 60;
export const PROTEINA_PRUDENTE_G_KG = 1.2;
export const TEXTO_CONSULTAR_MEDICO = 'Proteína · Consúltalo con tu médico';

const LIMITES_KCAL = { min: 800, max: 8000 };
const PISO_KCAL_ADULTO = { Hombre: 1500, Mujer: 1200 };
export const EDAD_ADULTA = 18;

const numeroPositivo = (valor, respaldo) => {
  const n = Number(valor);
  return Number.isFinite(n) && n > 0 ? n : respaldo;
};

const acotar = (n, min, max) => Math.min(max, Math.max(min, n));

/** Días de entreno válidos (0–7) o null. null y '' son «sin dato» (Number(null) daría 0). */
const diasValidos = (valor) => {
  if (valor === null || valor === undefined || valor === '') return null;
  const n = Number(valor);
  return Number.isInteger(n) && n >= 0 && n <= 7 ? n : null;
};

/** @returns {number} años cumplidos */
export function edadDelPerfil(perfil, fechaReferencia = new Date()) {
  return calcularEdadExacta(
    fechaReferencia,
    perfil?.fechaNacimiento || PERFIL_USUARIO_BASE.fechaNacimiento
  ).anios;
}

/** Spec 144: la fecha de nacimiento es una fecha local YYYY-MM-DD real (sin usar la de PERFIL_USUARIO_BASE). */
const fechaNacimientoValida = (fecha) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(fecha || '').trim());
  if (!m) return false;
  const anio = Number(m[1]);
  const mes = Number(m[2]);
  const dia = Number(m[3]);
  if (anio < 1900 || anio > 2100 || mes < 1 || mes > 12) return false;
  return dia >= 1 && dia <= new Date(anio, mes, 0).getDate();
};

/** Spec 144: proteína automática prudente (60 años o más y actividad diaria «sedentaria»). */
export function proteinaPrudente(perfil, fechaReferencia = new Date()) {
  if (!perfil || perfil.nivelActividad !== 'sedentaria') return false;
  if (!fechaNacimientoValida(perfil.fechaNacimiento)) return false;
  return edadDelPerfil(perfil, fechaReferencia) >= EDAD_PRUDENTE;
}

/** Spec 267: no entrena fuerza si eligió «No hago pesas» o tiene 0 días de entreno. */
export function sinPesas(perfil) {
  return perfil?.preferenciaProteina === 'sin_pesas' || diasValidos(perfil?.diasEntrenoSemana) === 0;
}

/** Spec 144: nota «Consúltalo con tu médico» junto a la proteína (60 años o más; sin fecha válida, no). */
export function consultarMedico(perfil, fechaReferencia = new Date()) {
  if (!perfil || !fechaNacimientoValida(perfil.fechaNacimiento)) return false;
  return edadDelPerfil(perfil, fechaReferencia) >= EDAD_PRUDENTE;
}

export function esMenorDeEdad(perfil, fechaReferencia = new Date()) {
  return edadDelPerfil(perfil, fechaReferencia) < EDAD_ADULTA;
}

/** Spec 274: menor solo con el alta completada y una fecha de nacimiento real (no la de PERFIL_USUARIO_BASE). */
export function esMenorConPerfilReal(perfil, fechaReferencia = new Date()) {
  return (
    perfil?.onboardingCompletado === true &&
    fechaNacimientoValida(perfil.fechaNacimiento) &&
    esMenorDeEdad(perfil, fechaReferencia)
  );
}

/** Spec 274 (CA-1): mínimo de la meta propia; para menores, el 90 % del gasto como en «Tus metas». */
export function kcalMinimaMetaPropia(perfil, fechaReferencia = new Date()) {
  if (!esMenorConPerfilReal(perfil, fechaReferencia)) return LIMITES_KCAL.min;
  const { gasto } = detalleMetaNutricional(perfil, fechaReferencia);
  return Math.max(LIMITES_KCAL.min, Math.ceil((gasto * 0.9) / 10) * 10);
}

/** Ritmos que se ofrecen: los del objetivo, o solo 0,25 kg/semana para menores; [] sin ritmo. */
export function ritmosPermitidos(objetivo, menor) {
  const lista = RITMOS_POR_OBJETIVO[objetivo] || [];
  return menor ? lista.filter((r) => r === 0.25) : lista;
}

export function ritmoPorDefecto(objetivo, menor) {
  const permitidos = ritmosPermitidos(objetivo, menor);
  if (permitidos.length === 0) return null;
  const preferido = RITMO_POR_DEFECTO[objetivo];
  return permitidos.includes(preferido) ? preferido : permitidos[0];
}

const factorActividad = (p) => {
  const tieneNivel = Object.prototype.hasOwnProperty.call(NIVELES_ACTIVIDAD, p.nivelActividad);
  const dias = diasValidos(p.diasEntrenoSemana);
  if (!tieneNivel && dias === null) return FACTOR_ACTIVIDAD;
  const base = NIVELES_ACTIVIDAD[tieneNivel ? p.nivelActividad : NIVEL_ACTIVIDAD_POR_DEFECTO];
  const diasUsados = dias ?? DIAS_ENTRENO_POR_DEFECTO;
  return acotar(Math.round((base + FACTOR_POR_DIA_ENTRENO * diasUsados) * 1000) / 1000, FACTOR_MIN, FACTOR_MAX);
};

/**
 * Kcal de la meta a partir de un gasto (Specs 069 y 089): ajuste por ritmo (kg/semana) o % de la Spec 028,
 * topes del 25 % / 15 % (10 % en menores) sobre ese gasto, piso (basal y 1500/1200; menores, 90 % del gasto) que
 * solo frena un déficit, redondeo a 10 y límites 800–8000.
 */
export function caloriasConObjetivo({ objetivo, ritmo, gasto, basal, sexo, menor }) {
  const ritmos = RITMOS_POR_OBJETIVO[objetivo] || [];
  const r = Number(ritmo);
  let ajuste;
  if (ritmos.length > 0 && ritmos.includes(r)) {
    const kcalDia = (r * KCAL_POR_KG) / 7;
    ajuste = objetivo === 'Volumen' ? kcalDia : -kcalDia;
  } else {
    ajuste = gasto * (AJUSTE_POR_OBJETIVO[objetivo] ?? 0);
  }
  const topeDeficit = gasto * (menor ? 0.1 : 0.25);
  const topeSuperavit = gasto * (menor ? 0.1 : 0.15);
  ajuste = acotar(ajuste, -topeDeficit, topeSuperavit);
  let calorias = gasto + ajuste;
  calorias = aplicarPisoKcal(calorias, { gasto, basal, sexo, menor });
  return acotar(Math.round(calorias / 10) * 10, LIMITES_KCAL.min, LIMITES_KCAL.max);
}

/** El piso solo frena un déficit: nunca convierte la meta en superávit. */
export function aplicarPisoKcal(calorias, { gasto, basal, sexo, menor }) {
  const piso = menor ? Math.max(basal, gasto * 0.9) : Math.max(basal, PISO_KCAL_ADULTO[sexo] ?? 1500);
  return calorias < gasto ? Math.max(calorias, Math.min(piso, gasto)) : calorias;
}

/**
 * Spec 257 (CA-1): peso para proteína, grasa mínima y agua: el actual, como mucho el de un IMC de 25
 * para su estatura (solo con estatura de 100 a 250 cm y solo en adultos; en menores, el peso actual).
 */
export function pesoReferencia(perfil, fechaReferencia = new Date()) {
  const p = perfil || {};
  const peso = numeroPositivo(p.pesoKgActual ?? p.pesoKgBase, PERFIL_USUARIO_BASE.pesoKgBase);
  const altura = Number(p.alturaCm);
  if (!Number.isFinite(altura) || altura < 100 || altura > 250 || esMenorDeEdad(p, fechaReferencia)) return peso;
  return Math.min(peso, 25 * (altura / 100) ** 2);
}

/** Macros para unas kcal (Specs 069 y 089): proteína por g/kg, grasa ≥ 25 % y ≥ 0,6 g/kg, el resto carbohidratos. */
export function repartoMacros({
  peso,
  pesoRef = peso,
  objetivo,
  preferencia,
  calorias,
  prudente = false,
  sinPesas: noEntrenaFuerza = false,
}) {
  // Spec 144: con `prudente`, la preferencia automática (o ausente, de legado) usa 1,2 g/kg; una explícita se respeta.
  const autoOLegado = preferencia === 'auto' ? PROTEINA_AUTO_POR_OBJETIVO[objetivo] : PROTEINA_LEGADO_G_KG;
  // Spec 267: sin pesas, la tabla de 1,2–1,6 g/kg (tras la explícita y la prudente).
  const sinPesasOAuto = noEntrenaFuerza ? PROTEINA_SIN_PESAS_POR_OBJETIVO[objetivo] : autoOLegado;
  const gKg = PROTEINA_G_KG[preferencia] ?? (prudente ? PROTEINA_PRUDENTE_G_KG : sinPesasOAuto);
  // Spec 257 (CA-2): proteína y grasa mínima con el peso de referencia.
  const proteinas = Math.round(pesoRef * gKg);
  const kcalGrasa = Math.max(calorias * 0.25, 0.6 * pesoRef * 9);
  const grasas = Math.round(kcalGrasa / 9);
  const carbohidratos = Math.max(0, Math.round((calorias - proteinas * 4 - kcalGrasa) / 4));
  return { proteinas, carbohidratos, grasas };
}

/** Spec 283 (CA-2): macros del perfil para unas kcal dadas, con la misma regla que la meta automática. */
export function macrosParaKcal(perfil, calorias, fechaReferencia = new Date()) {
  const p = perfil || {};
  const peso = numeroPositivo(p.pesoKgActual ?? p.pesoKgBase, PERFIL_USUARIO_BASE.pesoKgBase);
  const objetivo = OBJETIVOS_PERFIL_VALIDOS.includes(p.objetivo) ? p.objetivo : 'Mantenimiento';
  return repartoMacros({
    peso,
    pesoRef: pesoReferencia(p, fechaReferencia),
    objetivo,
    preferencia: p.preferenciaProteina,
    calorias,
    prudente: proteinaPrudente(p, fechaReferencia),
    sinPesas: sinPesas(p),
  });
}

/**
 * Meta con el detalle del cálculo (para el resumen del onboarding).
 * @param {Object|null} perfil
 * @param {Date} [fechaReferencia=new Date()]
 * @returns {{calorias:number, proteinas:number, carbohidratos:number, grasas:number, basal:number, gasto:number, ajuste:number, factor:number, menor:boolean, consultarMedico:boolean}}
 */
export function detalleMetaNutricional(perfil, fechaReferencia = new Date()) {
  const p = perfil || {};
  const peso = numeroPositivo(p.pesoKgActual ?? p.pesoKgBase, PERFIL_USUARIO_BASE.pesoKgBase);
  const altura = numeroPositivo(p.alturaCm, PERFIL_USUARIO_BASE.alturaCm);
  const sexo = SEXOS_PERFIL_VALIDOS.includes(p.sexo) ? p.sexo : PERFIL_USUARIO_BASE.sexo;
  const objetivo = OBJETIVOS_PERFIL_VALIDOS.includes(p.objetivo) ? p.objetivo : 'Mantenimiento';
  const edad = edadDelPerfil(p, fechaReferencia);
  const menor = edad < EDAD_ADULTA;

  // 1. Basal: Katch-McArdle si hay % de grasa válido; si no, Mifflin-St Jeor.
  const grasaPct = Number(p.porcentajeGrasa);
  const basal =
    p.porcentajeGrasa != null && Number.isFinite(grasaPct) && grasaPct >= 5 && grasaPct <= 60
      ? Math.round(370 + 21.6 * peso * (1 - grasaPct / 100))
      : Math.round(10 * peso + 6.25 * altura - 5 * edad + (sexo === 'Mujer' ? -161 : 5));

  // 2-3. Gasto diario.
  const factor = factorActividad(p);
  const gasto = Math.round(basal * factor);

  // 4-5. Ajuste por objetivo y límites seguros (compartido con la Spec 089).
  const calorias = caloriasConObjetivo({ objetivo, ritmo: p.ritmoKgSemana, gasto, basal, sexo, menor });

  // 6-8. Macros.
  // Spec 144: proteína prudente para 60+ sedentarios.
  const { proteinas, carbohidratos, grasas } = macrosParaKcal(p, calorias, fechaReferencia);

  return {
    calorias,
    proteinas,
    carbohidratos,
    grasas,
    basal,
    gasto,
    // Diferencias menores de 10 kcal salen solo del redondeo: no son un ajuste por objetivo.
    ajuste: Math.abs(calorias - gasto) < 10 ? 0 : Math.round(calorias - gasto),
    factor,
    menor,
    // Spec 144: nota «Consúltalo con tu médico» (60 años o más).
    consultarMedico: consultarMedico(p, fechaReferencia),
  };
}

/**
 * @param {Object|null} perfil
 * @param {Date} [fechaReferencia=new Date()]
 * @returns {{calorias:number, proteinas:number, carbohidratos:number, grasas:number, basal:number, gasto:number}}
 */
export function calcularMetaNutricional(perfil, fechaReferencia = new Date()) {
  const { calorias, proteinas, carbohidratos, grasas, basal, gasto } = detalleMetaNutricional(perfil, fechaReferencia);
  return { calorias, proteinas, carbohidratos, grasas, basal, gasto };
}

/**
 * Meta de agua que se usa (Spec 073): la propia si es válida; si no, la automática del perfil.
 * @param {number|null} guardada - de cargarMetaAgua (null = automática)
 * @param {Object|null} perfil
 */
export function resolverMetaAgua(guardada, perfil) {
  return METAS_AGUA_ML.includes(guardada) ? guardada : calcularMetaAgua(perfil);
}

/**
 * Meta de agua en ml (§3.9, Spec 257): 30 ml/kg de referencia + 500 ml × días/7 + extra por actividad, a la opción más cercana.
 * @param {Object|null} perfil
 */
export function calcularMetaAgua(perfil) {
  const p = perfil || {};
  const diasUsados = diasValidos(p.diasEntrenoSemana) ?? DIAS_ENTRENO_POR_DEFECTO;
  const extra = p.nivelActividad === 'muy_activa' ? 500 : p.nivelActividad === 'activa' ? 250 : 0;
  return metaAguaMasCercana(30 * pesoReferencia(p) + (500 * diasUsados) / 7 + extra);
}

/**
 * La meta propia si es válida; si no, la automática del perfil.
 * @param {Object|null} perfil
 * @param {Object|null} metaGuardada - de cargarMetaNutricion
 * @param {Date} [fechaReferencia]
 */
export function resolverMetaActiva(perfil, metaGuardada, fechaReferencia = new Date()) {
  if (metaGuardada?.modo === 'manual' && Number(metaGuardada.calorias) > 0) {
    return {
      modo: 'manual',
      calorias: Number(metaGuardada.calorias),
      proteinas: Number(metaGuardada.proteinas) || 0,
      carbohidratos: Number(metaGuardada.carbohidratos) || 0,
      grasas: Number(metaGuardada.grasas) || 0,
    };
  }
  const auto = calcularMetaNutricional(perfil, fechaReferencia);
  return {
    modo: 'auto',
    calorias: auto.calorias,
    proteinas: auto.proteinas,
    carbohidratos: auto.carbohidratos,
    grasas: auto.grasas,
  };
}

/**
 * @param {number} consumido
 * @param {number} meta
 * @returns {{porcentaje:number, exceso:number}} porcentaje entre 0 y 1
 */
export function calcularProgreso(consumido, meta) {
  const c = Math.max(0, Number(consumido) || 0);
  const m = Math.max(0, Number(meta) || 0);
  if (m === 0) return { porcentaje: 0, exceso: 0 };
  return {
    porcentaje: Math.min(1, c / m),
    exceso: Math.max(0, Math.round(c - m)),
  };
}

/**
 * Reescala los macros de una meta en proporción a unas kcal nuevas (Spec 029, CA-4).
 * Siempre parte de `base`, nunca del valor anterior. Devuelve null si no se puede.
 */
export function reescalarMacros(base, kcal) {
  const kcalBase = Number(base?.calorias);
  const kcalNuevas = Number(kcal);
  if (!Number.isFinite(kcalBase) || kcalBase <= 0) return null;
  if (!Number.isFinite(kcalNuevas) || kcalNuevas <= 0) return null;
  const factor = kcalNuevas / kcalBase;
  const escalar = (valor) => {
    const n = Number(valor);
    return Number.isFinite(n) && n > 0 ? Math.round(n * factor) : 0;
  };
  return {
    proteinas: escalar(base.proteinas),
    carbohidratos: escalar(base.carbohidratos),
    grasas: escalar(base.grasas),
  };
}
