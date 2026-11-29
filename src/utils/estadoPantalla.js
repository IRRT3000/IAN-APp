/**
 * Preferencias de «Pantalla» en memoria (Spec 103): tamaño de texto y «Quitar animaciones».
 * Almacén de módulo con useSyncExternalStore (mismo patrón que `utils/movimiento.jsx`): funciona sin
 * proveedor, también dentro de los Modal y en tests que montan un componente suelto.
 * Lo guardado lo carga `services/preferenciasPantalla.js` al arrancar y tras restaurar un respaldo.
 */
import { useSyncExternalStore } from 'react';

export const TAMANOS_TEXTO = ['normal', 'grande', 'muy_grande'];
export const FACTORES_TEXTO = { normal: 1, grande: 1.15, muy_grande: 1.3 };

const ESTADO_INICIAL = { tamanoTexto: 'normal', quitarAnimaciones: false };

let estado = ESTADO_INICIAL;
const oyentes = new Set();

/** Cualquier valor fuera de la lista cerrada es «normal». */
export const sanearTamanoTexto = (valor) => (TAMANOS_TEXTO.includes(valor) ? valor : 'normal');

const fijar = (cambios) => {
  const siguiente = { ...estado, ...cambios };
  if (siguiente.tamanoTexto === estado.tamanoTexto && siguiente.quitarAnimaciones === estado.quitarAnimaciones) return;
  estado = siguiente;
  oyentes.forEach((fn) => fn());
};

export const obtenerEstadoPantalla = () => estado;
export const fijarTamanoTexto = (valor) => fijar({ tamanoTexto: sanearTamanoTexto(valor) });
export const fijarQuitarAnimaciones = (valor) => fijar({ quitarAnimaciones: valor === true });

export const suscribirPantalla = (fn) => {
  oyentes.add(fn);
  return () => oyentes.delete(fn);
};

const leerFactor = () => FACTORES_TEXTO[estado.tamanoTexto] ?? 1;
const leerQuitar = () => estado.quitarAnimaciones;
const leerTamano = () => estado.tamanoTexto;

/** Factor de la app (1; 1,15; 1,3), reactivo. */
export const useFactorTexto = () => useSyncExternalStore(suscribirPantalla, leerFactor, leerFactor);
/** Tamaño elegido ('normal' | 'grande' | 'muy_grande'), reactivo. */
export const useTamanoTexto = () => useSyncExternalStore(suscribirPantalla, leerTamano, leerTamano);
/** «Quitar animaciones» de la app (no incluye la preferencia del sistema), reactivo. */
export const useQuitarAnimaciones = () => useSyncExternalStore(suscribirPantalla, leerQuitar, leerQuitar);

/** Solo para pruebas. Conserva los oyentes montados y les avisa si el estado cambia. */
export const __reiniciarPantallaParaTests = () => fijar(ESTADO_INICIAL);
