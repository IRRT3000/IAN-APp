/**
 * Respaldo y restauración de datos (Spec 025).
 *
 * El archivo de respaldo viene de fuera (otro teléfono, Drive, WhatsApp…) y se trata como NO
 * confiable: solo se aceptan las claves de una lista cerrada, cada valor debe tener la forma que la
 * app espera y las rutas de fotos no pueden salir de `Paths.document/fotos/`.
 *
 * La restauración es atómica para AsyncStorage: primero se escriben las claves nuevas, después se
 * borran las sobrantes, y si algo falla se vuelve a dejar todo como estaba. Las fotos nativas se
 * escriben antes y sin borrar nada (las que queden huérfanas no hacen daño).
 *
 * La API key nunca viaja: no está en la lista cerrada y además se descarta cualquier clave que
 * contenga `api_key`.
 */
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  STORAGE_KEY,
  STORAGE_KEY_AGUA,
  STORAGE_KEY_CAMBIOS_FISICOS,
  STORAGE_KEY_CATALOGO_PERSONALIZADO,
  STORAGE_KEY_COMIDAS,
  STORAGE_KEY_DIAS_DESCANSO,
  STORAGE_KEY_META_ESTUDIO,
  STORAGE_KEY_META_NUTRICION,
  STORAGE_KEY_NOTAS_EJERCICIO,
  STORAGE_KEY_PERFIL,
  STORAGE_KEY_SESION_ACTIVA_DRAFT,
  esEntradaAguaValida,
  esMapaAguaValido,
  esNotaEjercicioValida,
  obtenerFechaLocal,
} from './storage';
import {
  PREFIJO_RESUMEN_ESTUDIO,
  PREFIJO_SESIONES_ESTUDIO,
  STORAGE_KEY_MATERIAS,
} from './estudioStorage';
import { PREFIJO_CLAVE_FOTO_WEB, PREFIJO_FOTO_DOC, PREFIJO_FOTO_LOCAL, rotarMiniaturasWeb } from './fotosStorage';
import { CLAVE_PREFERENCIAS } from './sonidos';
import { sanearAreas } from './preferenciaAreas';
import { sanearPestanasOcultas } from './preferenciaPestanas';
import { CUENTAS_META } from '../utils/motivacionEntrenos';
import { confirmarPendiente } from '../utils/deshacer';
import { STORAGE_KEY_CHECKIN, esEntradaCheckinValida, esMapaCheckinValido } from './checkin';
import { STORAGE_KEY_RUTINAS } from './rutinas';
import { esListaRutinasValida, sanearListaRutinas } from '../utils/rutinas';
import { TAMANOS_TEXTO } from '../utils/estadoPantalla';
import { sanearAvisoIA } from '../utils/avisoPrivacidadIA';
import { PREFIJO_ANALISIS_SESION } from '../utils/analisisSesion';
import { MAX_DIAS_RESUMEN_DIA, PREFIJO_RESUMEN_DIA, esResumenDiaValido } from '../utils/resumenDiaIA';
import { MAX_DIAS_PLAN_REPASO, PREFIJO_PLAN_REPASO, esPlanRepasoValido } from '../utils/planRepaso';
import {
  MAX_EXPLICACIONES_PROGRESO,
  PREFIJO_EXPLICACION_PROGRESO,
  SUFIJO_EXPLICACION_PROGRESO,
  esExplicacionProgresoValida,
} from '../utils/explicacionProgreso';
import { podarExplicacionesProgreso } from './explicacionProgreso';
import { borrarResumenRutina } from './resumenRutina';
import { esMetaEstudioValida } from '../utils/metaEstudio';
import { CLAVE_RECORDATORIOS_HABITO } from './recordatorios';
import { sanearConfigHabitos } from '../utils/recordatoriosHabito';
import { CLAVE_CONSTANCIA, sanearConstancia } from '../utils/constancia';
import { marcarRespaldoHecho } from './ultimoRespaldo';
import { avisarCambioHabitos } from '../utils/avisoHabitos';
import { MAX_MIS_COMIDAS, STORAGE_KEY_MIS_COMIDAS, esMiComidaValida } from './misComidas';
import { STORAGE_KEY_PLAN_CERO } from './planCero';
import { esEstadoPlanValido } from '../utils/planCero';
import {
  cambioFisicoEnRango,
  comidaEnRango,
  entrenoEnRango,
  filtrarEnRango,
  sesionEstudioEnRango,
} from '../utils/topesRespaldo';

export const APP_RESPALDO = 'mi-fitness-app';
export const VERSION_RESPALDO = 1;
export const MAX_BYTES_ARCHIVO = 50 * 1024 * 1024;
/** Por foto, medido en caracteres base64. Una foto de cámara a calidad 0.7 pesa de 1.5 a 4 MB (≈ 5.5 MB en base64). */
export const MAX_BYTES_FOTO = 8 * 1024 * 1024;
/** Presupuesto para las fotos al exportar: deja margen bajo MAX_BYTES_ARCHIVO para los datos. */
export const PRESUPUESTO_FOTOS = 45 * 1024 * 1024;
export const MAX_FOTOS = 2000;
/** localStorage tiene ~5 MB por origen: se deja margen para lo que la app escriba después. */
export const MAX_BYTES_WEB = 4 * 1024 * 1024;

