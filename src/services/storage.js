import AsyncStorage from '@react-native-async-storage/async-storage';
import { eliminarFotos } from './fotosStorage';
import {
  calcularAreasDia,
  calcularContextoHabitos,
  calcularScoreVaso,
  contextoDeFecha,
  obtenerNivelColor,
} from '../utils/waterGlassEngine';
import { esFechaValida } from '../utils/dateUtilsLocal';
import { ingredientesGuardados } from '../utils/ingredientes';
import { PESO_MAX_KG, PESO_MIN_KG } from '../utils/entradaNumerica';
import { normalizarNombre } from '../utils/progresoEjercicio';
import { clavesAnterioresEjercicio } from '../utils/nombresEjercicio';
import { esCardio, sanearDatosCardio } from '../utils/cardio';
import { sanearRutinaEnCurso } from '../utils/rutinas';
import {
  cuentaParaRecords,
  opcionalesValidos,
  pesoEfectivo,
  quitarOpcionalesInvalidos,
  sanearCamposSerie,
} from '../utils/tipoSerie';
import { avisarCambioHabitos } from '../utils/avisoHabitos';
import { META_AGUA_POR_DEFECTO } from '../utils/metaAgua';
import { esMetaEstudioValida, resolverMetaEstudio } from '../utils/metaEstudio';
import { cargarSesionesEstudio } from './estudioStorage';
import { cargarCheckins } from './checkin';

export const STORAGE_KEY = '@fitness_tracker_entrenamientos_v1';
export const STORAGE_KEY_COMIDAS = '@fitness_tracker_comidas_v1';
export const STORAGE_KEY_PERFIL = '@fitness_tracker_perfil_v1';
export const STORAGE_KEY_CAMBIOS_FISICOS = '@fitness_tracker_cambios_fisicos_v1';
export const STORAGE_KEY_CATALOGO_PERSONALIZADO =
  '@fitness_tracker_catalogo_personalizado_v1';
export const STORAGE_KEY_SESION_ACTIVA_DRAFT =
  '@fitness_tracker_sesion_activa_draft_v1';
export const STORAGE_KEY_DIAS_DESCANSO =
  '@fitness_tracker_dias_descanso_v1';
export const STORAGE_KEY_META_NUTRICION =
  '@fitness_tracker_meta_nutricion_v1';
export const STORAGE_KEY_NOTAS_EJERCICIO =
  '@fitness_tracker_notas_ejercicio_v1';
/** Largo máximo de una nota por ejercicio (Spec 062). */
export const MAX_LARGO_NOTA_EJERCICIO = 200;
export const STORAGE_KEY_AGUA = '@fitness_tracker_agua_v1';
/** Tope diario de agua en mililitros (Spec 063). */
export const MAX_AGUA_ML = 10000;
/** Meta diaria de estudio en minutos (Spec 114, RF-1): un número entero de 5 a 720. */
export const STORAGE_KEY_META_ESTUDIO = '@fitness_tracker_meta_estudio_v1';

export const OBJETIVOS_PERFIL_VALIDOS = [
  'Mantenimiento',
  'Volumen',
  'Definición',
  'Recomposición',
];

export const SEXOS_PERFIL_VALIDOS = ['Hombre', 'Mujer'];

/**
 * Propiedades base por defecto del perfil del usuario (RF-2, RF-3, RF-4, Spec 010).
 * Se emplean como fallback seguro antes de completar el Onboarding Biométrico.
 */
export const PERFIL_USUARIO_BASE = {
  nombre: '',
  alturaCm: 182,
  alturaMetros: 1.82,
  pesoKgBase: 74,
  pesoKgActual: 74,
  sexo: 'Hombre',
  fechaNacimiento: '2010-11-26',
  fechaInicioEntreno: '2025-11-01',
  objetivo: 'Mantenimiento',
  // Spec 069: datos para las metas; null = no respondido (se usan las fórmulas de la Spec 028).
  nivelActividad: null,
  diasEntrenoSemana: null,
  ritmoKgSemana: null,
  preferenciaProteina: null,
  porcentajeGrasa: null,
  onboardingCompletado: false,
  // Spec 093: «Saltar por ahora» lo pone en true para no volver a abrir la bienvenida en cada arranque.
  onboardingSaltado: false,
  // Spec 107 (RF-5): el usuario eligió el objetivo en Físico sin alta completa.
  objetivoElegido: false,
  // Spec 187: alta guardada en el paso 6 sin las preguntas de metas; Inicio invita a terminarlas.
  metasPendientes: false,
  // Spec 189: preguntas de metas ya respondidas en un alta a medias (las demás salen sin marcar).
  metasRespondidas: [],
  actualizadoEn: null,
};

/** Spec 189: lista cerrada de preguntas de metas que se guardan a media alta. */
const METAS_RESPONDIBLES = ['nivelActividad', 'diasEntrenoSemana', 'fechaInicioEntreno'];
const sanearMetasRespondidas = (v) =>
  Array.isArray(v) ? METAS_RESPONDIBLES.filter((k) => v.includes(k)) : [];

/** Spec 069 (RF-6): valores admitidos de los datos de metas. */
export const NIVELES_ACTIVIDAD_VALIDOS = ['sedentaria', 'ligera', 'activa', 'muy_activa'];
export const RITMOS_VALIDOS = [0.25, 0.5, 0.75];
export const PREFERENCIAS_PROTEINA_VALIDAS = ['auto', 'sin_pesas', 'normal', 'alta', 'muy_alta'];

/** Sanea los 5 datos de metas; un valor inválido queda en null. */
export const sanearCamposMeta = (datos = {}) => {
  const dias = Number(datos.diasEntrenoSemana);
  const ritmo = Number(datos.ritmoKgSemana);
  const grasa = Number(datos.porcentajeGrasa);
  return {
    nivelActividad: NIVELES_ACTIVIDAD_VALIDOS.includes(datos.nivelActividad) ? datos.nivelActividad : null,
    diasEntrenoSemana:
      datos.diasEntrenoSemana !== null && datos.diasEntrenoSemana !== '' && Number.isInteger(dias) && dias >= 0 && dias <= 7
        ? dias
        : null,
    ritmoKgSemana: RITMOS_VALIDOS.includes(ritmo) ? ritmo : null,
    preferenciaProteina: PREFERENCIAS_PROTEINA_VALIDAS.includes(datos.preferenciaProteina)
      ? datos.preferenciaProteina
      : null,
    porcentajeGrasa:
      datos.porcentajeGrasa !== null && datos.porcentajeGrasa !== '' && Number.isFinite(grasa) && grasa >= 5 && grasa <= 60
        ? Math.round(grasa * 10) / 10
        : null,
  };
};

const sanitizarNombrePerfil = (nombre) =>
  String(nombre ?? '')
    .replace(/[\r\n]+/g, ' ')
    .trim()
    .slice(0, 40);

const sanitizarAlturaCm = (valor, fallback = PERFIL_USUARIO_BASE.alturaCm) => {
  if (valor === undefined || valor === null || valor === '') {
    return fallback;
  }
  const num = Number(valor);
  if (!Number.isFinite(num) || num <= 0) {
    return fallback;
  }
  const redondeado = Math.round(num);
  return Math.min(230, Math.max(120, redondeado));
};

export const sanitizarPesoKg = (valor, fallback = PERFIL_USUARIO_BASE.pesoKgBase) => {
  if (valor === undefined || valor === null || valor === '') {
    return fallback;
  }
  const num = Number(valor);
  if (!Number.isFinite(num) || num <= 0) {
    return fallback;
  }
  const redondeado = Math.round(num * 10) / 10;
  // Spec 106 (D1): un solo rango de peso corporal, 20–300 kg.
  return Math.min(PESO_MAX_KG, Math.max(PESO_MIN_KG, redondeado));
};

/**
 * Calcula una fecha en formato local YYYY-MM-DD empleando el reloj del dispositivo.
 * @param {Date} [fecha=new Date()]
 * @returns {string} Fecha formateada en YYYY-MM-DD
 */
export const obtenerFechaLocal = (fecha = new Date()) => {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
};

/**
 * Parsea y valida una fecha local en formato YYYY-MM-DD usando aritmética entera
 * sin invocar jamás new Date("YYYY-MM-DD") ni toISOString() (Defensa 2).
 * Verifica años bisiestos y el número máximo de días de cada mes.
 * @param {string} fechaISO
 * @param {string} [fallbackISO='2010-11-26']
 * @returns {{ anio: number, mes: number, dia: number, iso: string, legible: string }}
 */
export const parsearFechaLocalYYYYMMDD = (
  fechaISO,
  fallbackISO = '2010-11-26'
) => {
  const intentarParsear = (cadena) => {
    const limpio = String(cadena || '').trim();
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(limpio);
    if (!match) return null;

    const anio = parseInt(match[1], 10);
    const mes = parseInt(match[2], 10);
    const dia = parseInt(match[3], 10);

    if (anio < 1900 || anio > 2100) return null;
    if (mes < 1 || mes > 12) return null;

    const maxDiasMes = new Date(anio, mes, 0).getDate();
    if (dia < 1 || dia > maxDiasMes) return null;

    const mm = String(mes).padStart(2, '0');
    const dd = String(dia).padStart(2, '0');

    return {
      anio,
      mes,
      dia,
      iso: `${anio}-${mm}-${dd}`,
      legible: `${dd}/${mm}/${anio}`,
    };
  };

  return (
    intentarParsear(fechaISO) ||
    intentarParsear(fallbackISO) || {
      anio: 2010,
      mes: 11,
      dia: 26,
      iso: '2010-11-26',
      legible: '26/11/2010',
    }
  );
};

/**
 * Calcula en tiempo constante O(1) la edad exacta del usuario a partir de su fecha de nacimiento
 * usando únicamente aritmética entera sobre la fecha local (RF-2, Spec 010).
 * @param {Date} [fechaReferencia=new Date()]
 * @param {string} [fechaNacimientoISO=PERFIL_USUARIO_BASE.fechaNacimiento]
 * @returns {{ anios: number, fechaNacimiento: string, fechaNacimientoISO: string, texto: string }}
 */
export const calcularEdadExacta = (
  fechaReferencia = new Date(),
  fechaNacimientoISO = PERFIL_USUARIO_BASE.fechaNacimiento
) => {
  if (typeof fechaReferencia === 'string') {
    fechaNacimientoISO = fechaReferencia;
    fechaReferencia = new Date();
  } else if (!(fechaReferencia instanceof Date)) {
    fechaReferencia = new Date();
  }

  const parsed = parsearFechaLocalYYYYMMDD(
    fechaNacimientoISO,
    PERFIL_USUARIO_BASE.fechaNacimiento
  );
  const anioActual = fechaReferencia.getFullYear();
  const mesActual = fechaReferencia.getMonth() + 1;
  const diaActual = fechaReferencia.getDate();

  let anios = anioActual - parsed.anio;
  if (
    mesActual < parsed.mes ||
    (mesActual === parsed.mes && diaActual < parsed.dia)
  ) {
    anios -= 1;
  }

  const edadSegura = Math.max(0, anios);
  return {
    anios: edadSegura,
    fechaNacimiento: parsed.legible,
    fechaNacimientoISO: parsed.iso,
    texto: `${edadSegura} años`,
  };
};

/**
 * Calcula en tiempo constante O(1) el tiempo que el usuario lleva entrenando
 * desde su fecha de inicio usando únicamente aritmética entera local (RF-3, Spec 010).
 * @param {Date} [fechaReferencia=new Date()]
 * @param {string} [fechaInicioISO=PERFIL_USUARIO_BASE.fechaInicioEntreno]
 * @returns {{ anios: number, meses: number, dias: number, mesesTotales: number, fechaInicio: string, fechaInicioISO: string, texto: string }}
 */
