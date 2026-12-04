/**
 * Sumar agua desde Inicio (Specs 076 y 078) y desde Nutrición (Spec 114), con un único candado de módulo
 * contra el doble toque, háptico, confirmación, anuncio y aviso si falla. El candado es compartido: la tarjeta
 * «Siguiente acción», la hoja «+» y la tarjeta de agua de Nutrición no pueden sumar a la vez (sumarAgua lee y
 * escribe). Spec 114: `sumar(ml)` acepta cualquier cantidad y dice la que se sumó de verdad (el tope de 10 L
 * puede recortarla).
 */
import { useState } from 'react';
import { MAX_AGUA_ML, cargarAgua, sumarAgua } from '../services/storage';
import { vibrarError, vibrarExito } from '../services/haptics';
import { reproducirSonido } from '../services/sonidos';
import { anunciar, anunciarError } from './accesibilidad';
import { mostrarAlerta } from './alertUtils';
import { mostrarConfirmacion } from './confirmacionGuardado';
import { confirmarPendiente, ofrecerDeshacer } from './deshacer';
import { formatearCantidadAgua } from './formatoAgua';

export const ML_VASO = 250;
let sumandoAhora = false;

export const __reiniciarCandadoAguaParaTests = () => {
  sumandoAhora = false;
};

/**
 * Suma (o resta) agua con el candado compartido. Devuelve `null` si otro guardado está en curso;
 * si no, `{ previo, nuevo, mapa }`. Lanza si falla la escritura.
 */
export async function sumarAguaConCandado(fecha, deltaMl) {
  if (sumandoAhora) return null;
  sumandoAhora = true;
  try {
    const antes = await cargarAgua();
    const previo = antes?.[fecha] ?? 0;
    const mapa = await sumarAgua(fecha, deltaMl);
    return { previo, nuevo: mapa?.[fecha] ?? 0, mapa };
  } finally {
    sumandoAhora = false;
  }
}

const recortadoPorTope = (sumado, pedido, nuevo) => sumado < pedido && nuevo >= MAX_AGUA_ML;

/** «Sumaste 200 ml (tope de 10 L)»: la cantidad real; con la etiqueta del tope si se recortó. */
export function textoAguaSumada(sumado, pedido, nuevo) {
  const base = `Sumaste ${formatearCantidadAgua(sumado)}`;
  return recortadoPorTope(sumado, pedido, nuevo) ? `${base} (tope de ${formatearCantidadAgua(MAX_AGUA_ML)})` : base;
}

/** Lo mismo para el lector de pantalla: «Sumaste 200 mililitros de agua, tope de 10 litros». */
export function anuncioAguaSumada(sumado, pedido, nuevo) {
  const leido = formatearCantidadAgua(sumado).replace(/ ml$/, ' mililitros').replace(/ L$/, ' litros');
  const tope = recortadoPorTope(sumado, pedido, nuevo) ? ', tope de 10 litros' : '';
  return `Sumaste ${leido} de agua${tope}`;
}

// Spec 304 (CA-3): `sinAvisoFlotante` lo usa la hoja «Registrar», que ya muestra su franja con «Deshacer».
export function useSumarVaso(fechaHoy, onAguaSumada, { sinAvisoFlotante = false } = {}) {
  const [guardando, setGuardando] = useState(false);

  /**
   * Spec 197: deshace una suma, una sola vez (aviso de App u hoja Registrar), con la fecha de esa suma.
   * Lanza si el candado está ocupado o falla la escritura, para que quien llama avise y no se diga «Quitaste».
   */
  const crearDeshacer = (fecha, ml) => {
    let hecho = false;
    let idAviso = null;
    const deshacer = async () => {
      if (hecho) return false;
      const r = await sumarAguaConCandado(fecha, -ml);
      if (!r) throw new Error('Otro guardado de agua está en curso.');
      hecho = true;
      onAguaSumada?.(r.nuevo);
      // Desde la hoja, el aviso de App deja de ofrecerlo (no diría «Quitaste» sin quitar nada).
      if (idAviso !== null) confirmarPendiente(idAviso);
      return true;
    };
    deshacer.fijarAviso = (id) => {
      idAviso = id;
    };
    return deshacer;
  };

  /** Suma `ml` (positivo). Devuelve `{ ok, sumado, nuevo, texto, deshacer? }`. */
  const sumar = async (ml) => {
    if (sumandoAhora) return { ok: false };
    setGuardando(true);
    try {
      const r = await sumarAguaConCandado(fechaHoy, ml);
      if (!r) return { ok: false };
      const sumado = Math.max(0, r.nuevo - r.previo);
      onAguaSumada?.(r.nuevo);
      if (sumado === 0) {
        // Ya estaba en el tope: un solo mensaje, sin «Sumaste 0 ml» ni háptico de éxito.
        const texto = 'Ya llegaste al tope de 10 L';
        mostrarConfirmacion(texto);
        anunciar('Ya llegaste al tope de 10 litros de agua');
        return { ok: true, sumado, nuevo: r.nuevo, texto };
      }
      const texto = textoAguaSumada(sumado, ml, r.nuevo);
      vibrarExito();
      // Spec 197 (CA-2): «Sumaste 250 ml · Deshacer» en lugar de «Agua sumada».
      const deshacer = crearDeshacer(fechaHoy, sumado);
      if (!sinAvisoFlotante) {
        deshacer.fijarAviso(
          ofrecerDeshacer({ texto, textoDeshecho: `Quitaste ${formatearCantidadAgua(sumado)}`, onDeshacer: deshacer })
        );
      }
      anunciar(anuncioAguaSumada(sumado, ml, r.nuevo));
      return { ok: true, sumado, nuevo: r.nuevo, texto, deshacer };
    } catch {
      vibrarError();
      reproducirSonido('error');
      anunciarError('No se pudo guardar el agua');
      mostrarAlerta('No se pudo guardar el agua', 'Inténtalo de nuevo en un momento.');
      return { ok: false };
    } finally {
      setGuardando(false);
    }
  };

  /** Un vaso de 250 ml. Devuelve `true` si sumó. */
  const sumarVaso = async () => (await sumar(ML_VASO)).ok;

  return { sumarVaso, sumar, guardando };
}