const esLista = (v) => Array.isArray(v);
const esObjeto = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
/** Notas por ejercicio (Spec 062): todas las entradas deben ser válidas; claves vacías y __proto__ no. */
const esMapaNotas = (v) =>
  esObjeto(v) && Object.entries(v).every(([clave, nota]) => esNotaEjercicioValida(clave, nota));
const RE_DATA_URI = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
const RE_BASE64 = /^[A-Za-z0-9+/=]+$/;
const RE_RUTA_FOTO = /^fotos\/[a-z0-9_-]{1,40}\/[a-z0-9_-]{1,80}\.jpg$/;

const CLAVES_EXACTAS = {
  [STORAGE_KEY]: esLista,
  [STORAGE_KEY_COMIDAS]: esLista,
  [STORAGE_KEY_PERFIL]: esObjeto,
  [STORAGE_KEY_CAMBIOS_FISICOS]: esLista,
  [STORAGE_KEY_CATALOGO_PERSONALIZADO]: esLista,
  [STORAGE_KEY_DIAS_DESCANSO]: esLista,
  [STORAGE_KEY_MATERIAS]: esLista,
  [CLAVE_PREFERENCIAS]: esObjeto,
  [STORAGE_KEY_META_NUTRICION]: esObjeto,
  [STORAGE_KEY_NOTAS_EJERCICIO]: esMapaNotas,
  [STORAGE_KEY_AGUA]: esMapaAguaValido,
  [STORAGE_KEY_CHECKIN]: esMapaCheckinValido, // Spec 088
  [STORAGE_KEY_RUTINAS]: esListaRutinasValida, // Spec 101
  // Spec 114: cualquier JSON pasa la forma; un valor fuera de 5–720 se omite al restaurar (ver OMITIR_SI_INVALIDO).
  [STORAGE_KEY_META_ESTUDIO]: () => true,
  // Spec 118 (B2): forma laxa; al restaurar se sanea (ver SANEAR_AL_RESTAURAR), así una configuración hostil no
  // marca todo el respaldo como dañado.
  [CLAVE_RECORDATORIOS_HABITO]: esObjeto,
  // Spec 116: forma laxa; al restaurar se sanea (fechas reales, sin `__proto__`, como mucho 12 semanas).
  [CLAVE_CONSTANCIA]: esObjeto,
  // Spec 122 (B1): forma de lista; las entradas no válidas se omiten al restaurar (ver TOPES_POR_CLAVE).
  [STORAGE_KEY_MIS_COMIDAS]: esLista,
  // Spec 125: cualquier JSON pasa la forma; un estado del plan no válido se omite al restaurar (OMITIR_SI_INVALIDO).
  [STORAGE_KEY_PLAN_CERO]: () => true,
};

// Spec 118 (B2): claves que se sanean y se vuelven a serializar al restaurar.
const SANEAR_AL_RESTAURAR = {
  [CLAVE_PREFERENCIAS]: (v) => sanearPreferencias(v),
  [CLAVE_RECORDATORIOS_HABITO]: (v) => sanearConfigHabitos(v),
  [CLAVE_CONSTANCIA]: (v) => sanearConstancia(v),
};

// Spec 114 (patrón `sanearPreferencias`): una meta de estudio inválida se omite y el resto del respaldo sigue.
const OMITIR_SI_INVALIDO = {
  [STORAGE_KEY_META_ESTUDIO]: esMetaEstudioValida,
  [STORAGE_KEY_PLAN_CERO]: esEstadoPlanValido, // Spec 125
};

// Spec 064: agua y notas se sanean al exportar (como hace la app al leer) en lugar de omitir el mapa
// entero por una entrada dañada; si no, al restaurar se perderían también las entradas válidas.
const filtrarMapa = (valor, esValida) =>
  valor && typeof valor === 'object' && !Array.isArray(valor)
    ? Object.fromEntries(Object.entries(valor).filter(([k, v]) => esValida(k, v)))
    : {};
const SANEADORES = {
  [STORAGE_KEY_AGUA]: (v) => filtrarMapa(v, esEntradaAguaValida),
  [STORAGE_KEY_CHECKIN]: (v) => filtrarMapa(v, esEntradaCheckinValida),
  [STORAGE_KEY_NOTAS_EJERCICIO]: (v) => filtrarMapa(v, esNotaEjercicioValida),
  // Spec 101: las rutinas dañadas (o un id repetido) se quitan y las válidas viajan.
  [STORAGE_KEY_RUTINAS]: sanearListaRutinas,
};