export const calcularTiempoEntrenando = (
  fechaReferencia = new Date(),
  fechaInicioISO = PERFIL_USUARIO_BASE.fechaInicioEntreno
) => {
  if (typeof fechaReferencia === 'string') {
    fechaInicioISO = fechaReferencia;
    fechaReferencia = new Date();
  } else if (!(fechaReferencia instanceof Date)) {
    fechaReferencia = new Date();
  }

  const parsed = parsearFechaLocalYYYYMMDD(
    fechaInicioISO,
    PERFIL_USUARIO_BASE.fechaInicioEntreno
  );
  const anioActual = fechaReferencia.getFullYear();
  const mesActual = fechaReferencia.getMonth() + 1;
  const diaActual = fechaReferencia.getDate();

  let mesesTotales =
    (anioActual - parsed.anio) * 12 + (mesActual - parsed.mes);
  let dias = diaActual - parsed.dia;

  if (dias < 0) {
    mesesTotales -= 1;
    const diasMesAnterior = new Date(anioActual, mesActual - 1, 0).getDate();
    dias += diasMesAnterior;
  }

  if (mesesTotales < 0 || (mesesTotales === 0 && dias <= 0)) {
    return {
      anios: 0,
      meses: 0,
      dias: 0,
      mesesTotales: 0,
      fechaInicio: parsed.legible,
      fechaInicioISO: parsed.iso,
      texto: 'Recién iniciado',
    };
  }

  const anios = Math.floor(mesesTotales / 12);
  const meses = mesesTotales % 12;

  const partes = [];
  if (anios > 0) {
    partes.push(`${anios} ${anios === 1 ? 'año' : 'años'}`);
  }
  if (meses > 0) {
    partes.push(`${meses} ${meses === 1 ? 'mes' : 'meses'}`);
  }
  if (dias > 0 || partes.length === 0) {
    partes.push(`${dias} ${dias === 1 ? 'día' : 'días'}`);
  }

  return {
    anios,
    meses,
    dias,
    mesesTotales,
    fechaInicio: parsed.legible,
    fechaInicioISO: parsed.iso,
    texto: partes.length > 1 ? `${partes.slice(0, -1).join(', ')} y ${partes[partes.length - 1]}` : partes[0],
  };
};

/**
 * Calcula una fecha local YYYY-MM-DD de inicio de entrenamiento a partir de
 * años y meses de antigüedad usando aritmética entera local (Spec 010).
 * @param {{ anios?: number, meses?: number }} [antiguedad={}]
 * @param {Date} [fechaReferencia=new Date()]
 * @returns {string} Fecha en formato YYYY-MM-DD
 */
export const calcularFechaInicioDesdeAntiguedad = (
  { anios = 0, meses = 0 } = {},
  fechaReferencia = new Date()
) => {
  const aniosLimpios = Math.max(0, Math.min(80, parseInt(anios, 10) || 0));
  const mesesLimpios = Math.max(0, Math.min(11, parseInt(meses, 10) || 0));
  const totalMesesRestar = aniosLimpios * 12 + mesesLimpios;

  const anioRef = fechaReferencia.getFullYear();
  const mesRef = fechaReferencia.getMonth() + 1;
  const diaRef = fechaReferencia.getDate();

  const mesesAbsolutos = anioRef * 12 + (mesRef - 1) - totalMesesRestar;
  const anioInicio = Math.max(1900, Math.floor(mesesAbsolutos / 12));
  const mesInicio = (((mesesAbsolutos % 12) + 12) % 12) + 1;
  const maxDiasMesDestino = new Date(anioInicio, mesInicio, 0).getDate();
  const diaInicio = Math.min(diaRef, maxDiasMesDestino);

  const mm = String(mesInicio).padStart(2, '0');
  const dd = String(diaInicio).padStart(2, '0');
  return `${anioInicio}-${mm}-${dd}`;
};

/**
 * Carga el perfil físico del usuario desde AsyncStorage fusionándolo de forma inmutable
 * con las propiedades base y sanitizando rangos biométricos (Defensa 4, Spec 010).
 * @returns {Promise<Object>}
 */
export const cargarPerfilUsuario = async () => {
  try {
    const jsonValue = await AsyncStorage.getItem(STORAGE_KEY_PERFIL);
    if (!jsonValue) {
      return { ...PERFIL_USUARIO_BASE };
    }

    const parsed = JSON.parse(jsonValue);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ...PERFIL_USUARIO_BASE };
    }

    const nombreResuelto = sanitizarNombrePerfil(parsed.nombre);
    const sexoResuelto = SEXOS_PERFIL_VALIDOS.includes(parsed.sexo)
      ? parsed.sexo
      : PERFIL_USUARIO_BASE.sexo;
    const fechaNacimientoResuelta = parsearFechaLocalYYYYMMDD(
      parsed.fechaNacimiento,
      PERFIL_USUARIO_BASE.fechaNacimiento
    ).iso;
    const fechaInicioEntrenoResuelta = parsearFechaLocalYYYYMMDD(
      parsed.fechaInicioEntreno,
      PERFIL_USUARIO_BASE.fechaInicioEntreno
    ).iso;
    const alturaCmResuelta = sanitizarAlturaCm(
      parsed.alturaCm,
      PERFIL_USUARIO_BASE.alturaCm
    );
    const alturaMetrosResuelta = Math.round(alturaCmResuelta) / 100;
    const pesoKgBaseResuelto = sanitizarPesoKg(
      parsed.pesoKgBase,
      PERFIL_USUARIO_BASE.pesoKgBase
    );
    const pesoKgActualResuelto = sanitizarPesoKg(
      parsed.pesoKgActual,
      pesoKgBaseResuelto
    );
    const objetivoGuardado = OBJETIVOS_PERFIL_VALIDOS.includes(parsed.objetivo)
      ? parsed.objetivo
      : PERFIL_USUARIO_BASE.objetivo;

    return {
      ...PERFIL_USUARIO_BASE,
      nombre: nombreResuelto,
      sexo: sexoResuelto,
      fechaNacimiento: fechaNacimientoResuelta,
      fechaInicioEntreno: fechaInicioEntrenoResuelta,
      alturaCm: alturaCmResuelta,
      alturaMetros: alturaMetrosResuelta,
      pesoKgBase: pesoKgBaseResuelto,
      pesoKgActual: pesoKgActualResuelto,
      objetivo: objetivoGuardado,
      ...sanearCamposMeta(parsed),
      onboardingCompletado: Boolean(parsed.onboardingCompletado),
      onboardingSaltado: parsed.onboardingSaltado === true,
      objetivoElegido: parsed.objetivoElegido === true,
      metasPendientes: parsed.metasPendientes === true,
      metasRespondidas: sanearMetasRespondidas(parsed.metasRespondidas),
      actualizadoEn: Number(parsed.actualizadoEn) || null,
    };
  } catch (error) {
    console.error('Error al cargar perfil del usuario:', error);
    return { ...PERFIL_USUARIO_BASE };
  }
};

/**
 * Guarda de forma inmutable el perfil biométrico completo del usuario en AsyncStorage
 * sanitizando todos los campos y marcando onboardingCompletado = true (Spec 010).
 * @param {Object} [datosPerfil={}]
 * @returns {Promise<Object>} Copia inmutable del perfil guardado
 */
export const guardarPerfilCompletoUsuario = async (datosPerfil = {}) => {
  try {
    const perfilActual = await cargarPerfilUsuario();
    const hoyISO = obtenerFechaLocal(new Date());

    const nombreResuelto =
      datosPerfil.nombre !== undefined
        ? sanitizarNombrePerfil(datosPerfil.nombre)
        : perfilActual.nombre;

    const sexoResuelto = SEXOS_PERFIL_VALIDOS.includes(datosPerfil.sexo)
      ? datosPerfil.sexo
      : perfilActual.sexo;

    let fechaNacimientoResuelta = parsearFechaLocalYYYYMMDD(
      datosPerfil.fechaNacimiento ?? perfilActual.fechaNacimiento,
      perfilActual.fechaNacimiento
    ).iso;
    if (fechaNacimientoResuelta > hoyISO) {
      fechaNacimientoResuelta = perfilActual.fechaNacimiento;
    }

    let fechaInicioCandidata = datosPerfil.fechaInicioEntreno;
    if (
      !fechaInicioCandidata &&
      (datosPerfil.antiguedadAnios !== undefined ||
        datosPerfil.antiguedadMeses !== undefined)
    ) {
      fechaInicioCandidata = calcularFechaInicioDesdeAntiguedad({
        anios: datosPerfil.antiguedadAnios,
        meses: datosPerfil.antiguedadMeses,
      });
    }

    let fechaInicioEntrenoResuelta = parsearFechaLocalYYYYMMDD(
      fechaInicioCandidata ?? perfilActual.fechaInicioEntreno,
      perfilActual.fechaInicioEntreno
    ).iso;
    if (fechaInicioEntrenoResuelta > hoyISO) {
      fechaInicioEntrenoResuelta = hoyISO;
    }

    const alturaCandidata =
      datosPerfil.alturaCm ?? datosPerfil.estaturaCm ?? perfilActual.alturaCm;
    const alturaCmResuelta = sanitizarAlturaCm(
      alturaCandidata,
      perfilActual.alturaCm
    );
    const alturaMetrosResuelta = Math.round(alturaCmResuelta) / 100;

    const pesoBaseCandidato =
      datosPerfil.pesoKgBase ??
      datosPerfil.pesoInicialKg ??
      datosPerfil.pesoKg ??
      perfilActual.pesoKgBase;
    const pesoKgBaseResuelto = sanitizarPesoKg(
      pesoBaseCandidato,
      perfilActual.pesoKgBase
    );

    let pesoKgActualResuelto = perfilActual.pesoKgActual;
    if (!perfilActual.onboardingCompletado) {
      pesoKgActualResuelto = pesoKgBaseResuelto;
    } else if (
      datosPerfil.pesoKgActual !== undefined &&
      datosPerfil.pesoKgActual !== null
    ) {
      pesoKgActualResuelto = sanitizarPesoKg(
        datosPerfil.pesoKgActual,
        pesoKgBaseResuelto
      );
    } else if (
      datosPerfil.actualizarPesoActual !== false ||
      perfilActual.pesoKgActual === perfilActual.pesoKgBase
    ) {
      pesoKgActualResuelto = pesoKgBaseResuelto;
    }

    const objetivoResuelto = OBJETIVOS_PERFIL_VALIDOS.includes(
      datosPerfil.objetivo
    )
      ? datosPerfil.objetivo
      : perfilActual.objetivo;

    const nuevoPerfil = {
      ...perfilActual,
      nombre: nombreResuelto,
      sexo: sexoResuelto,
      fechaNacimiento: fechaNacimientoResuelta,
      fechaInicioEntreno: fechaInicioEntrenoResuelta,
      alturaCm: alturaCmResuelta,
      alturaMetros: alturaMetrosResuelta,
      pesoKgBase: pesoKgBaseResuelto,
      pesoKgActual: pesoKgActualResuelto,
      objetivo: objetivoResuelto,
      // Spec 069: cada dato de metas se sanea si viene; si no, se conserva el guardado.
      ...sanearCamposMeta(
        Object.fromEntries(
          ['nivelActividad', 'diasEntrenoSemana', 'ritmoKgSemana', 'preferenciaProteina', 'porcentajeGrasa'].map((k) => [
            k,
            datosPerfil[k] !== undefined ? datosPerfil[k] : perfilActual[k],
          ])
        )
      ),
      onboardingCompletado: true,
      // Spec 093: completar el alta deja de contar como «saltado».
      onboardingSaltado: false,
      // Spec 187: solo cambia si se pide; si no, se conserva.
      metasPendientes:
        datosPerfil.metasPendientes !== undefined ? datosPerfil.metasPendientes === true : perfilActual.metasPendientes === true,
      // Spec 189: igual que la marca, se conserva si no viene.
      metasRespondidas: sanearMetasRespondidas(
        datosPerfil.metasRespondidas !== undefined ? datosPerfil.metasRespondidas : perfilActual.metasRespondidas
      ),
      actualizadoEn: Date.now(),
    };

    await AsyncStorage.setItem(STORAGE_KEY_PERFIL, JSON.stringify(nuevoPerfil));
    avisarCambioHabitos();
    return { ...nuevoPerfil };
  } catch (error) {
    console.error('Error al guardar el perfil completo del usuario:', error);
    return { ...PERFIL_USUARIO_BASE };
  }
};

/**
 * Spec 093 (RF-3): «Saltar por ahora». Guarda solo las marcas sobre lo que ya hubiera guardado
 * (nunca los valores por defecto del perfil) para que la bienvenida no vuelva en cada arranque.
 * Un perfil ya completado no se toca. Lanza el error si no se pudo escribir.
 * @returns {Promise<Object>} El perfil tal como lo devuelve cargarPerfilUsuario
 */
