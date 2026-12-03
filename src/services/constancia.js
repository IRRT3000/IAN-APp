/**
 * Constancia (Spec 116): la clave `@fitness_tracker_constancia_v1`.
 * - `regresoCerradoTrasActividad`: «Gracias» de «Bienvenido de vuelta» (vale hasta un regreso nuevo).
 * - `semanaSaltada`: lunes de la semana cuya tarjeta «Tu semana pasada» se saltó o se dio por vista.
 * - `explicaciones`: «Explicar mi semana con IA» por lunes, con un tope de 12 semanas.
 * Las escrituras van en una cola (dos toques seguidos no se pisan) y, tras «Borrar todo» (Spec 103),
 * una tarea que empezó antes no escribe nada.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { explicarSemanaConGemini } from './gemini';
import { CLAVE_CONSTANCIA, sanearConstancia } from '../utils/constancia';
import { construirContextoSemana, firmaExplicacionSemana } from '../utils/explicacionSemana';
import { cargarAreas } from './preferenciaAreas';
import { cargarPestanasOcultas } from './preferenciaPestanas';
import { esGeneracionActual, obtenerGeneracionDatos } from '../utils/generacionDatos';

export { CLAVE_CONSTANCIA };

/** Estado saneado; vacío si no hay nada o está dañado. Nunca lanza. */
export async function cargarConstancia() {
  try {
    const crudo = await AsyncStorage.getItem(CLAVE_CONSTANCIA);
    return sanearConstancia(crudo ? JSON.parse(crudo) : null);
  } catch {
    return sanearConstancia(null);
  }
}

let cola = Promise.resolve();
const enCurso = new Map();

/** Aplica `cambio(estado)` dentro de la cola y guarda. Devuelve el estado nuevo (o null tras «Borrar todo»). */
function actualizar(cambio) {
  const generacion = obtenerGeneracionDatos();
  const tarea = cola.then(async () => {
    if (!esGeneracionActual(generacion)) return null;
    const actual = await cargarConstancia();
    const nuevo = sanearConstancia(cambio(actual));
    if (!esGeneracionActual(generacion)) return null;
    await AsyncStorage.setItem(CLAVE_CONSTANCIA, JSON.stringify(nuevo));
    return nuevo;
  });
  cola = tarea.catch(() => {});
  return tarea;
}

/** «Gracias»: la tarjeta de regreso no vuelve mientras la última actividad antes del regreso sea la misma. */
export const cerrarRegreso = (ultimaActividad) =>
  actualizar((e) => ({ ...e, regresoCerradoTrasActividad: ultimaActividad }));

/** «Saltar» o «Listo»: oculta «Tu semana pasada» hasta la semana siguiente. */
export const saltarSemana = (lunes) => actualizar((e) => ({ ...e, semanaSaltada: lunes }));

export const guardarExplicacionSemana = (lunes, explicacion) =>
  actualizar((e) => ({ ...e, explicaciones: { ...e.explicaciones, [lunes]: explicacion } }));

/** Spec 103: tras «Borrar todo» se olvidan las llamadas en curso. */
export const olvidarExplicacionSemanaEnCurso = () => {
  enCurso.clear();
};

export const __reiniciarConstanciaParaTests = () => {
  enCurso.clear();
  cola = Promise.resolve();
};

/**
 * Pide a Gemini la explicación de la semana del `lunes` y la guarda. Una sola llamada en curso por semana.
 * Lanza el error de Gemini (mensaje para el usuario); una respuesta fuera del esquema no se guarda.
 * Devuelve `null` si los datos se borraron durante la llamada.
 * @param {{ lunes: string, datos: Object, objetivo?: string|null, pedir?: Function }} params
 */
export function explicarSemana({ lunes, datos, objetivo = null, pedir = explicarSemanaConGemini }) {
  const existente = enCurso.get(lunes);
  if (existente) return existente;
  const generacion = obtenerGeneracionDatos();
  const promesa = (async () => {
    // Spec 256 (CA-4): la IA solo habla de las áreas activas.
    // Spec 265 (CA-4, CA-7): con Físico oculto el peso no viaja; la entrada guarda la firma de esos ajustes.
    const [areas, ocultas] = await Promise.all([cargarAreas(), cargarPestanasOcultas()]);
    const fisicoVisible = !ocultas.includes('fisico');
    const { explicacion } = await pedir(construirContextoSemana(datos, objetivo, areas, { fisicoVisible }));
    if (!esGeneracionActual(generacion)) return null;
    const guardado = await guardarExplicacionSemana(lunes, { ...explicacion, firma: firmaExplicacionSemana(areas, fisicoVisible) });
    if (!guardado || !esGeneracionActual(generacion)) return null;
    const entrada = guardado.explicaciones[lunes];
    if (!entrada) throw new Error('Gemini devolvió una respuesta incompleta. Inténtalo de nuevo.');
    return entrada;
  })().finally(() => {
    if (enCurso.get(lunes) === promesa) enCurso.delete(lunes);
  });
  enCurso.set(lunes, promesa);
  return promesa;
}