// Spec 103: en las preferencias, un `tamanoTexto` fuera de la lista o un `quitarAnimaciones` que no sea
// booleano se quitan (el resto de preferencias viaja igual).
const sanearPreferencias = (v) => {
  const copia = { ...v };
  if ('tamanoTexto' in copia && !TAMANOS_TEXTO.includes(copia.tamanoTexto)) delete copia.tamanoTexto;
  if ('quitarAnimaciones' in copia && typeof copia.quitarAnimaciones !== 'boolean') delete copia.quitarAnimaciones;
  // Spec 115 (RF-5): la marca de la nota de privacidad, solo con los apartados de la lista y booleanos.
  if ('iaAvisoVisto' in copia) copia.iaAvisoVisto = sanearAvisoIA(copia.iaAvisoVisto);
  // Spec 120 (CA-4): el aviso de fin de descanso, solo booleano.
  if ('avisoDescansoFondo' in copia && typeof copia.avisoDescansoFondo !== 'boolean') delete copia.avisoDescansoFondo;
  // Spec 121 (CA-8): «Anotar esfuerzo (RPE)», solo booleano.
  if ('anotarRPE' in copia && typeof copia.anotarRPE !== 'boolean') delete copia.anotarRPE;
  // Spec 123 (CA-1): áreas del día saneadas (nunca vacías: una lista vacía o inválida deja las seis) y la
  // cuenta de la meta solo con un valor de la lista.
  if ('areasDelDia' in copia) copia.areasDelDia = sanearAreas(copia.areasDelDia);
  if ('metaSemanalCuenta' in copia && !CUENTAS_META.includes(copia.metaSemanalCuenta)) delete copia.metaSemanalCuenta;
  // Spec 145: pestañas ocultas, solo ids válidos sin repetidos (lo inválido deja todas visibles).
  if ('pestanasOcultas' in copia) copia.pestanasOcultas = sanearPestanasOcultas(copia.pestanasOcultas);
  return copia;
};

// Spec 105 (RF-d1): al restaurar, los registros fuera de los topes de la app se quitan y se cuentan.
// Exportar no filtra: el respaldo es la red de seguridad.
const TOPES_POR_CLAVE = {
  [STORAGE_KEY]: entrenoEnRango,
  [STORAGE_KEY_COMIDAS]: comidaEnRango,
  [STORAGE_KEY_CAMBIOS_FISICOS]: cambioFisicoEnRango,
  // Spec 122 (B1): una entrada de Mis comidas no válida se omite y cuenta como omitida.
  [STORAGE_KEY_MIS_COMIDAS]: esMiComidaValida,
};
// Spec 122: listas con un número máximo de entradas; al restaurar sobran las últimas y cuentan como omitidas.
const MAXIMO_POR_CLAVE = {
  [STORAGE_KEY_MIS_COMIDAS]: MAX_MIS_COMIDAS,
};
const topesDeClave = (clave) =>
  TOPES_POR_CLAVE[clave] ?? (clave.startsWith(PREFIJO_SESIONES_ESTUDIO) ? sesionEstudioEnRango : null);

/** Referencias de fotos de un registro (comida: `uriFoto`/`fotoUri`; Físico: `urisFotos`). */
const refsFotosDe = (r) =>
  esObjeto(r)
    ? [r.uriFoto, r.fotoUri, ...(Array.isArray(r.urisFotos) ? r.urisFotos : [])].filter((u) => typeof u === 'string' && u)
    : [];

const CLAVES_POR_PREFIJO = [
  { prefijo: PREFIJO_SESIONES_ESTUDIO, sufijo: /^\d{4}-\d{2}$/, forma: esLista },
  { prefijo: PREFIJO_RESUMEN_ESTUDIO, sufijo: /^\d{4}-\d{2}-\d{2}$/, forma: esObjeto },
  // Spec 115 (RF-4): análisis de la sesión de fuerza, una clave por día.
  { prefijo: PREFIJO_ANALISIS_SESION, sufijo: /^\d{4}-\d{2}-\d{2}$/, forma: esObjeto },
  // Spec 117 (I2): validador de contenido propio (`forma(valor, clave)`); una entrada que no valida se descarta
  // sin dañar el resto del respaldo, y al restaurar entran como mucho las `maximo` más recientes.
  { prefijo: PREFIJO_RESUMEN_DIA, sufijo: /^\d{4}-\d{2}-\d{2}$/, forma: esResumenDiaValido, descartarSiInvalida: true, maximo: MAX_DIAS_RESUMEN_DIA },
  { prefijo: PREFIJO_PLAN_REPASO, sufijo: /^\d{4}-\d{2}-\d{2}$/, forma: esPlanRepasoValido, descartarSiInvalida: true, maximo: MAX_DIAS_PLAN_REPASO },
  // Spec 124 (B3): «Explicar mi progreso», `<ejercicio>:<métrica>:<fecha>` con sufijo estricto. Sin `maximo` (ese
  // orden es por clave): la validación deja las 30 de `creadoEn` más reciente (M6) y `restaurarRespaldo` vuelve a podar.
  { prefijo: PREFIJO_EXPLICACION_PROGRESO, sufijo: SUFIJO_EXPLICACION_PROGRESO, forma: (valor) => esExplicacionProgresoValida(valor), descartarSiInvalida: true },
];