export const marcarOnboardingSaltado = async (nombre) => {
  let guardado = {};
  try {
    const parsed = JSON.parse((await AsyncStorage.getItem(STORAGE_KEY_PERFIL)) || 'null');
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) guardado = parsed;
  } catch (_error) {
    guardado = {};
  }
  if (guardado.onboardingCompletado === true) return cargarPerfilUsuario();
  const nuevo = {
    ...guardado,
    // Spec 244: el nombre ya escrito en el alta se conserva (si el perfil aún no tiene uno).
    ...(typeof nombre === 'string' && nombre.trim() && !String(guardado.nombre ?? '').trim() ? { nombre: nombre.trim() } : {}),
    onboardingSaltado: true,
    onboardingCompletado: false,
    actualizadoEn: Date.now(),
  };
  await AsyncStorage.setItem(STORAGE_KEY_PERFIL, JSON.stringify(nuevo));
  avisarCambioHabitos();
  return cargarPerfilUsuario();
};

/**
 * Actualiza de forma inmutable el objetivo del usuario ('Mantenimiento', 'Volumen', 'Definición', 'Recomposición') (RF-4).
 * @param {string} nuevoObjetivo
 * @returns {Promise<Object>} Perfil actualizado e inmutable
 */
export const actualizarObjetivoPerfil = async (nuevoObjetivo) => {
  try {
    const perfilActual = await cargarPerfilUsuario();
    const objetivoNormalizado = OBJETIVOS_PERFIL_VALIDOS.includes(nuevoObjetivo)
      ? nuevoObjetivo
      : PERFIL_USUARIO_BASE.objetivo;

    const nuevoPerfil = {
      ...perfilActual,
      objetivo: objetivoNormalizado,
      objetivoElegido: true,
      actualizadoEn: Date.now(),
    };

    await AsyncStorage.setItem(STORAGE_KEY_PERFIL, JSON.stringify(nuevoPerfil));
    avisarCambioHabitos();
    return { ...nuevoPerfil };
  } catch (error) {
    console.error('Error al actualizar el objetivo del perfil:', error);
    return { ...PERFIL_USUARIO_BASE };
  }
};

/**
 * Spec 131: si una lista guardada está dañada (JSON roto o no es un arreglo), se aparta una copia del texto crudo en
 * `<clave>:corrupto:<marca>` antes de tratarla como vacía, para que el siguiente guardado no borre el historial sin
 * dejar rastro. Mismo convenio que `estudioStorage.leerArregloEstricto` (el respaldo excluye estas claves y «Borrar
 * todo» las quita). Una sola copia por texto y sesión: las lecturas repetidas no crean copias de más.
 */
const copiasApartadas = new Map();
const apartarCopiaDanada = async (clave, crudo) => {
  if (typeof crudo !== 'string' || copiasApartadas.get(clave) === crudo) return;
  copiasApartadas.set(clave, crudo);
  try {
    // Entre sesiones el Map se pierde: si ya hay una copia con el mismo texto, no se escribe otra.
    const previas = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(`${clave}:corrupto:`));
    if (previas.length && (await AsyncStorage.multiGet(previas)).some(([, v]) => v === crudo)) return;
    await AsyncStorage.setItem(`${clave}:corrupto:${Date.now()}`, crudo);
  } catch {
    // si no se puede apartar, se sigue como antes
  }
};
export const __reiniciarCopiasDanadasParaTests = () => copiasApartadas.clear();

/** Spec 131: un elemento que no es un objeto (p. ej. `null`) no tumba la lista entera; se omite. */
const esRegistro = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);

/**
 * Carga la lista completa de entrenamientos almacenados en AsyncStorage.
 * Garantiza inmutabilidad devolviendo una nueva instancia de arreglo y clonando seriesDetalle.
 * @returns {Promise<Array<Object>>}
 */
export const cargarEntrenamientos = async ({ onErrorLectura } = {}) => {
  let jsonValue = null;
  try {
    jsonValue = await AsyncStorage.getItem(STORAGE_KEY);
    if (!jsonValue) {
      return [];
    }

    const parsed = JSON.parse(jsonValue);
    if (!Array.isArray(parsed)) {
      await apartarCopiaDanada(STORAGE_KEY, jsonValue);
      onErrorLectura?.();
      return [];
    }

    // Spec 121: cada serie se copia tal cual y solo se quitan los opcionales no válidos (`tipo`, `rpe`, `asistida`).
    return parsed.filter(esRegistro).map((registro) => {
      const corporal = registro?.implemento === 'Corporal';
      return {
        ...registro,
        seriesDetalle: Array.isArray(registro.seriesDetalle)
          ? registro.seriesDetalle.map((s) => quitarOpcionalesInvalidos(s, { corporal }))
          : [],
      };
    });
  } catch (error) {
    console.error('Error al cargar entrenamientos desde AsyncStorage:', error);
    onErrorLectura?.();
    if (error instanceof SyntaxError) await apartarCopiaDanada(STORAGE_KEY, jsonValue);
    return [];
  }
};

/**
 * Sanea las series y calcula los agregados de un registro con detalle (Spec 031).
 * No captura errores: lo comparten guardarEntrenamiento y actualizarEntrenamiento.
 */
const normalizarSeriesYAgregados = (seriesDetalle, { corporal = false } = {}) => {
  // Spec 121: se conservan `tipo`, `rpe` y `asistida` válidos. Los agregados solo cuentan las series que no son
  // de calentamiento, y una asistida pesa 0 kg; `series` cuenta todas.
  const sanitizadas = seriesDetalle.map((s, idx) => sanearCamposSerie(s, idx, { corporal }));
  const cuentan = sanitizadas.filter(cuentaParaRecords);
  const pesoMaximo = cuentan.reduce((max, cur) => Math.max(max, pesoEfectivo(cur)), 0);
  return {
    seriesDetalle: sanitizadas,
    series: sanitizadas.length,
    // Spec 126 (RF-7): los segundos de una plancha no se suman como repeticiones.
    repeticiones: cuentan.reduce((acc, cur) => acc + (cur.segundos === true ? 0 : cur.repeticiones), 0),
    peso: pesoMaximo,
    pesoMaximo,
    volumenTotal: cuentan.reduce((acc, cur) => acc + pesoEfectivo(cur) * cur.repeticiones, 0),
  };
};

/**
 * Guarda un nuevo registro de entrenamiento de manera inmutable en AsyncStorage.
 * Soporta tanto estructura híbrida nueva (con seriesDetalle) como legado (series, repeticiones, peso).
 * @param {Object} nuevoRegistro - Datos del entrenamiento
 * @returns {Promise<Array<Object>>} Lista actualizada e inmutable de entrenamientos
 */
export const guardarEntrenamiento = async (nuevoRegistro) => {
  try {
    const entrenamientosActuales = await cargarEntrenamientos();
    const fechaLocal = nuevoRegistro?.fecha || obtenerFechaLocal(new Date());

    const tieneSeriesDetalle =
      Array.isArray(nuevoRegistro?.seriesDetalle) &&
      nuevoRegistro.seriesDetalle.length > 0;

    let registroNormalizado;

    if (tieneSeriesDetalle) {
      const agregados = normalizarSeriesYAgregados(nuevoRegistro.seriesDetalle, {
        corporal: String(nuevoRegistro?.implemento ?? '').trim() === 'Corporal',
      });
      const seriesDetalleSanitizadas = agregados.seriesDetalle;
      const totalSeries = agregados.series;
      const repsTotales = agregados.repeticiones;
      const maxPeso = agregados.pesoMaximo;
      const volTotal = agregados.volumenTotal;

      registroNormalizado = {
        id:
          nuevoRegistro?.id ||
          `${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
        ejercicio: String(nuevoRegistro?.ejercicio ?? '').trim(),
        grupoMuscular:
          String(nuevoRegistro?.grupoMuscular ?? '').trim() || 'General',
        implemento: String(nuevoRegistro?.implemento ?? '').trim() || 'Otro',
        series: totalSeries,
        repeticiones: repsTotales,
        peso: maxPeso,
        pesoMaximo: maxPeso,
        volumenTotal: volTotal,
        seriesDetalle: seriesDetalleSanitizadas,
        fecha: fechaLocal,
        creadoEn: Date.now(),
      };
    } else {
      const numSeries = Number(nuevoRegistro?.series) || 0;
      const numRepeticiones = Number(nuevoRegistro?.repeticiones) || 0;
      const numPeso = Number(nuevoRegistro?.peso) || 0;

      registroNormalizado = {
        id:
          nuevoRegistro?.id ||
          `${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
        ejercicio: String(nuevoRegistro?.ejercicio ?? '').trim(),
        grupoMuscular:
          String(nuevoRegistro?.grupoMuscular ?? '').trim() || 'General',
        implemento: String(nuevoRegistro?.implemento ?? '').trim() || 'Otro',
        series: numSeries,
        repeticiones: numRepeticiones,
        peso: numPeso,
        pesoMaximo: numPeso,
        volumenTotal: numSeries * numRepeticiones * numPeso,
        seriesDetalle: [],
        fecha: fechaLocal,
        creadoEn: Date.now(),
      };
    }

    const nuevaListaInmutable = [
      registroNormalizado,
      ...entrenamientosActuales.map((item) => ({
        ...item,
        seriesDetalle: Array.isArray(item.seriesDetalle)
          ? item.seriesDetalle.map((s) => ({ ...s }))
          : [],
      })),
    ];

    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(nuevaListaInmutable)
    );

    return nuevaListaInmutable.map((item) => ({
      ...item,
      seriesDetalle: Array.isArray(item.seriesDetalle)
        ? item.seriesDetalle.map((s) => ({ ...s }))
        : [],
    }));
  } catch (error) {
    console.error('Error al guardar entrenamiento en AsyncStorage:', error);
    return [];
  }
};

/**
 * Actualiza las series de un registro guardado (Spec 031, RF-3).
 * Conserva id, fecha, creadoEn, ejercicio, grupo e implemento; recalcula los agregados.
 * Lanza si el id no existe, si no hay series o si falla la escritura.
 */
export const actualizarEntrenamiento = async (id, seriesDetalle) => {
  if (!Array.isArray(seriesDetalle) || seriesDetalle.length === 0) {
    throw new Error('Debes registrar al menos 1 serie.');
  }
  const actuales = await cargarEntrenamientos();
  const indice = actuales.findIndex((r) => String(r.id) === String(id));
  if (indice === -1) {
    throw new Error('No se encontró el ejercicio que quieres editar.');
  }
  // Spec 097: un cardio se edita con actualizarCardio, nunca con series.
  if (esCardio(actuales[indice])) {
    throw new Error('Este registro es de cardio.');
  }
  const agregados = normalizarSeriesYAgregados(seriesDetalle, {
    corporal: actuales[indice]?.implemento === 'Corporal',
  });
  const nuevaLista = actuales.map((registro, idx) =>
    idx === indice ? { ...registro, ...agregados } : registro
  );
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nuevaLista));
  return nuevaLista.map((item) => ({
    ...item,
    seriesDetalle: Array.isArray(item.seriesDetalle)
      ? item.seriesDetalle.map((s) => ({ ...s }))
      : [],
  }));
};

/**
 * Devuelve una lista nueva con `item` en `min(indice, length)` (Spec 094).
 * @param {Array<Object>} lista
 * @param {Object} item
 * @param {number} indice
 * @returns {Array<Object>}
 */
/**
 * Cola por clave para borrar y restaurar (Spec 094): dos escrituras simultáneas (doble toque,
 * «Deshacer» mientras llega otro borrado) se ejecutan en orden y no se pisan.
 */
const colasPorClave = new Map();
export const encolarClave = (clave, tarea) => {
  const anterior = colasPorClave.get(clave) || Promise.resolve();
  const siguiente = anterior.then(tarea, tarea);
  colasPorClave.set(clave, siguiente.catch(() => {}));
  return siguiente;
};

const insertarEnIndice = (lista, item, indice) => {
  const n = Number.isInteger(indice) && indice >= 0 ? indice : lista.length;
  const posicion = Math.min(n, lista.length);
  return [...lista.slice(0, posicion), { ...item }, ...lista.slice(posicion)];
};

