/**
 * Spec 129: pestañas preparadas de antemano. Lógica pura del estado `{ [id]: entrada }` que guarda App.
 * Cada entrada es una instancia de la pestaña: `gen` cambia su `key` (instancia nueva), `usada` dice si ya se mostró
 * y `fecha`/`hora`/`creadaEn` dicen cuándo se preparó. Una instancia usada nunca se vuelve a mostrar.
 */
import { obtenerFechaLocal } from './dateUtilsLocal';

// Estudio no se prepara: tiene fundidos propios de Reanimated que se dispararían con la pestaña oculta.
export const PESTANAS_PREPARABLES = Object.freeze(['bienvenida', 'tracker', 'nutricion', 'fisico', 'heatmap']);
export const ORDEN_PESTANAS = Object.freeze(['bienvenida', 'tracker', 'nutricion', 'fisico', 'estudio', 'heatmap']);
export const EDAD_MAXIMA_MS = 5 * 60 * 1000;
export const RETRASO_RENOVACION_MS = 350;

export const esPreparable = (id) => PESTANAS_PREPARABLES.includes(id);

export const entradaNueva = (gen, ahora) => ({
  gen,
  usada: false,
  fecha: obtenerFechaLocal(ahora),
  hora: ahora.getHours(),
  creadaEn: ahora.getTime(),
});

/** Estado inicial: la pestaña con la que arranca la app (si se puede preparar). */
export const estadoInicial = (vista, ahora) => (esPreparable(vista) ? { [vista]: entradaNueva(0, ahora) } : {});

/** ¿Hay que montar la pestaña de nuevo en vez de mostrar la instancia preparada? */
export function necesitaRenovar(entrada, ahora) {
  if (!entrada) return false;
  if (entrada.usada) return true;
  const t = ahora.getTime();
  return (
    entrada.fecha !== obtenerFechaLocal(ahora) ||
    entrada.hora !== ahora.getHours() ||
    t - entrada.creadaEn > EDAD_MAXIMA_MS ||
    t < entrada.creadaEn
  );
}

/**
 * Cambio de pestaña `desde` → `hacia`: la que se deja queda usada y el destino se prepara (primera visita) o se
 * renueva si su instancia no sirve. `forzarDestino` (el «+» de Inicio) la monta siempre de nuevo.
 */
export function alNavegar(estado, desde, hacia, ahora, { forzarDestino = false } = {}) {
  if (desde === hacia) return estado;
  const siguiente = { ...estado };
  if (siguiente[desde]) siguiente[desde] = { ...siguiente[desde], usada: true };
  const destino = siguiente[hacia];
  if (!destino) {
    if (esPreparable(hacia)) siguiente[hacia] = entradaNueva(0, ahora);
  } else if (forzarDestino || necesitaRenovar(destino, ahora)) {
    siguiente[hacia] = entradaNueva(destino.gen + 1, ahora);
  }
  return siguiente;
}

/** Tras salir de `id`: si sigue usada y no es la activa, se prepara una instancia nueva. */
export function renovarSiUsada(estado, id, vistaActiva, ahora) {
  const entrada = estado[id];
  if (!entrada || !entrada.usada || id === vistaActiva) return estado;
  return { ...estado, [id]: entradaNueva(entrada.gen + 1, ahora) };
}

/**
 * Pestañas que se pintan (en orden fijo): la activa y las preparadas sin usar. La que se acaba de dejar (usada) se
 * desmonta en el momento, como antes; así nada suyo (p. ej. un modal abierto) sigue vivo aunque esté oculta.
 * Regla: una instancia que se ha mostrado NUNCA vuelve a ocultarse. Dependen de ella `FundidoPestana` (sin limpieza),
 * `EntradaSuave` (decide una sola vez) y los `montadoRef` de las vistas. No quitarla sin revisar esos sitios.
 */
export const pestanasMontadas = (estado, vistaActiva) =>
  ORDEN_PESTANAS.filter((id) => id === vistaActiva || (esPreparable(id) && Boolean(estado[id]) && !estado[id].usada));