const prefijoDeClave = (clave) =>
  typeof clave === 'string'
    ? CLAVES_POR_PREFIJO.find((p) => clave.startsWith(p.prefijo) && p.sufijo.test(clave.slice(p.prefijo.length))) ?? null
    : null;

const esClaveFotoWeb = (clave) =>
  clave.startsWith(PREFIJO_CLAVE_FOTO_WEB) && /^[0-9a-z-]{1,60}$/i.test(clave.slice(PREFIJO_CLAVE_FOTO_WEB.length));

/** Devuelve la función que valida la forma del valor de una clave, o null si la clave no viaja. */
const formaDeClave = (clave) => {
  if (typeof clave !== 'string') return null;
  if (/api_key/i.test(clave) || clave.includes(':corrupto:')) return null;
  if (Object.prototype.hasOwnProperty.call(CLAVES_EXACTAS, clave)) return CLAVES_EXACTAS[clave];
  const porPrefijo = prefijoDeClave(clave);
  return porPrefijo ? porPrefijo.forma : null;
};

/**
 * ¿La clave entra en un respaldo? Se usa igual al exportar, al validar y al limpiar.
 * @param {string} clave
 * @param {{ incluirFotos?: boolean }} [opciones]
 */
export const esClavePermitida = (clave, { incluirFotos = false } = {}) => {
  if (typeof clave !== 'string') return false;
  if (/api_key/i.test(clave) || clave.includes(':corrupto:')) return false;
  if (esClaveFotoWeb(clave)) return incluirFotos;
  return formaDeClave(clave) !== null;
};

const esWeb = () => Platform.OS === 'web';
const cargarFileSystem = () => require('expo-file-system');

const dos = (n) => String(n).padStart(2, '0');
const marcaCreado = (fecha = new Date()) =>
  `${obtenerFechaLocal(fecha)} ${dos(fecha.getHours())}:${dos(fecha.getMinutes())}`;

/**
 * Fotos nativas: recorre `fotos/<carpeta>/<archivo>.jpg` (Directory.list no es recursivo).
 * Aplica los MISMOS topes que la importación, para no crear nunca un respaldo que la app no pueda
 * restaurar: una foto demasiado grande o que ya no cabe en el presupuesto se omite y se cuenta.
 * @returns {Promise<{ fotos: Array<{ruta:string,base64:string}>, omitidas: number }>}
 */
const leerFotosNativas = async () => {
  const { Directory, File, Paths } = cargarFileSystem();
  const raiz = new Directory(Paths.document, 'fotos');
  if (!raiz.exists) return { fotos: [], omitidas: 0 };
  const fotos = [];
  let omitidas = 0;
  let usado = 0;
  for (const carpeta of raiz.list()) {
    if (!(carpeta instanceof Directory)) continue;
    const nombreCarpeta = carpeta.name;
    for (const archivo of carpeta.list()) {
      if (!(archivo instanceof File)) continue;
      const ruta = `fotos/${nombreCarpeta}/${archivo.name}`;
      if (!RE_RUTA_FOTO.test(ruta)) continue;
      const estimado = Math.ceil(((archivo.size ?? 0) * 4) / 3);
      if (fotos.length >= MAX_FOTOS || estimado > MAX_BYTES_FOTO || usado + estimado > PRESUPUESTO_FOTOS) {
        omitidas += 1;
        continue;
      }
      // En secuencia a propósito: leerlas todas a la vez dispararía la memoria.
      const base64 = await archivo.base64();
      if (base64.length > MAX_BYTES_FOTO || usado + base64.length > PRESUPUESTO_FOTOS) {
        omitidas += 1;
        continue;
      }
      usado += base64.length;
      fotos.push({ ruta, base64 });
    }
  }
  return { fotos, omitidas };
};

/**
 * Construye el objeto de respaldo con los datos actuales.
 * @param {{ incluirFotos?: boolean }} [opciones]
 */