/**
 * Elimina de forma inmutable un registro de entrenamiento por su ID en AsyncStorage.
 * Lanza excepción si falla la escritura en AsyncStorage para mantener la consistencia visual (RF-12).
 * @param {string} id - Identificador único del entrenamiento a eliminar
 * @param {{ alBorrar?: (borrado: { item: Object, indice: number }) => void }} [opciones]
 *   `alBorrar` recibe el registro tal como estaba guardado y su índice, tras escribir (Spec 094).
 * @returns {Promise<Array<Object>>} Lista actualizada e inmutable de entrenamientos
 */
const eliminarEntrenamientoSinCola = async (id, opciones = {}) => {
  try {
    const entrenamientosActuales = await cargarEntrenamientos();
    const indiceBorrado = entrenamientosActuales.findIndex(
      (registro) => String(registro.id) === String(id)
    );
    const nuevaListaInmutable = entrenamientosActuales
      .filter((registro) => String(registro.id) !== String(id))
      .map((registro) => ({
        ...registro,
        seriesDetalle: Array.isArray(registro.seriesDetalle)
          ? registro.seriesDetalle.map((s) => ({ ...s }))
          : [],
      }));

    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(nuevaListaInmutable)
    );

    if (indiceBorrado >= 0 && typeof opciones.alBorrar === 'function') {
      opciones.alBorrar({
        item: entrenamientosActuales[indiceBorrado],
        indice: indiceBorrado,
      });
    }

    return nuevaListaInmutable.map((item) => ({
      ...item,
      seriesDetalle: Array.isArray(item.seriesDetalle)
        ? item.seriesDetalle.map((s) => ({ ...s }))
        : [],
    }));
  } catch (error) {
    console.error('Error al eliminar entrenamiento en AsyncStorage:', error);
    throw new Error('No se pudo eliminar el entrenamiento del almacenamiento local.');
  }
};

/**
 * Inserta un registro de nuevo en su posición original tras «Deshacer» (Spec 094).
 * Si el `id` ya está en la lista, no lo duplica. Lanza si falla la escritura.
 * @param {Object} item - El registro tal como estaba guardado
 * @param {number} indice - Su índice en la lista guardada antes de borrarlo
 * @returns {Promise<Array<Object>>} Lista actualizada e inmutable de entrenamientos
 */
const restaurarEntrenamientoSinCola = async (item, indice) => {
  try {
    const actuales = await cargarEntrenamientos();
    const yaEsta = actuales.some((registro) => String(registro.id) === String(item?.id));
    const nuevaLista = yaEsta ? actuales : insertarEnIndice(actuales, item, indice);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nuevaLista));
    return nuevaLista.map((registro) => ({
      ...registro,
      seriesDetalle: Array.isArray(registro.seriesDetalle)
        ? registro.seriesDetalle.map((s) => ({ ...s }))
        : [],
    }));
  } catch (error) {
    console.error('Error al restaurar entrenamiento en AsyncStorage:', error);
    throw new Error('No se pudo recuperar el entrenamiento.');
  }
};

export const eliminarEntrenamiento = (id, opciones = {}) =>
  encolarClave(STORAGE_KEY, () => eliminarEntrenamientoSinCola(id, opciones));
export const restaurarEntrenamiento = (item, indice) =>
  encolarClave(STORAGE_KEY, () => restaurarEntrenamientoSinCola(item, indice));

const clonarLista = (lista) =>
  lista.map((item) => ({
    ...item,
    seriesDetalle: Array.isArray(item.seriesDetalle) ? item.seriesDetalle.map((s) => ({ ...s })) : [],
  }));

/**
 * Guarda un cardio al principio de la lista de entrenamientos (Spec 097, RF-3).
 * Lanza si los datos o la fecha no son válidos o si falla la escritura (INC-014).
 * @param {{ actividad, ejercicio, minutos, distanciaKm }} datos
 * @param {string} fecha YYYY-MM-DD local
 * @returns {Promise<Array<Object>>}
 */
export const guardarCardio = (datos, fecha) =>
  encolarClave(STORAGE_KEY, async () => {
    const limpios = sanearDatosCardio(datos);
    if (!limpios) throw new Error('Revisa los datos del cardio.');
    if (!esFechaValida(fecha)) throw new Error('La fecha del cardio no es válida.');
    const actuales = await cargarEntrenamientos();
    const nuevo = {
      id: `${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
      tipo: 'cardio',
      ...limpios,
      grupoMuscular: 'Cardio',
      implemento: 'Ninguno',
      series: 0,
      repeticiones: 0,
      peso: 0,
      pesoMaximo: 0,
      volumenTotal: 0,
      seriesDetalle: [],
      fecha,
      creadoEn: Date.now(),
    };
    const nuevaLista = [nuevo, ...actuales];
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nuevaLista));
    return clonarLista(nuevaLista);
  });

/**
 * Cambia actividad, minutos y distancia de un cardio (Spec 097, RF-5). Conserva id, fecha y creadoEn.
 * Lanza si el registro no existe, no es cardio, los datos no son válidos o falla la escritura.
 */
export const actualizarCardio = (id, datos) =>
  encolarClave(STORAGE_KEY, async () => {
    const limpios = sanearDatosCardio(datos);
    if (!limpios) throw new Error('Revisa los datos del cardio.');
    const actuales = await cargarEntrenamientos();
    const indice = actuales.findIndex((r) => String(r.id) === String(id));
    if (indice === -1) throw new Error('No se encontró el cardio que quieres editar.');
    if (!esCardio(actuales[indice])) throw new Error('Este registro no es de cardio.');
    const nuevaLista = actuales.map((registro, idx) =>
      idx === indice
        ? { ...registro, ...limpios, id: registro.id, fecha: registro.fecha, creadoEn: registro.creadoEn }
        : registro
    );
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nuevaLista));
    return clonarLista(nuevaLista);
  });

/**
 * Carga el catálogo de ejercicios personalizados creados por el usuario desde AsyncStorage (RF-8).
 * @returns {Promise<Array<{ id: string, nombre: string, grupoMuscular: string, implemento: string }>>}
 */
export const cargarCatalogoPersonalizado = async () => {
  try {
    const jsonValue = await AsyncStorage.getItem(
      STORAGE_KEY_CATALOGO_PERSONALIZADO
    );
    if (!jsonValue) {
      return [];
    }
    const parsed = JSON.parse(jsonValue);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.map((item) => ({ ...item }));
  } catch (error) {
    console.error('Error al cargar catálogo personalizado:', error);
    return [];
  }
};

/**
 * Guarda un ejercicio personalizado en AsyncStorage validando longitud mínima y duplicados (RF-8).
 * Directriz 7: Validar nombre.trim().length >= 2, normalizar texto y evitar duplicados exactos.
 * @param {{ nombre: string, grupoMuscular: string, implemento: string }} ejercicio
 * @returns {Promise<Array<Object>>} Lista actualizada de ejercicios personalizados
 */
export const guardarEjercicioPersonalizado = async (ejercicio) => {
  try {
    const nombreLimpio = String(ejercicio?.nombre ?? '').trim();
    if (nombreLimpio.length < 2) {
      throw new Error(
        'El nombre del ejercicio debe contener al menos 2 caracteres.'
      );
    }

    const grupoLimpio = String(ejercicio?.grupoMuscular ?? 'Pecho').trim();
    const implementoLimpio = String(ejercicio?.implemento ?? 'Barra').trim();

    const catalogoActual = await cargarCatalogoPersonalizado();

    const nombreNormalizado = nombreLimpio.toLowerCase();
    const yaExiste = catalogoActual.some(
      (item) => item.nombre.trim().toLowerCase() === nombreNormalizado
    );

    if (yaExiste) {
      throw new Error('Ya existe un ejercicio personalizado con este nombre.');
    }

    const nuevoItem = {
      id: `pers-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      nombre: nombreLimpio,
      grupoMuscular: grupoLimpio,
      implemento: implementoLimpio,
      esPersonalizado: true,
      creadoEn: Date.now(),
    };

    const nuevaListaInmutable = [
      nuevoItem,
      ...catalogoActual.map((item) => ({ ...item })),
    ];

    await AsyncStorage.setItem(
      STORAGE_KEY_CATALOGO_PERSONALIZADO,
      JSON.stringify(nuevaListaInmutable)
    );

    return nuevaListaInmutable.map((item) => ({ ...item }));
  } catch (error) {
    console.error('Error al guardar ejercicio personalizado:', error);
    throw error;
  }
};

/**
 * Carga el borrador de sesión activa (Live Mode) si existe en AsyncStorage (RF-11, RF-12).
 * @param {Object} [opciones]
 * @param {boolean} [opciones.propagarErrorDeLectura] Rechaza la promesa si falla getItem.
 * @returns {Promise<Object|null>} Objeto de borrador o null
 */
export const cargarSesionActivaDraft = async ({ propagarErrorDeLectura = false } = {}) => {
  let jsonValue;
  try {
    jsonValue = await AsyncStorage.getItem(STORAGE_KEY_SESION_ACTIVA_DRAFT);
  } catch (error) {
    console.error('Error al cargar borrador de sesión activa:', error);
    if (propagarErrorDeLectura) throw error;
    return null;
  }
  try {
    if (!jsonValue) {
      return null;
    }
    const parsed = JSON.parse(jsonValue);
    if (!parsed || typeof parsed !== 'object') {
      return null;
    }

    // Spec 101: la rutina en curso solo se conserva si sigue siendo coherente.
    const { rutina, ...resto } = parsed;
    const rc = sanearRutinaEnCurso(rutina);
    // Spec 238: una pausa de más de 15 min (app cerrada) no cuenta en el tiempo de la rutina.
    const pausa = Date.now() - Number(parsed.actualizadoEn);
    const rutinaSinPausa =
      rc && Number.isFinite(rc.iniciadaEn) && Number.isFinite(pausa) && pausa > 15 * 60 * 1000
        ? { ...rc, iniciadaEn: rc.iniciadaEn + pausa }
        : rc;
    // Spec 121: los opcionales no válidos de cada serie se quitan.
    const corporal = parsed.implemento === 'Corporal';
    return {
      ...resto,
      seriesDetalle: Array.isArray(parsed.seriesDetalle)
        ? parsed.seriesDetalle.map((s) => {
            // Spec 139: `copiaAuto` (fila que rellenó la app) solo vuelve si es exactamente true.
            // Spec 194: `hecha` (fila marcada en la sesión) también vuelve solo si es exactamente true.
            const { copiaAuto, hecha, ...fila } = quitarOpcionalesInvalidos(s, { corporal });
            return {
              ...fila,
              ...(copiaAuto === true ? { copiaAuto: true } : {}),
              ...(hecha === true ? { hecha: true } : {}),
            };
          })
        : [],
      ...(rutinaSinPausa ? { rutina: rutinaSinPausa } : {}),
    };
  } catch (error) {
    console.error('Error al cargar borrador de sesión activa:', error);
    return null;
  }
};

/**
 * Persiste de forma inmutable el borrador de la sesión activa en AsyncStorage (RF-11).
 * @param {Object} draft - Datos de la sesión activa
 * @returns {Promise<Object|null>}
 */
