/**
 * Sumar un vaso de agua (250 ml) desde Inicio (Specs 076 y 078), con candado contra el doble toque,
 * háptico, confirmación, anuncio y aviso si falla. El candado es de módulo: la tarjeta «Siguiente acción»
 * y la hoja «+» no pueden sumar a la vez (sumarAgua lee y escribe).
 */
import { useState } from 'react';
import { sumarAgua } from '../services/storage';
import { vibrarError, vibrarExito } from '../services/haptics';
import { reproducirSonido } from '../services/sonidos';
import { anunciar, anunciarError } from './accesibilidad';
import { mostrarAlerta } from './alertUtils';
import { mostrarConfirmacion } from './confirmacionGuardado';

export const ML_VASO = 250;
let sumandoAhora = false;

export function useSumarVaso(fechaHoy, onAguaSumada) {
  const [guardando, setGuardando] = useState(false);

  /** Devuelve `true` si sumó. */
  const sumarVaso = async () => {
    if (sumandoAhora) return false;
    sumandoAhora = true;
    setGuardando(true);
    try {
      const mapa = await sumarAgua(fechaHoy, ML_VASO);
      onAguaSumada?.(mapa?.[fechaHoy] ?? 0);
      vibrarExito();
      mostrarConfirmacion('Agua sumada');
      anunciar('Sumaste 250 mililitros de agua');
      return true;
    } catch {
      vibrarError();
      reproducirSonido('error');
      anunciarError('No se pudo guardar el agua');
      mostrarAlerta('No se pudo guardar el agua', 'Inténtalo de nuevo en un momento.');
      return false;
    } finally {
      sumandoAhora = false;
      setGuardando(false);
    }
  };

  return { sumarVaso, guardando };
}