export const construirRespaldo = async ({ incluirFotos = false } = {}) => {
  const claves = (await AsyncStorage.getAllKeys()).filter((k) => esClavePermitida(k, { incluirFotos }));
  const pares = claves.length ? await AsyncStorage.multiGet(claves) : [];
  const datos = {};
  pares.forEach(([clave, valor]) => {
    if (typeof valor !== 'string') return;
    // Un valor guardado que ya está dañado (p. ej. "null") se deja fuera en lugar de impedir
    // todo el respaldo: la app tampoco puede leerlo.
    const forma = formaDeClave(clave);
    if (forma) {
      let parsed;
      try {
        parsed = JSON.parse(valor);
      } catch {
        return;
      }
      if (OMITIR_SI_INVALIDO[clave] && !OMITIR_SI_INVALIDO[clave](parsed)) return;
      if (!forma(parsed, clave)) {
        const sanear = SANEADORES[clave];
        if (!sanear) return;
        const saneado = sanear(parsed);
        if (Object.keys(saneado).length > 0) datos[clave] = JSON.stringify(saneado);
        return;
      }
    }
    datos[clave] = valor;
  });
  const { fotos, omitidas } =
    incluirFotos && !esWeb() ? await leerFotosNativas() : { fotos: [], omitidas: 0 };
  return {
    app: APP_RESPALDO,
    version: VERSION_RESPALDO,
    creado: marcaCreado(),
    plataforma: Platform.OS,
    datos,
    fotos,
    // No viaja en el archivo: solo informa a quien exporta (se quita antes de serializar).
    omitidas,
  };
};

const contarLista = (datos, clave) => {
  try {
    const v = JSON.parse(datos[clave] ?? '[]');
    return Array.isArray(v) ? v.length : 0;
  } catch {
    return 0;
  }
};

const resumir = (datos, fotos) => {
  const sesiones = Object.keys(datos)
    .filter((k) => k.startsWith(PREFIJO_SESIONES_ESTUDIO))
    .reduce((total, k) => total + contarLista(datos, k), 0);
  const miniaturas = Object.keys(datos).filter(esClaveFotoWeb).length;
  return {
    entrenamientos: contarLista(datos, STORAGE_KEY),
    comidas: contarLista(datos, STORAGE_KEY_COMIDAS),
    cambiosFisicos: contarLista(datos, STORAGE_KEY_CAMBIOS_FISICOS),
    sesionesEstudio: sesiones,
    fotos: fotos.length + miniaturas,
  };
};

const fallo = (error) => ({ ok: false, error });

export const ERRORES_RESPALDO = {
  grande: 'El archivo es demasiado grande para ser un respaldo de esta app.',
  noJson: 'El archivo no es un respaldo válido (no se pudo leer).',
  otraApp: 'Este archivo no es un respaldo de esta app.',
  version: 'Este respaldo es de una versión que esta app no reconoce.',
  danado: 'El respaldo está dañado y no se puede restaurar.',
  webLleno: 'El respaldo es demasiado grande para este navegador. Exporta uno sin fotos.',
};

/**
 * Valida un respaldo ya parseado. Nunca lanza.
 * @param {any} objeto
 * @returns {{ ok: true, datos: Record<string,string>, fotos: Array<{ruta:string,base64:string}>, resumen: object, creado: string } | { ok: false, error: string }}
 */