export const guardarSesionActivaDraft = async (draft) => {
  try {
    if (!draft || !draft.ejercicio) {
      return null;
    }

    const rutinaEnCurso = sanearRutinaEnCurso(draft.rutina);
    const draftNormalizado = {
      idEjercicio: String(draft.idEjercicio ?? ''),
      ejercicio: String(draft.ejercicio ?? '').trim(),
      grupoMuscular: String(draft.grupoMuscular ?? 'Pecho').trim(),
      implemento: String(draft.implemento ?? 'Barra').trim(),
      seriesDetalle: Array.isArray(draft.seriesDetalle)
        ? draft.seriesDetalle.map((s, idx) => ({
            serie: Number(s.serie) || idx + 1,
            peso:
              s.peso !== undefined && s.peso !== null ? String(s.peso) : '',
            repeticiones:
              s.repeticiones !== undefined && s.repeticiones !== null
                ? String(s.repeticiones)
                : '',
            // Spec 121: el tipo, el RPE y la asistida vuelven al reanudar.
            ...opcionalesValidos(s, { corporal: String(draft.implemento ?? '').trim() === 'Corporal' }),
            // Spec 139: la marca de fila rellenada por la app se conserva, para que tras reanudar una fila sin
            // tocar y sin peso siga contando como vacía al guardar (CA-13).
            ...(s.copiaAuto === true ? { copiaAuto: true } : {}),
            // Spec 194: la marca «hecha» vuelve al reanudar; al guardar el entreno se sigue descartando.
            ...(s.hecha === true ? { hecha: true } : {}),
          }))
        : [],
      iniciadoEn: Number(draft.iniciadoEn) || Date.now(),
      actualizadoEn: Date.now(),
      // Spec 051: día al que pertenece el registro (solo si es una fecha local válida).
      ...(esFechaValida(draft.fecha) ? { fecha: draft.fecha } : {}),
      // Spec 101: copia de la rutina en curso (sin rutina, el borrador queda igual que antes).
      ...(rutinaEnCurso ? { rutina: rutinaEnCurso } : {}),
    };

    await AsyncStorage.setItem(
      STORAGE_KEY_SESION_ACTIVA_DRAFT,
      JSON.stringify(draftNormalizado)
    );

    return {
      ...draftNormalizado,
      seriesDetalle: draftNormalizado.seriesDetalle.map((s) => ({ ...s })),
    };
  } catch (error) {
    console.error('Error al guardar borrador de sesión activa:', error);
    return null;
  }
};

/**
 * Elimina el borrador de la sesión activa tras consolidar o descartar (RF-13, RF-15).
 * @returns {Promise<boolean>}
 */
export const eliminarSesionActivaDraft = async () => {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY_SESION_ACTIVA_DRAFT);
    return true;
  } catch (error) {
    console.error('Error al eliminar borrador de sesión activa:', error);
    return false;
  }
};

/**
 * Carga la lista completa de comidas almacenadas en AsyncStorage.
 * Garantiza inmutabilidad devolviendo una nueva instancia de arreglo.
 * @returns {Promise<Array<{ id: string, fecha: string, tipo: string, nombre: string, calorias: number, proteinas: number, carbohidratos: number, grasas: number, uriFoto: string }>>}
 */
export const cargarComidas = async ({ onErrorLectura } = {}) => {
  let jsonValue = null;
  try {
    jsonValue = await AsyncStorage.getItem(STORAGE_KEY_COMIDAS);
    if (!jsonValue) {
      return [];
    }

    const parsed = JSON.parse(jsonValue);
    if (!Array.isArray(parsed)) {
      await apartarCopiaDanada(STORAGE_KEY_COMIDAS, jsonValue);
      onErrorLectura?.();
      return [];
    }

    return parsed.filter(esRegistro).map((comida) => ({ ...comida }));
  } catch (error) {
    console.error('Error al cargar comidas desde AsyncStorage:', error);
    onErrorLectura?.();
    if (error instanceof SyntaxError) await apartarCopiaDanada(STORAGE_KEY_COMIDAS, jsonValue);
    return [];
  }
};

/**
 * Normaliza una comida nueva antes de guardarla (compartido por `guardarComida` y `guardarVariasComidas`).
 * Esquema: { id, fecha, tipo, nombre, calorias, proteinas, carbohidratos, grasas, uriFoto }
 * @param {Object} nuevaComida
 * @returns {Object} Comida normalizada (nuevo objeto)
 */
// Spec 253: tope del texto de «Qué comiste» (igual que LIMITE_DESCRIPCION_COMIDA de gemini.js, que importa este módulo).
const LIMITE_TEXTO_IA_COMIDA = 500;
const textoIAGuardado = (texto) =>
  Array.from(String(texto).trim()).slice(0, LIMITE_TEXTO_IA_COMIDA).join('');

export const normalizarComidaNueva = (nuevaComida) => {
  const fechaLocal = nuevaComida?.fecha || obtenerFechaLocal(new Date());

  const nombreFinal = String(
    nuevaComida?.nombre || nuevaComida?.descripcion || 'Platillo registrado'
  ).trim();
  const uriFotoFinal = String(
    nuevaComida?.uriFoto || nuevaComida?.fotoUri || ''
  );
  const caloriasFinal = Math.round(Number(nuevaComida?.calorias) || 0);
  const proteinasFinal =
    Math.round(
      (Number(nuevaComida?.proteinas ?? nuevaComida?.macros?.proteinas) || 0) * 10
    ) / 10;
  const carbohidratosFinal =
    Math.round(
      (Number(
        nuevaComida?.carbohidratos ?? nuevaComida?.macros?.carbohidratos
      ) || 0) * 10
    ) / 10;
  const grasasFinal =
    Math.round(
      (Number(nuevaComida?.grasas ?? nuevaComida?.macros?.grasas) || 0) * 10
    ) / 10;
  // Spec 253 (CA-3): ingredientes y texto de «Qué comiste»; vacíos no se guardan.
  const ingredientes = ingredientesGuardados(nuevaComida?.ingredientes);
  const textoIA = typeof nuevaComida?.textoIA === 'string' ? textoIAGuardado(nuevaComida.textoIA) : '';

  return {
    id:
      nuevaComida?.id ||
      `${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
    fecha: fechaLocal,
    tipo: String(nuevaComida?.tipo ?? 'Comida').trim(),
    nombre: nombreFinal,
    descripcion: nombreFinal,
    calorias: caloriasFinal,
    proteinas: proteinasFinal,
    carbohidratos: carbohidratosFinal,
    grasas: grasasFinal,
    macros: {
      proteinas: proteinasFinal,
      carbohidratos: carbohidratosFinal,
      grasas: grasasFinal,
    },
    detalles: String(nuevaComida?.detalles || '').trim(),
    uriFoto: uriFotoFinal,
    fotoUri: uriFotoFinal,
    // Spec 188 (CA-1): porción con la que se añadió (½, 1½ o 2); 1 no se guarda.
    ...([0.5, 1.5, 2].includes(Number(nuevaComida?.porcion)) ? { porcion: Number(nuevaComida.porcion) } : {}),
    ...(ingredientes.length > 0 ? { ingredientes } : {}),
    ...(textoIA ? { textoIA } : {}),
  };
};

const ERROR_GUARDAR_COMIDA =
  'No se pudo guardar la comida. Es posible que el almacenamiento del dispositivo esté lleno.';

export const cargarComidasParaEscritura = async () => {
  let falloLectura = false;
  const comidas = await cargarComidas({ onErrorLectura: () => { falloLectura = true; } });
  if (falloLectura) {
    throw new Error('No se pudo guardar la comida porque no se pudo leer el historial.');
  }
  return comidas;
};

/**
 * Guarda un nuevo registro de comida de manera inmutable en AsyncStorage.
 * @param {Object} nuevaComida
 * @returns {Promise<Array<Object>>} Lista actualizada e inmutable de comidas
 */
export const guardarComida = async (nuevaComida) => {
  const comidasActuales = await cargarComidasParaEscritura();
  try {
    const comidaNormalizada = normalizarComidaNueva(nuevaComida);

    const nuevaListaInmutable = [
      comidaNormalizada,
      ...comidasActuales.map((item) => ({ ...item })),
    ];

    await AsyncStorage.setItem(
      STORAGE_KEY_COMIDAS,
      JSON.stringify(nuevaListaInmutable)
    );

    return nuevaListaInmutable.map((item) => ({ ...item }));
  } catch (error) {
    // Antes devolvía [] y la vista lo tomaba como éxito: la lista desaparecía y el registro se perdía.
    console.error('Error al guardar comida en AsyncStorage:', error);
    throw new Error(ERROR_GUARDAR_COMIDA);
  }
};

/**
 * Guarda varias comidas de una vez con una sola escritura (Spec 052, RF-4).
 * Cada comida se normaliza igual que en `guardarComida`, con su `fecha` y su `tipo` y un id nuevo.
 * `lista` va en orden de registro (la primera es la más antigua); como la lista guardada
 * está de más nueva a más antigua, se anteponen en orden inverso.
 * Si la escritura falla, lanza el mismo error que `guardarComida` y no guarda ninguna.
 * @param {Array<Object>} lista
 * @returns {Promise<Array<Object>>} Lista actualizada e inmutable de comidas
 */
export const guardarVariasComidas = async (lista) => {
  const entrada = Array.isArray(lista) ? lista : [];
  const comidasActuales = await cargarComidasParaEscritura();
  try {
    if (entrada.length === 0) {
      return comidasActuales.map((item) => ({ ...item }));
    }
    const marca = Date.now();
    const nuevas = entrada.map((comida, i) => {
      const normalizada = normalizarComidaNueva({
        ...comida,
        id: `${marca}-${i}-${Math.random().toString(36).substring(2, 8)}`,
      });
      return {
        ...normalizada,
        fecha: comida?.fecha || normalizada.fecha,
        tipo: String(comida?.tipo ?? normalizada.tipo).trim(),
      };
    });

    const nuevaListaInmutable = [
      ...[...nuevas].reverse(),
      ...comidasActuales.map((item) => ({ ...item })),
    ];

    await AsyncStorage.setItem(
      STORAGE_KEY_COMIDAS,
      JSON.stringify(nuevaListaInmutable)
    );

    return nuevaListaInmutable.map((item) => ({ ...item }));
  } catch (error) {
    console.error('Error al guardar varias comidas en AsyncStorage:', error);
    throw new Error(ERROR_GUARDAR_COMIDA);
  }
};

/**
 * Actualiza de forma inmutable una comida existente (Spec 028, CA-3).
 * Solo cambia nombre, tipo, kcal y macros; conserva id, fecha, foto y la evaluación IA (`detalles`).
 * @param {string} id
 * @param {Object} cambios - { nombre, tipo, calorias, proteinas, carbohidratos, grasas }
 * @returns {Promise<Array<Object>>} Lista actualizada e inmutable de comidas
 */
export const actualizarComida = async (id, cambios = {}) => {
  const comidasActuales = await cargarComidas();
  const original = comidasActuales.find((c) => String(c.id) === String(id));
  if (!original) {
    throw new Error('No se encontró la comida.');
  }

  // Un campo ausente en `cambios` conserva el valor original.
  const valorDe = (clave) =>
    cambios?.[clave] ?? original[clave] ?? original.macros?.[clave] ?? 0;
  const redondear1 = (v) => Math.max(0, Math.round((Number(v) || 0) * 10) / 10);
  const nombre =
    String(cambios?.nombre ?? '').trim() || original.nombre || 'Platillo registrado';
  const proteinas = redondear1(valorDe('proteinas'));
  const carbohidratos = redondear1(valorDe('carbohidratos'));
  const grasas = redondear1(valorDe('grasas'));
  // Spec 188 (CA-3): si llega `porcion`, se guarda la nueva (½, 1½ o 2) o se quita; si no llega, se conserva.
  const { porcion: porcionOriginal, ...sinPorcion } = original;
  const porcion = cambios?.porcion !== undefined ? Number(cambios.porcion) : porcionOriginal;
  // Spec 253 (CA-5): si llegan, `ingredientes`/`textoIA` se reemplazan (vacío = quitar la clave); si no, se conservan.
  const { ingredientes: ingredientesOriginales, textoIA: textoIAOriginal, ...base } = sinPorcion;
  const ingredientes = Array.isArray(cambios?.ingredientes)
    ? ingredientesGuardados(cambios.ingredientes)
    : ingredientesOriginales;
  const textoIA = typeof cambios?.textoIA === 'string' ? textoIAGuardado(cambios.textoIA) : textoIAOriginal;
  const actualizada = {
    ...base,
    ...([0.5, 1.5, 2].includes(porcion) ? { porcion } : {}),
    ...(Array.isArray(ingredientes) && ingredientes.length > 0 ? { ingredientes } : {}),
    ...(textoIA ? { textoIA } : {}),
    nombre,
    descripcion: nombre,
    tipo: String(cambios?.tipo || original.tipo || 'Comida').trim(),
    calorias: Math.max(0, Math.round(Number(valorDe('calorias')) || 0)),
    proteinas,
    carbohidratos,
    grasas,
    macros: { proteinas, carbohidratos, grasas },
  };

  const nuevaListaInmutable = comidasActuales.map((item) =>
    String(item.id) === String(id) ? actualizada : { ...item }
  );

  try {
    await AsyncStorage.setItem(STORAGE_KEY_COMIDAS, JSON.stringify(nuevaListaInmutable));
  } catch (error) {
    console.error('Error al actualizar comida en AsyncStorage:', error);
    throw new Error(
      'No se pudo guardar el cambio. Es posible que el almacenamiento del dispositivo esté lleno.'
    );
  }
  return nuevaListaInmutable.map((item) => ({ ...item }));
};

/** Límites de la meta nutricional propia (Spec 028, plan §8). */
export const LIMITES_META_NUTRICION = {
  calorias: { min: 800, max: 8000 },
  macro: { min: 0, max: 1000 },
};

const dentroDe = (v, { min, max }) => Number.isFinite(v) && v >= min && v <= max;

/**
 * Devuelve la meta guardada si es válida; si no hay, está corrupta o fuera de rango, `{ modo: 'auto' }`.
 * Nunca lanza.
 * @returns {Promise<Object>}
 */
export const cargarMetaNutricion = async () => {
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEY_META_NUTRICION);
    if (!json) return { modo: 'auto' };
    const meta = JSON.parse(json);
    if (!meta || typeof meta !== 'object' || meta.modo !== 'manual') return { modo: 'auto' };
    const valores = {
      calorias: Math.round(Number(meta.calorias)),
      proteinas: Math.round(Number(meta.proteinas)),
      carbohidratos: Math.round(Number(meta.carbohidratos)),
      grasas: Math.round(Number(meta.grasas)),
    };
    const valida =
      dentroDe(valores.calorias, LIMITES_META_NUTRICION.calorias) &&
      ['proteinas', 'carbohidratos', 'grasas'].every((k) =>
        dentroDe(valores[k], LIMITES_META_NUTRICION.macro)
      );
    return valida ? { modo: 'manual', ...valores } : { modo: 'auto' };
  } catch (error) {
    console.error('Error al cargar la meta nutricional:', error);
    return { modo: 'auto' };
  }
};

/**
 * Guarda la meta nutricional. `{ modo: 'auto' }` vuelve a la automática.
 * Lanza si los valores están fuera de rango o si falla la escritura.
 * @param {Object} meta
 * @returns {Promise<Object>} La meta guardada
 */
export const guardarMetaNutricion = async (meta = {}) => {
  let aGuardar = { modo: 'auto' };
  if (meta?.modo === 'manual') {
    aGuardar = {
      modo: 'manual',
      calorias: Math.round(Number(meta.calorias)),
      proteinas: Math.round(Number(meta.proteinas)),
      carbohidratos: Math.round(Number(meta.carbohidratos)),
      grasas: Math.round(Number(meta.grasas)),
    };
    const valida =
      dentroDe(aGuardar.calorias, LIMITES_META_NUTRICION.calorias) &&
      ['proteinas', 'carbohidratos', 'grasas'].every((k) =>
        dentroDe(aGuardar[k], LIMITES_META_NUTRICION.macro)
      );
    if (!valida) {
      throw new Error('La meta está fuera de rango: 800 a 8000 kcal y 0 a 1000 g por macro.');
    }
  }
  try {
    await AsyncStorage.setItem(STORAGE_KEY_META_NUTRICION, JSON.stringify(aGuardar));
  } catch (error) {
    console.error('Error al guardar la meta nutricional:', error);
    throw new Error('No se pudo guardar la meta. Inténtalo de nuevo.');
  }
  avisarCambioHabitos();
  return { ...aGuardar };
};

/**
 * Elimina de forma inmutable un registro de comida por su ID en AsyncStorage.
 * Lanza excepción si falla la escritura en AsyncStorage para mantener la consistencia visual (RF-12).
 * @param {string} id - Identificador único de la comida a eliminar
 * @param {{ alBorrar?: Function, conservarFotos?: boolean }} [opciones] - Spec 094: `alBorrar({ item, indice })`
 *   tras escribir; con `conservarFotos` no se borran las fotos (las borra quien confirme el borrado).
 * @returns {Promise<Array<Object>>} Lista actualizada e inmutable de comidas
 */
const eliminarComidaSinCola = async (id, opciones = {}) => {
  try {
    const comidasActuales = await cargarComidasParaEscritura();
    const indiceBorrado = comidasActuales.findIndex(
      (comida) => String(comida.id) === String(id)
    );
    const comidaBorrada = indiceBorrado >= 0 ? comidasActuales[indiceBorrado] : undefined;
    const nuevaListaInmutable = comidasActuales
      .filter((comida) => String(comida.id) !== String(id))
      .map((comida) => ({ ...comida }));

    await AsyncStorage.setItem(
      STORAGE_KEY_COMIDAS,
      JSON.stringify(nuevaListaInmutable)
    );

    // Solo tras escribir la lista se borra la foto; eliminarFotos nunca lanza (Spec 020, plan §6).
    if (comidaBorrada && !opciones.conservarFotos) {
      await eliminarFotos([comidaBorrada.uriFoto, comidaBorrada.fotoUri]);
    }
    if (comidaBorrada && typeof opciones.alBorrar === 'function') {
      opciones.alBorrar({ item: comidaBorrada, indice: indiceBorrado });
    }

    return nuevaListaInmutable.map((item) => ({ ...item }));
  } catch (error) {
    console.error('Error al eliminar comida en AsyncStorage:', error);
    throw new Error('No se pudo eliminar la comida del almacenamiento local.');
  }
};

/**
 * Inserta una comida de nuevo en su posición original tras «Deshacer» (Spec 094).
 * Si el `id` ya está, no la duplica. Lanza si falla la escritura.
 * @param {Object} item
 * @param {number} indice
 * @returns {Promise<Array<Object>>} Lista actualizada e inmutable de comidas
 */
const restaurarComidaSinCola = async (item, indice) => {
  try {
    const actuales = await cargarComidasParaEscritura();
    const yaEsta = actuales.some((comida) => String(comida.id) === String(item?.id));
    const nuevaLista = yaEsta ? actuales : insertarEnIndice(actuales, item, indice);
    await AsyncStorage.setItem(STORAGE_KEY_COMIDAS, JSON.stringify(nuevaLista));
    return nuevaLista.map((comida) => ({ ...comida }));
  } catch (error) {
    console.error('Error al restaurar comida en AsyncStorage:', error);
    throw new Error('No se pudo recuperar la comida.');
  }
};

export const eliminarComida = (id, opciones = {}) =>
  encolarClave(STORAGE_KEY_COMIDAS, () => eliminarComidaSinCola(id, opciones));
export const restaurarComida = (item, indice) =>
  encolarClave(STORAGE_KEY_COMIDAS, () => restaurarComidaSinCola(item, indice));

/**
 * Clona de manera profunda e inmutable un registro de cambio físico.
 * Nunca conserva cadenas Base64 en AsyncStorage para prevenir CursorWindow overflow en Android.
 * @param {Object} registro
 * @returns {Object}
 */
const clonarCambioFisico = (registro) => ({
  id: String(registro?.id ?? ''),
  fecha: String(registro?.fecha ?? ''),
  creadoEn: Number(registro?.creadoEn) || Date.now(),
  hora12h: String(registro?.hora12h ?? '12:00'),
  momentoDia: String(registro?.momentoDia ?? 'Mediodía'),
  pesoKg:
    Math.round((Number(registro?.pesoKg) || PERFIL_USUARIO_BASE.pesoKgBase) * 10) /
    10,
  // Spec 093: null explícito = registro hecho sin perfil completo; no se rellena con el perfil por defecto.
  alturaCm:
    registro?.alturaCm === null
      ? null
      : Number(registro?.alturaCm) || PERFIL_USUARIO_BASE.alturaCm,
  edadExacta:
    registro?.edadExacta === null
      ? null
      : Number(registro?.edadExacta) ||
        calcularEdadExacta(new Date(), registro?.fechaNacimiento).anios,
  tiempoEntrenandoTexto:
    registro?.tiempoEntrenandoTexto === null
      ? null
      : String(
          registro?.tiempoEntrenandoTexto ??
            calcularTiempoEntrenando(new Date(), registro?.fechaInicioEntreno).texto
        ),
  objetivo: String(registro?.objetivo ?? PERFIL_USUARIO_BASE.objetivo),
  urisFotos: Array.isArray(registro?.urisFotos)
    ? [...registro.urisFotos].slice(0, 10).map((u) => String(u || ''))
    : [],
  cantidadFotos:
    Number(registro?.cantidadFotos) ||
    (Array.isArray(registro?.urisFotos) ? registro.urisFotos.length : 1),
  resumenSimple: String(registro?.resumenSimple ?? ''),
  resumenDetallado: String(registro?.resumenDetallado ?? ''),
  balanceDelDia: String(registro?.balanceDelDia ?? ''),
  veredicto:
    Math.round(
      Math.min(10, Math.max(0, Number(registro?.veredicto) || 0)) * 10
    ) / 10,
  puntosClave: Array.isArray(registro?.puntosClave)
    ? [...registro.puntosClave].map((p) => String(p || ''))
    : [],
  modeloUsado: String(registro?.modeloUsado ?? ''),
  // Spec 047: peso anotado sin fotos ni análisis.
  soloPeso: registro?.soloPeso === true,
  comparacionAnterior: registro?.comparacionAnterior
    ? {
        idRegistroAnterior: String(
          registro.comparacionAnterior.idRegistroAnterior ?? ''
        ),
        fechaAnterior: String(
          registro.comparacionAnterior.fechaAnterior ?? ''
        ),
        pesoAnteriorKg:
          Number(registro.comparacionAnterior.pesoAnteriorKg) || 74,
        evolucion: String(registro.comparacionAnterior.evolucion ?? ''),
        recomendacionesOptimizacion: Array.isArray(
          registro.comparacionAnterior.recomendacionesOptimizacion
        )
          ? [...registro.comparacionAnterior.recomendacionesOptimizacion].map(
              (r) => String(r || '')
            )
          : [],
        modeloUsado: String(registro.comparacionAnterior.modeloUsado ?? ''),
        comparadoEn:
          Number(registro.comparacionAnterior.comparadoEn) || Date.now(),
      }
    : null,
});

/**
 * Carga la lista inmutable de registros de cambio físico desde AsyncStorage (RF-16).
 * @returns {Promise<Array<Object>>}
 */
export const cargarCambiosFisicos = async ({ onErrorLectura } = {}) => {
  let jsonValue = null;
  try {
    jsonValue = await AsyncStorage.getItem(STORAGE_KEY_CAMBIOS_FISICOS);
    if (!jsonValue) {
      return [];
    }

    const parsed = JSON.parse(jsonValue);
    if (!Array.isArray(parsed)) {
      await apartarCopiaDanada(STORAGE_KEY_CAMBIOS_FISICOS, jsonValue);
      onErrorLectura?.();
      return [];
    }

    return parsed.filter(esRegistro).map(clonarCambioFisico);
  } catch (error) {
    console.error(
      'Error al cargar cambios físicos desde AsyncStorage:',
      error
    );
    onErrorLectura?.();
    if (error instanceof SyntaxError) await apartarCopiaDanada(STORAGE_KEY_CAMBIOS_FISICOS, jsonValue);
    return [];
  }
};

/**
 * Guarda de forma inmutable un nuevo registro de cambio físico (incluyendo resumenSimple,
 * resumenDetallado para la siguiente Spec, balanceDelDia y veredicto 0/10) y actualiza
 * el último peso en el perfil del usuario (RF-12, RF-13, RF-16).
 * @param {Object} nuevoRegistro
 * @returns {Promise<Array<Object>>}
 */
/**
 * Posición donde insertar un registro de fecha `fecha` en una lista de más reciente a más antigua (Spec 098):
 * antes del primero con fecha menor o igual. Dentro del bloque de la misma fecha, `pista` (si llega) elige
 * el sitio, acotada a ese bloque, para que «Deshacer» nunca rompa el orden por fecha.
 */
const indiceOrdenadoPorFecha = (lista, fecha, pista) => {
  const inicio = lista.findIndex((r) => String(r?.fecha ?? '') <= fecha);
  if (inicio < 0) return lista.length;
  const finRelativo = lista
    .slice(inicio)
    .findIndex((r) => String(r?.fecha ?? '') < fecha);
  const fin = finRelativo < 0 ? lista.length : inicio + finRelativo;
  if (!Number.isInteger(pista)) return inicio;
  return Math.min(Math.max(pista, inicio), fin);
};

export const guardarCambioFisico = async (nuevoRegistro) => {
  // Spec 098: fuera del try para que el mensaje genérico del catch no tape este.
  if (
    nuevoRegistro?.fecha &&
    (!esFechaValida(nuevoRegistro.fecha) ||
      nuevoRegistro.fecha > obtenerFechaLocal(new Date()))
  ) {
    throw new Error('La fecha no es válida.');
  }
  // Revisión 098: en la cola de la clave, como eliminar/restaurar, para no pisar escrituras simultáneas.
  return encolarClave(STORAGE_KEY_CAMBIOS_FISICOS, async () => {
    try {
      const [registrosActuales, perfilActual] = await Promise.all([
        cargarCambiosFisicos(),
        cargarPerfilUsuario(),
      ]);
      const fechaLocal = nuevoRegistro?.fecha || obtenerFechaLocal(new Date());

      const registroNormalizado = clonarCambioFisico({
        ...nuevoRegistro,
        id:
          nuevoRegistro?.id ||
          `${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
        fecha: fechaLocal,
        creadoEn: Date.now(),
      });

      // Spec 098: la lista queda de más reciente a más antigua; con la misma fecha, el nuevo va primero.
      const actuales = registrosActuales.map(clonarCambioFisico);
      const indice = indiceOrdenadoPorFecha(actuales, fechaLocal);
      const nuevaListaInmutable = [
        ...actuales.slice(0, indice),
        registroNormalizado,
        ...actuales.slice(indice),
      ];
      // Solo el registro más reciente por fecha mueve el peso del perfil.
      const esMasReciente = !actuales.some((r) => r.fecha > fechaLocal);

      const escrituras = [
        AsyncStorage.setItem(
          STORAGE_KEY_CAMBIOS_FISICOS,
          JSON.stringify(nuevaListaInmutable),
        ),
      ];
      if (esMasReciente) {
        const nuevoPerfil = {
          ...perfilActual,
          pesoKgActual: registroNormalizado.pesoKg,
          actualizadoEn: Date.now(),
        };
        escrituras.push(
          AsyncStorage.setItem(STORAGE_KEY_PERFIL, JSON.stringify(nuevoPerfil)),
        );
      }
      await Promise.all(escrituras);

      return nuevaListaInmutable.map(clonarCambioFisico);
    } catch (error) {
      // Antes devolvía [] y la vista lo tomaba como éxito: la lista desaparecía y el registro se perdía.
      console.error('Error al guardar cambio físico en AsyncStorage:', error);
      throw new Error(
        'No se pudo guardar el registro físico. Es posible que el almacenamiento del dispositivo esté lleno.',
      );
    }
  });
};