export const validarRespaldo = (objeto) => {
  if (!esObjeto(objeto)) return fallo(ERRORES_RESPALDO.noJson);
  if (objeto.app !== APP_RESPALDO) return fallo(ERRORES_RESPALDO.otraApp);
  if (objeto.version !== VERSION_RESPALDO) return fallo(ERRORES_RESPALDO.version);
  if (!esObjeto(objeto.datos)) return fallo(ERRORES_RESPALDO.danado);

  const datos = Object.create(null);
  let bytes = 0;
  let omitidos = 0;
  // Spec 105: fotos de los registros omitidos y de los que se conservan (una foto compartida se queda).
  const refsOmitidas = new Set();
  const refsConservadas = new Set();
  for (const clave of Object.keys(objeto.datos)) {
    const valor = objeto.datos[clave];
    if (esClaveFotoWeb(clave)) {
      if (typeof valor !== 'string' || !RE_DATA_URI.test(valor) || valor.length > MAX_BYTES_FOTO) {
        return fallo(ERRORES_RESPALDO.danado);
      }
      // Las miniaturas web no sirven en nativo y gastarían la cuota de AsyncStorage de Android.
      if (!esWeb()) continue;
      datos[clave] = valor;
      bytes += valor.length;
      continue;
    }
    const forma = formaDeClave(clave);
    if (!forma) continue; // clave ajena: se ignora
    if (typeof valor !== 'string') return fallo(ERRORES_RESPALDO.danado);
    let parseado;
    try {
      parseado = JSON.parse(valor);
    } catch {
      return fallo(ERRORES_RESPALDO.danado);
    }
    if (!forma(parseado, clave)) {
      if (prefijoDeClave(clave)?.descartarSiInvalida) continue;
      return fallo(ERRORES_RESPALDO.danado);
    }
    if (OMITIR_SI_INVALIDO[clave] && !OMITIR_SI_INVALIDO[clave](parseado)) continue;
    const saneoAlRestaurar = SANEAR_AL_RESTAURAR[clave];
    let guardado = saneoAlRestaurar ? JSON.stringify(saneoAlRestaurar(parseado)) : valor;
    const enRango = topesDeClave(clave);
    if (enRango) {
      const filtrado = filtrarEnRango(enRango, parseado);
      // Sin omitidos, el valor viaja tal cual (sin re-serializar).
      if (filtrado.omitidos > 0) {
        guardado = JSON.stringify(filtrado.lista);
        omitidos += filtrado.omitidos;
        const conservados = new Set(filtrado.lista);
        parseado.filter((r) => !conservados.has(r)).forEach((r) => refsFotosDe(r).forEach((u) => refsOmitidas.add(u)));
      }
      filtrado.lista.forEach((r) => refsFotosDe(r).forEach((u) => refsConservadas.add(u)));
      const maximo = MAXIMO_POR_CLAVE[clave];
      if (maximo && filtrado.lista.length > maximo) {
        omitidos += filtrado.lista.length - maximo;
        guardado = JSON.stringify(filtrado.lista.slice(0, maximo));
      }
    }
    datos[clave] = guardado;
    bytes += guardado.length;
  }

  // Spec 117 (I2): de los prefijos con tope entran solo las claves más recientes (la fecha va en la clave).
  CLAVES_POR_PREFIJO.filter((p) => p.maximo).forEach((p) => {
    const delPrefijo = Object.keys(datos).filter((k) => k.startsWith(p.prefijo)).sort();
    delPrefijo.slice(0, Math.max(0, delPrefijo.length - p.maximo)).forEach((k) => {
      bytes -= datos[k].length;
      delete datos[k];
    });
  });

  // Spec 124 (M6): de «Explicar mi progreso» entran solo las 30 con `creadoEn` más reciente (ya validadas).
  const explicaciones = Object.keys(datos)
    .filter((k) => k.startsWith(PREFIJO_EXPLICACION_PROGRESO))
    .map((k) => ({ k, creadoEn: JSON.parse(datos[k]).creadoEn }))
    .sort((x, y) => y.creadoEn - x.creadoEn || (x.k < y.k ? -1 : x.k > y.k ? 1 : 0));
  explicaciones.slice(MAX_EXPLICACIONES_PROGRESO).forEach(({ k }) => {
    bytes -= datos[k].length;
    delete datos[k];
  });

  // Las fotos que solo usaban registros omitidos no se restauran (ni cuentan en el resumen).
  const fotoHuerfana = (ref) => refsOmitidas.has(ref) && !refsConservadas.has(ref);
  for (const ref of refsOmitidas) {
    if (!fotoHuerfana(ref) || !ref.startsWith(PREFIJO_FOTO_LOCAL)) continue;
    const claveWeb = `${PREFIJO_CLAVE_FOTO_WEB}${ref.slice(PREFIJO_FOTO_LOCAL.length)}`;
    if (datos[claveWeb] !== undefined) {
      bytes -= datos[claveWeb].length;
      delete datos[claveWeb];
    }
  }

  const fotosEntrada = objeto.fotos === undefined ? [] : objeto.fotos;
  if (!Array.isArray(fotosEntrada) || fotosEntrada.length > MAX_FOTOS) return fallo(ERRORES_RESPALDO.danado);
  const fotos = [];
  for (const foto of fotosEntrada) {
    const ruta = foto?.ruta;
    const base64 = foto?.base64;
    if (typeof ruta !== 'string' || !RE_RUTA_FOTO.test(ruta) || ruta.split('/').includes('..')) {
      return fallo(ERRORES_RESPALDO.danado);
    }
    if (typeof base64 !== 'string' || !base64 || base64.length > MAX_BYTES_FOTO || !RE_BASE64.test(base64)) {
      return fallo(ERRORES_RESPALDO.danado);
    }
    if (fotoHuerfana(`${PREFIJO_FOTO_DOC}${ruta}`)) continue;
    fotos.push({ ruta, base64 });
  }

  if (esWeb() && bytes > MAX_BYTES_WEB) return fallo(ERRORES_RESPALDO.webLleno);

  return {
    ok: true,
    datos: { ...datos },
    fotos,
    creado: typeof objeto.creado === 'string' ? objeto.creado.slice(0, 16) : '',
    resumen: { ...resumir(datos, fotos), omitidos },
  };
};

/** Escribe las fotos nativas en `Paths.document/fotos/` sin borrar ninguna y comprueba que existen. */
const escribirFotosNativas = async (fotos) => {
  if (!fotos.length || esWeb()) return;
  const { Directory, File, Paths } = cargarFileSystem();
  for (const { ruta, base64 } of fotos) {
    const [, carpeta, nombre] = ruta.split('/');
    const directorio = new Directory(Paths.document, 'fotos', carpeta);
    directorio.create({ intermediates: true, idempotent: true });
    const archivo = new File(directorio, nombre);
    await archivo.write(base64, { encoding: 'base64' });
    if (!archivo.exists) throw new Error(`No se pudo escribir la foto ${ruta}`);
  }
};

export const MENSAJE_RESTAURACION_FALLIDA = 'No se pudo restaurar; tus datos siguen como estaban.';
export const MENSAJE_SIN_ESPACIO =
  'No hay espacio suficiente en este navegador para restaurar el respaldo; tus datos siguen como estaban. Prueba con un respaldo sin fotos.';

const esErrorDeCuota = (error) =>
  /quota|QuotaExceeded|NS_ERROR_DOM_QUOTA/i.test(`${error?.name || ''} ${error?.message || ''}`);

/**
 * Reemplaza los datos actuales por los del respaldo validado.
 * @param {{ ok: true, datos: Record<string,string>, fotos: Array<{ruta:string,base64:string}> }} validado
 */
export const restaurarRespaldo = async (validado) => {
  if (!validado?.ok) throw new Error(ERRORES_RESPALDO.danado);
  // Spec 094: un borrado con «Deshacer» pendiente queda definitivo antes de reemplazar los datos.
  await confirmarPendiente();
  try {
    await escribirFotosNativas(validado.fotos);
  } catch {
    throw new Error(MENSAJE_RESTAURACION_FALLIDA);
  }

  const actuales = (await AsyncStorage.getAllKeys()).filter((k) => esClavePermitida(k, { incluirFotos: true }));
  const copia = actuales.length ? await AsyncStorage.multiGet(actuales) : [];
  const nuevas = Object.keys(validado.datos);
  // Un respaldo SIN fotos no borra las miniaturas web actuales: quedan como en nativo, donde las
  // fotos nunca se borran al restaurar (huérfanas e inofensivas).
  const traeFotosWeb = nuevas.some(esClaveFotoWeb);
  const sobrantes = actuales.filter((k) => !nuevas.includes(k) && (traeFotosWeb || !esClaveFotoWeb(k)));

  try {
    if (nuevas.length) await AsyncStorage.multiSet(nuevas.map((k) => [k, validado.datos[k]]));
    if (sobrantes.length) await AsyncStorage.multiRemove(sobrantes);
  } catch (errorEscritura) {
    try {
      const creadas = nuevas.filter((k) => !actuales.includes(k));
      if (creadas.length) await AsyncStorage.multiRemove(creadas);
      const pares = copia.filter(([, v]) => typeof v === 'string');
      if (pares.length) await AsyncStorage.multiSet(pares);
    } catch {
      // Si incluso deshacer falla no hay más que hacer: el mensaje avisa al usuario.
    }
    // En web se escribe antes de borrar: el pico es lo actual más lo nuevo y puede llenar la cuota.
    throw new Error(esErrorDeCuota(errorEscritura) ? MENSAJE_SIN_ESPACIO : MENSAJE_RESTAURACION_FALLIDA);
  }

  // El borrador pertenece al estado anterior: se borra solo cuando todo salió bien.
  try {
    await AsyncStorage.removeItem(STORAGE_KEY_SESION_ACTIVA_DRAFT);
  } catch {
    // no impide la restauración
  }
  // Spec 307 (CA-5): el resumen «Rutina terminada» no se respalda; el de antes no vale con los datos nuevos
  // (Entrenos se remonta y lo releería). Nunca lanza.
  await borrarResumenRutina();
  if (esWeb()) await rotarMiniaturasWeb();
  // Spec 124 (B3): como mucho 30 explicaciones del progreso, las más recientes por `creadoEn` (nunca lanza).
  await podarExplicacionesProgreso();
  // Spec 131: lo que lee sus datos por su cuenta (p. ej. la revisión semanal de Nutrición) los relee ya.
  avisarCambioHabitos();
};

export const nombreArchivoRespaldo = () => `respaldo-ixn-${obtenerFechaLocal()}.json`;

// Spec 262 (CA-4): el prefijo viejo sigue en la lista para limpiar los temporales de antes.
const PREFIJO_RESPALDO = ['respaldo-fitness-', 'respaldo-ixn-'];
let exportacionesEnCurso = 0;

const borrarSiExiste = (archivo) => {
  try {
    if (archivo.exists) archivo.delete();
  } catch {
    // la caché la limpia el sistema
  }
};

/**
 * Spec 086: borra de la caché los respaldos de exportaciones anteriores (`respaldo-fitness-*.json` y `respaldo-ixn-*.json`).
 * No hace nada en la web ni mientras haya una exportación en curso, y nunca lanza.
 */
export const limpiarRespaldosTemporales = () => {
  if (esWeb() || exportacionesEnCurso > 0) return;
  try {
    const { Directory, File, Paths } = cargarFileSystem();
    new Directory(Paths.cache)
      .list()
      .filter(
        (h) =>
          h instanceof File &&
          PREFIJO_RESPALDO.some((prefijo) => h.name.startsWith(prefijo)) &&
          h.name.endsWith('.json')
      )
      .forEach(borrarSiExiste);
  } catch {
    // sin caché que listar: nada que limpiar
  }
};