/**
 * Guarda de forma inmutable el resultado de la comparativa contra el registro anterior
 * dentro del registro de cambio físico indicado (RF-15, RF-16).
 * @param {string} idRegistro
 * @param {Object} datosComparacion
 * @returns {Promise<Array<Object>>}
 */
export const actualizarComparacionCambioFisico = async (
  idRegistro,
  datosComparacion
) => {
  try {
    const registrosActuales = await cargarCambiosFisicos();
    const nuevaListaInmutable = registrosActuales.map((registro) => {
      if (String(registro.id) !== String(idRegistro)) {
        return clonarCambioFisico(registro);
      }
      return clonarCambioFisico({
        ...registro,
        comparacionAnterior: {
          ...datosComparacion,
          comparadoEn: Date.now(),
        },
      });
    });

    await AsyncStorage.setItem(
      STORAGE_KEY_CAMBIOS_FISICOS,
      JSON.stringify(nuevaListaInmutable)
    );

    return nuevaListaInmutable.map(clonarCambioFisico);
  } catch (error) {
    console.error(
      'Error al actualizar comparación de cambio físico en AsyncStorage:',
      error
    );
    throw new Error(
      'No se pudo guardar la comparación en el almacenamiento local.'
    );
  }
};

/**
 * Elimina de forma inmutable un registro de cambio físico por su ID en AsyncStorage (RF-17).
 * @param {string} id
 * @param {{ alBorrar?: Function, conservarFotos?: boolean }} [opciones] - Igual que en `eliminarComida` (Spec 094).
 * @returns {Promise<Array<Object>>}
 */
const eliminarCambioFisicoSinCola = async (id, opciones = {}) => {
  try {
    const registrosActuales = await cargarCambiosFisicos();
    const indiceBorrado = registrosActuales.findIndex(
      (registro) => String(registro.id) === String(id)
    );
    const registroBorrado = indiceBorrado >= 0 ? registrosActuales[indiceBorrado] : undefined;
    const nuevaListaInmutable = registrosActuales
      .filter((registro) => String(registro.id) !== String(id))
      .map(clonarCambioFisico);

    await AsyncStorage.setItem(
      STORAGE_KEY_CAMBIOS_FISICOS,
      JSON.stringify(nuevaListaInmutable)
    );

    // Solo tras escribir la lista se borran sus fotos; eliminarFotos nunca lanza (Spec 020, plan §6).
    if (registroBorrado && !opciones.conservarFotos) {
      await eliminarFotos(registroBorrado.urisFotos || []);
    }
    if (registroBorrado && typeof opciones.alBorrar === 'function') {
      opciones.alBorrar({ item: clonarCambioFisico(registroBorrado), indice: indiceBorrado });
    }

    return nuevaListaInmutable.map(clonarCambioFisico);
  } catch (error) {
    console.error('Error al eliminar cambio físico en AsyncStorage:', error);
    throw new Error(
      'No se pudo eliminar el registro físico del almacenamiento local.'
    );
  }
};

/**
 * Inserta un registro físico de nuevo tras «Deshacer» (Spec 094), en su sitio por fecha (Spec 098).
 * Si el `id` ya está, no lo duplica. Lanza si falla la escritura.
 * @param {Object} item
 * @param {number} indice
 * @returns {Promise<Array<Object>>}
 */
const restaurarCambioFisicoSinCola = async (item, indice) => {
  try {
    const actuales = await cargarCambiosFisicos();
    const yaEsta = actuales.some((registro) => String(registro.id) === String(item?.id));
    const nuevaLista = yaEsta
      ? actuales
      : insertarEnIndice(
          actuales,
          clonarCambioFisico(item),
          // Spec 098: por fecha; el índice guardado solo desempata dentro de la misma fecha.
          indiceOrdenadoPorFecha(actuales, String(item?.fecha ?? ''), indice)
        ).map(clonarCambioFisico);
    await AsyncStorage.setItem(STORAGE_KEY_CAMBIOS_FISICOS, JSON.stringify(nuevaLista));
    return nuevaLista.map(clonarCambioFisico);
  } catch (error) {
    console.error('Error al restaurar cambio físico en AsyncStorage:', error);
    throw new Error('No se pudo recuperar el registro físico.');
  }
};

export const eliminarCambioFisico = (id, opciones = {}) =>
  encolarClave(STORAGE_KEY_CAMBIOS_FISICOS, () => eliminarCambioFisicoSinCola(id, opciones));
export const restaurarCambioFisico = (item, indice) =>
  encolarClave(STORAGE_KEY_CAMBIOS_FISICOS, () => restaurarCambioFisicoSinCola(item, indice));

/**
 * Obtiene un arreglo inmutable con las fechas únicas (YYYY-MM-DD) que tienen actividad registrada
 * (al menos un entrenamiento, una comida, un registro de cambio físico o día de descanso). Si todos quedan en 0
 * para un día, la fecha deja de incluirse y su celda en el heatmap vuelve a gris (#2A2A2A).
 * @returns {Promise<Array<string>>} Lista de fechas en formato local YYYY-MM-DD
 */
export const obtenerDiasConActividad = async () => {
  try {
    const [entrenamientos, comidas, cambiosFisicos, diasDescanso] = await Promise.all([
      cargarEntrenamientos(),
      cargarComidas(),
      cargarCambiosFisicos(),
      cargarDiasDescanso(),
    ]);

    const fechasEntrenamientos = entrenamientos
      .map((registro) => registro.fecha)
      .filter(Boolean);

    const fechasComidas = comidas
      .map((comida) => comida.fecha)
      .filter(Boolean);

    const fechasCambiosFisicos = cambiosFisicos
      .map((cambio) => cambio.fecha)
      .filter(Boolean);

    const fechasDescanso = diasDescanso.filter(Boolean);

    const diasUnicos = Array.from(
      new Set([
        ...fechasEntrenamientos,
        ...fechasComidas,
        ...fechasCambiosFisicos,
        ...fechasDescanso,
      ])
    );
    return [...diasUnicos];
  } catch (error) {
    console.error('Error al obtener días con actividad:', error);
    return [];
  }
};

/**
 * Carga la lista de fechas marcadas como día de descanso desde AsyncStorage (RF-3, RF-6).
 * @returns {Promise<Array<string>>} Arreglo inmutable de fechas 'YYYY-MM-DD'
 */
export const cargarDiasDescanso = async () => {
  try {
    const jsonValue = await AsyncStorage.getItem(STORAGE_KEY_DIAS_DESCANSO);
    if (!jsonValue) {
      return [];
    }
    const parsed = JSON.parse(jsonValue);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return [...parsed.filter((item) => typeof item === 'string')];
  } catch (error) {
    console.error('Error al cargar días de descanso desde AsyncStorage:', error);
    return [];
  }
};

/**
 * Alterna de forma inmutable el estado de día de descanso para una fecha (RF-3).
 * Si ya estaba marcado, lo elimina. Si no, lo agrega.
 * @param {string} [fecha=obtenerFechaLocal()]
 * @returns {Promise<Array<string>>} Lista actualizada e inmutable de días de descanso
 */
export const alternarDiaDescanso = async (fecha = obtenerFechaLocal()) => {
  try {
    const diasActuales = await cargarDiasDescanso();
    const yaExiste = diasActuales.includes(fecha);

    const nuevaListaInmutable = yaExiste
      ? diasActuales.filter((f) => f !== fecha)
      : [...diasActuales, fecha];

    await AsyncStorage.setItem(
      STORAGE_KEY_DIAS_DESCANSO,
      JSON.stringify(nuevaListaInmutable)
    );

    return [...nuevaListaInmutable];
  } catch (error) {
    console.error('Error al alternar día de descanso en AsyncStorage:', error);
    return [];
  }
};

/**
 * Genera en un único recorrido O(1) por registro el mapa de resumen anual de hábitos
 * para el año solicitado, cruzando entrenamientos, comidas, fotos físicas y días de descanso.
 * 
 * @param {number} [year=new Date().getFullYear()]
 * @returns {Promise<Record<string, Object>>} Diccionario indexado por 'YYYY-MM-DD'
 */
export const obtenerResumenAnualHabitos = async (
  year = new Date().getFullYear(),
  opciones = {}
) => {
  try {
    const prefijoAnio = `${year}-`;
    const metaKcal = opciones?.metaKcal ?? null;
    const metaAgua = opciones?.metaAgua ?? META_AGUA_POR_DEFECTO;

    // Spec 077: el agua y las sesiones pueden llegar ya leídas (App las lee una vez por refresco).
    const [entrenamientos, comidas, cambiosFisicos, diasDescanso, agua, sesionesEstudio, checkins] =
      await Promise.all([
        // Spec 116: App ya los leyó para el total de días activos; así cada lista se lee una vez por refresco.
        opciones?.entrenamientos ?? cargarEntrenamientos(),
        opciones?.comidas ?? cargarComidas(),
        cargarCambiosFisicos(),
        cargarDiasDescanso(),
        opciones?.agua ?? cargarAgua(),
        opciones?.sesionesEstudio ?? cargarSesionesEstudio(),
        opciones?.checkins ?? cargarCheckins(),
      ]);

    const mapaResumen = {};

    const obtenerOCrearEntrada = (fecha) => {
      if (!mapaResumen[fecha]) {
        mapaResumen[fecha] = {
          fecha,
          entrenamientos: [],
          comidas: [],
          comidasCount: 0,
          calorias: 0,
          hasWorkout: false,
          isRestDay: false,
          hasPhoto: false,
          fotosCount: 0,
          aguaMl: 0,
          minutosEstudio: 0,
          sesionesEstudioCount: 0,
          animo: null,
          suenoHoras: null,
          score: 0.0,
          nivelColor: 0,
        };
      }
      return mapaResumen[fecha];
    };

    // 1. Agrupar entrenamientos del año
    for (let i = 0; i < entrenamientos.length; i += 1) {
      const e = entrenamientos[i];
      if (e?.fecha && e.fecha.startsWith(prefijoAnio)) {
        const entry = obtenerOCrearEntrada(e.fecha);
        entry.entrenamientos.push(e);
        entry.hasWorkout = true;
      }
    }

    // 2. Agrupar comidas del año
    for (let i = 0; i < comidas.length; i += 1) {
      const c = comidas[i];
      if (c?.fecha && c.fecha.startsWith(prefijoAnio)) {
        const entry = obtenerOCrearEntrada(c.fecha);
        entry.comidas.push(c);
        entry.comidasCount += 1;
        entry.calorias += Number(c.calorias) || 0;
      }
    }

    // 3. Agrupar fotos físicas del año (insignia extra sin penalización)
    for (let i = 0; i < cambiosFisicos.length; i += 1) {
      const cf = cambiosFisicos[i];
      if (cf?.fecha && cf.fecha.startsWith(prefijoAnio)) {
        const entry = obtenerOCrearEntrada(cf.fecha);
        const cantFotos = Array.isArray(cf.urisFotos) && cf.urisFotos.length > 0
          ? cf.urisFotos.length
          : Number(cf.cantidadFotos) || 0;
        if (cantFotos > 0) {
          entry.hasPhoto = true;
          entry.fotosCount += cantFotos;
        }
      }
    }

    // 4. Marcar días de descanso del año
    for (let i = 0; i < diasDescanso.length; i += 1) {
      const f = diasDescanso[i];
      if (typeof f === 'string' && f.startsWith(prefijoAnio)) {
        const entry = obtenerOCrearEntrada(f);
        entry.isRestDay = true;
      }
    }

    // 5. Agua del día (Spec 077). El corte de RF-2 mira todo el historial, no solo el año.
    // Spec 123: las áreas marcadas (si llegan) entran en el contexto; el resumen se calcula al vuelo y no se guarda.
    const contextoHabitos = calcularContextoHabitos({
      agua,
      sesionesEstudio,
      checkins,
      metaKcal,
      metaAgua,
      ...(opciones?.areasActivas !== undefined ? { areasActivas: opciones.areasActivas } : {}),
    });
    const mapaAgua = agua && typeof agua === 'object' ? agua : {};
    Object.entries(mapaAgua).forEach(([fecha, ml]) => {
      if (!(Number(ml) > 0) || !esFechaValida(fecha)) return;
      if (fecha.startsWith(prefijoAnio)) obtenerOCrearEntrada(fecha).aguaMl = Number(ml);
    });

    // 6. Estudio del día (Spec 077): cuenta si hay alguna sesión con minutos.
    const listaSesiones = Array.isArray(sesionesEstudio) ? sesionesEstudio : [];
    for (let i = 0; i < listaSesiones.length; i += 1) {
      const s = listaSesiones[i];
      const minutos = Number(s?.minutos);
      if (typeof s?.fecha !== 'string' || !esFechaValida(s.fecha) || !(minutos > 0)) continue;
      if (s.fecha.startsWith(prefijoAnio)) {
        const entry = obtenerOCrearEntrada(s.fecha);
        entry.minutosEstudio += minutos;
        entry.sesionesEstudioCount += 1;
      }
    }

    // 6b. Ánimo y sueño (Spec 090): un día con solo check-in también tiene entrada.
    Object.entries(checkins && typeof checkins === 'object' ? checkins : {}).forEach(([fecha, c]) => {
      if (!esFechaValida(fecha) || !fecha.startsWith(prefijoAnio) || !c || typeof c !== 'object') return;
      const animo = Number.isInteger(c.animo) ? c.animo : null;
      const sueno = Number(c.suenoHoras) > 0 ? Number(c.suenoHoras) : null;
      if (animo === null && sueno === null) return;
      const entry = obtenerOCrearEntrada(fecha);
      entry.animo = animo;
      entry.suenoHoras = sueno;
    });

    // 7. Áreas, score y nivel de color de cada día con algún registro
    const fechas = Object.keys(mapaResumen);
    for (let i = 0; i < fechas.length; i += 1) {
      const fecha = fechas[i];
      const entry = mapaResumen[fecha];
      const contexto = contextoDeFecha(contextoHabitos, fecha);
      entry.areas = calcularAreasDia(entry, contexto);
      entry.metaAgua = metaAgua;
      entry.metaKcal = metaKcal;
      entry.score = calcularScoreVaso(entry, contexto);
      entry.nivelColor = obtenerNivelColor(entry.score);
    }

    return { ...mapaResumen };
  } catch (error) {
    console.error('Error al obtener resumen anual de hábitos:', error);
    return {};
  }
};

/** ¿La entrada de una nota por ejercicio tiene la forma esperada? (Spec 062) */
export const esNotaEjercicioValida = (clave, nota) =>
  typeof clave === 'string' &&
  clave !== '' &&
  clave !== '__proto__' &&
  nota !== null &&
  typeof nota === 'object' &&
  !Array.isArray(nota) &&
  typeof nota.texto === 'string' &&
  nota.texto !== '' &&
  nota.texto.length <= MAX_LARGO_NOTA_EJERCICIO &&
  esFechaValida(nota.actualizada);

/**
 * Carga las notas fijas por ejercicio (Spec 062).
 * @returns {Promise<Record<string, { texto: string, actualizada: string }>>}
 *   Mapa por nombre normalizado; `{}` si no hay notas o los datos están dañados.
 */
/** Lee el mapa de notas; un fallo de lectura se propaga (los datos dañados dan `{}`). */
const leerNotasEjercicio = async () => {
  const jsonValue = await AsyncStorage.getItem(STORAGE_KEY_NOTAS_EJERCICIO);
  if (!jsonValue) return {};
  let parsed;
  try {
    parsed = JSON.parse(jsonValue);
  } catch {
    return {};
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {};
  }
  return Object.fromEntries(
    Object.entries(parsed).filter(([clave, nota]) => esNotaEjercicioValida(clave, nota))
  );
};

export const cargarNotasEjercicio = async () => {
  try {
    return await leerNotasEjercicio();
  } catch (error) {
    console.error('Error al cargar notas de ejercicio desde AsyncStorage:', error);
    return {};
  }
};

/**
 * Guarda (o borra, con texto vacío) la nota fija de un ejercicio (Spec 062).
 * El texto se corta a 200 caracteres y después se recorta con trim().
 * Con un nombre que queda vacío al normalizarse no escribe nada.
 * Si la escritura falla, lanza el error (INC-014).
 * @param {string} nombre
 * @param {string} texto
 * @returns {Promise<Record<string, { texto: string, actualizada: string }>>} Mapa nuevo
 */
export const guardarNotaEjercicio = async (nombre, texto) => {
  const clave = normalizarNombre(nombre);
  // Si falla la lectura no se escribe: guardar sobre un `{}` borraría las notas de otros ejercicios.
  const actuales = await leerNotasEjercicio();
  if (!clave || clave === '__proto__') return actuales;

  const textoLimpio = String(texto ?? '').slice(0, MAX_LARGO_NOTA_EJERCICIO).trim();
  // Spec 112 (B1): se guarda con la clave del nombre actual y se quita la del nombre viejo, si la hay;
  // si no, al borrar la nota volvería a verse la vieja.
  const anteriores = clavesAnterioresEjercicio(nombre);
  const sinClave = Object.fromEntries(
    Object.entries(actuales).filter(([k]) => k !== clave && !anteriores.includes(k))
  );
  const nuevas = textoLimpio
    ? { ...sinClave, [clave]: { texto: textoLimpio, actualizada: obtenerFechaLocal() } }
    : sinClave;

  try {
    await AsyncStorage.setItem(STORAGE_KEY_NOTAS_EJERCICIO, JSON.stringify(nuevas));
  } catch (error) {
    console.error('Error al guardar la nota de ejercicio en AsyncStorage:', error);
    throw error;
  }
  return { ...nuevas };
};

/** ¿La entrada de agua de un día es válida? Entero de 1 a 10000; el 0 nunca se guarda (Spec 063). */
export const esEntradaAguaValida = (fecha, ml) =>
  typeof fecha === 'string' &&
  fecha !== '__proto__' &&
  esFechaValida(fecha) &&
  Number.isInteger(ml) &&
  ml >= 1 &&
  ml <= MAX_AGUA_ML;

/** ¿El mapa de agua es válido entero? Lo usa el respaldo (validador estricto, Spec 063). */
export const esMapaAguaValido = (v) =>
  v !== null &&
  typeof v === 'object' &&
  !Array.isArray(v) &&
  Object.entries(v).every(([fecha, ml]) => esEntradaAguaValida(fecha, ml));

/** Lee el mapa de agua; un fallo de lectura se propaga (los datos dañados dan `{}`). */
const leerAgua = async () => {
  const jsonValue = await AsyncStorage.getItem(STORAGE_KEY_AGUA);
  if (!jsonValue) return {};
  let parsed;
  try {
    parsed = JSON.parse(jsonValue);
  } catch {
    return {};
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {};
  }
  return Object.fromEntries(
    Object.entries(parsed).filter(([fecha, ml]) => esEntradaAguaValida(fecha, ml))
  );
};

/**
 * Carga el agua bebida por día (Spec 063).
 * @returns {Promise<Record<string, number>>} Mapa `{ 'YYYY-MM-DD': ml }`; `{}` si no hay datos,
 *   si están dañados o si falla la lectura.
 */
export const cargarAgua = async () => {
  try {
    return await leerAgua();
  } catch (error) {
    console.error('Error al cargar el agua desde AsyncStorage:', error);
    return {};
  }
};

/**
 * Suma (o resta, con un delta negativo) agua a un día (Spec 063). Inmutable.
 * El total se limita a 0–10000 ml y, si queda en 0, se borra la entrada.
 * Lanza un error si la fecha no es válida y si falla la lectura o la escritura (INC-014).
 * @param {string} fecha Fecha local `YYYY-MM-DD`
 * @param {number} deltaMl
 * @returns {Promise<Record<string, number>>} Mapa nuevo
 */
export const sumarAgua = async (fecha, deltaMl) => {
  if (typeof fecha !== 'string' || fecha === '__proto__' || !esFechaValida(fecha)) {
    throw new Error('Fecha no válida para registrar agua');
  }
  const delta = Math.trunc(Number(deltaMl)) || 0;
  // Si falla la lectura no se escribe: guardar sobre un `{}` borraría los demás días.
  const actuales = await leerAgua();
  const total = Math.min(MAX_AGUA_ML, Math.max(0, (actuales[fecha] ?? 0) + delta));
  const sinFecha = Object.fromEntries(Object.entries(actuales).filter(([f]) => f !== fecha));
  const nuevo = total > 0 ? { ...sinFecha, [fecha]: total } : sinFecha;

  try {
    await AsyncStorage.setItem(STORAGE_KEY_AGUA, JSON.stringify(nuevo));
  } catch (error) {
    console.error('Error al guardar el agua en AsyncStorage:', error);
    throw error;
  }
  avisarCambioHabitos();
  return { ...nuevo };
};

/**
 * Meta diaria de estudio (Spec 114, RF-1). Sin clave, dañada o fuera de rango: 60.
 * Un fallo de lectura también da 60 (la meta no es un dato que se pueda perder al escribir encima).
 * @returns {Promise<number>}
 */
export const cargarMetaEstudio = async () => {
  try {
    const crudo = await AsyncStorage.getItem(STORAGE_KEY_META_ESTUDIO);
    if (crudo === null) return resolverMetaEstudio(null);
    return resolverMetaEstudio(JSON.parse(crudo));
  } catch {
    return resolverMetaEstudio(null);
  }
};

/**
 * Guarda la meta diaria de estudio. Lanza si el valor no es un entero de 5 a 720 o si falla la escritura.
 * @param {number} minutos
 * @returns {Promise<number>}
 */
export const guardarMetaEstudio = async (minutos) => {
  if (!esMetaEstudioValida(minutos)) {
    throw new Error('La meta de estudio debe ser de 5 a 720 minutos.');
  }
  await AsyncStorage.setItem(STORAGE_KEY_META_ESTUDIO, JSON.stringify(minutos));
  return minutos;
};