/** Descarga un texto como archivo en la web (Spec 119: también el CSV del mes, con su `tipo`). */
export const descargarEnWeb = (texto, nombre, tipo = 'application/json') => {
  const blob = new Blob([texto], { type: tipo });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

/**
 * Crea el respaldo y lo comparte (nativo) o lo descarga (web).
 * @param {{ incluirFotos?: boolean }} [opciones]
 * Nunca entrega un archivo que la propia app no pueda restaurar: lo valida con las mismas reglas.
 * @returns {Promise<{ resumen: object, fotosOmitidas: number }>}
 */
export const exportarRespaldo = async ({ incluirFotos = false } = {}) => {
  const { omitidas, ...respaldo } = await construirRespaldo({ incluirFotos });
  const texto = JSON.stringify(respaldo);
  const comprobado = validarRespaldo(JSON.parse(texto));
  if (!comprobado.ok || texto.length > MAX_BYTES_ARCHIVO) {
    throw new Error(
      incluirFotos
        ? 'El respaldo con fotos es demasiado grande. Exporta uno sin fotos.'
        : 'No se pudo crear un respaldo válido de tus datos.'
    );
  }
  const nombre = nombreArchivoRespaldo();
  if (esWeb()) {
    descargarEnWeb(texto, nombre);
    // Spec 118 (B1): el recordatorio «Hacer el respaldo» no sale si se hizo en los últimos 6 días.
    await marcarRespaldoHecho();
  } else {
    // Spec 086: el respaldo recién compartido se queda en la caché (Android lo lee después de que
    // `shareAsync` resuelva); el de la vez anterior se borra aquí (al abrir la app no: Drive puede seguir subiéndolo).
    limpiarRespaldosTemporales();
    const { File, Paths } = cargarFileSystem();
    const archivo = new File(Paths.cache, nombre);
    exportacionesEnCurso += 1;
    try {
      await archivo.write(texto);
      const Sharing = require('expo-sharing');
      await Sharing.shareAsync(archivo.uri, {
        mimeType: 'application/json',
        dialogTitle: 'Guardar respaldo',
        UTI: 'public.json',
      });
      // Spec 118 (B1): resuelve también si se cierra la hoja sin guardar (límite aceptado).
      await marcarRespaldoHecho();
    } catch (error) {
      // Nadie lo va a leer: no se deja en la caché.
      borrarSiExiste(archivo);
      throw error;
    } finally {
      exportacionesEnCurso -= 1;
    }
  }
  // Spec 197: el nombre deja que la web confirme en pantalla qué archivo se descargó.
  return { resumen: comprobado.resumen, fotosOmitidas: omitidas, nombre };
};

const elegirArchivoWeb = () =>
  new Promise((resolve) => {
    const entrada = document.createElement('input');
    entrada.type = 'file';
    entrada.accept = 'application/json,.json';
    let resuelto = false;
    const terminar = (archivo) => {
      if (resuelto) return;
      resuelto = true;
      window.removeEventListener('focus', alVolver);
      resolve(archivo);
    };
    // Navegadores sin evento `cancel` (Safari < 16.4): al volver el foco sin archivo, se da por cancelado.
    // El retraso deja llegar antes el `change` cuando sí se eligió uno.
    function alVolver() {
      setTimeout(() => {
        if (!entrada.files?.length) terminar(null);
      }, 1000);
    }
    entrada.onchange = () => terminar(entrada.files?.[0] || null);
    entrada.oncancel = () => terminar(null);
    // Solo donde no existe `cancel`: en Chrome Android, un archivo de Drive puede tardar más de 1 s.
    if (!('oncancel' in entrada)) window.addEventListener('focus', alVolver);
    entrada.click();
  });

/**
 * Abre el selector de archivos, lee y valida el respaldo.
 * @returns {Promise<null | ReturnType<typeof validarRespaldo>>} null si el usuario canceló.
 */
export const elegirYLeerRespaldo = async () => {
  let texto;
  if (esWeb()) {
    const archivo = await elegirArchivoWeb();
    if (!archivo) return null;
    if (archivo.size > MAX_BYTES_ARCHIVO) return fallo(ERRORES_RESPALDO.grande);
    texto = await archivo.text();
  } else {
    const { File } = cargarFileSystem();
    const seleccion = await File.pickFileAsync({ mimeTypes: ['application/json'] });
    if (!seleccion || seleccion.canceled || !seleccion.result) return null;
    if ((seleccion.result.size ?? 0) > MAX_BYTES_ARCHIVO) return fallo(ERRORES_RESPALDO.grande);
    texto = await seleccion.result.text();
  }
  let objeto;
  try {
    objeto = JSON.parse(texto);
  } catch {
    return fallo(ERRORES_RESPALDO.noJson);
  }
  return validarRespaldo(objeto);
};
