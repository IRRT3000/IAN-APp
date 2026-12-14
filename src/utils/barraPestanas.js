/**
 * Altura total de la barra de pestañas anclada, incluido el relleno seguro inferior.
 * Única fórmula para la barra y para lo que se coloca encima de ella (p. ej. el botón fijo de Estudio).
 */
import { Platform, useWindowDimensions } from 'react-native';
import { TOKENS } from '../theme/tokens';
import { anchoTextoEstimado, escalaCompacta } from './anchoTexto';

const P = TOKENS.maqueta.pestanas;
const AREAS_POR_VISTA = { tracker: 'entrenos', nutricion: 'nutricion', fisico: 'fisico', estudio: 'estudio' };
export const areaDeVista = (vista) => AREAS_POR_VISTA[vista] ?? 'inicio';

export const ESTILO_ETIQUETA_TAB = {
  fontSize: TOKENS.maqueta.tipografia.pestana,
  lineHeight: P.interlineadoEtiqueta,
  fontWeight: '600',
  letterSpacing: 0,
};
export const ALTO_INDICADOR_PESTANA = P.icono + P.rellenoIndicador * 2;
export const RELLENO_HORIZONTAL_PESTANAS = P.rellenoHorizontal * 2;

/**
 * Spec 269 (CA-9): en la web con la ventana de menos de 500 px de alto (horizontal en el teléfono),
 * las pestañas y las barras fijas se compactan. En nativo, nunca.
 */
export const ALTO_VENTANA_BAJA = 500;
export const esVentanaBaja = ({ alto, web = Platform.OS === 'web' } = {}) =>
  Boolean(web) && Number(alto) > 0 && Number(alto) < ALTO_VENTANA_BAJA;
export const useVentanaBaja = () => esVentanaBaja({ alto: useWindowDimensions().height });

export const rellenoInferiorPestanas = (insetsBottom = 0, baja = false) =>
  Math.max(Number(insetsBottom) || 0, baja ? TOKENS.spacing.sm : P.rellenoInferior);

export const altoBarraPestanas = (insetsBottom = 0, baja = false) =>
  P.bordeSuperior + rellenoInferiorPestanas(insetsBottom, baja) + (baja
    ? TOKENS.touchTarget.minSize
    : P.rellenoSuperior + ALTO_INDICADOR_PESTANA + P.margenIndicador + ESTILO_ETIQUETA_TAB.lineHeight);

/** Spec 269 (CA-9): padding vertical de una barra de acción fija (Estudio e Inicio). */
export const paddingBarraAccion = (baja = false) => (baja ? TOKENS.spacing.xs : TOKENS.spacing.md);

/**
 * Spec 093: alto de una barra de acción fija encima de la barra de pestañas (Inicio y Estudio):
 * botón grande más su padding vertical, sin contar el borde superior de 1 px.
 */
export const ALTO_BARRA_ACCION_FIJA = TOKENS.touchTarget.ctaHeight + TOKENS.spacing.md * 2;

/**
 * Spec 105c: en la web, el contenedor que desplaza una pestaña lleva `scroll-padding-bottom` igual a lo que
 * queda fijo abajo (pestañas y barra de acción), para que al moverse con Tab el navegador deje el elemento
 * enfocado por encima de esas barras. En nativo no hace nada.
 */
export const estiloScrollFocoWeb = (altoFijoAbajo) =>
  Platform.OS === 'web' ? { scrollPaddingBottom: Math.max(0, Number(altoFijoAbajo) || 0) } : null;

/** Spec 110: ancho máximo de la app (`contenedorPrincipal` de App.js); en una ventana más ancha, la barra no pasa de aquí. */
export const ANCHO_MAX_APP = TOKENS.layout.anchoMaxApp;

/**
 * Spec 110 (RF-1, I2): `true` si alguna etiqueta no cabe en una línea dentro de su pestaña; entonces todas
 * las pestañas van solo con icono. La escala tiene el tope de la etiqueta (`compacta`). Sin ancho, `false`.
 * @param {{ anchoVentana: number, escala?: number, etiquetas: string[], rellenoHorizontal?: number }} args
 */
export function pestanasSoloIcono({ anchoVentana, escala = 1, etiquetas, rellenoHorizontal = RELLENO_HORIZONTAL_PESTANAS } = {}) {
  const lista = Array.isArray(etiquetas) ? etiquetas : [];
  const ancho = Math.min(Number(anchoVentana), ANCHO_MAX_APP);
  if (lista.length === 0 || !Number.isFinite(ancho) || ancho <= 0) return false;
  const disponible = (ancho - rellenoHorizontal) / lista.length;
  const e = escalaCompacta(escala);
  return lista.some(
    (t) =>
      anchoTextoEstimado(t, { fontSize: ESTILO_ETIQUETA_TAB.fontSize, letterSpacing: ESTILO_ETIQUETA_TAB.letterSpacing, escala: e }) >
      disponible
  );
}

/**
 * Spec 243: la mayor escala (de `compacta` a 1, en pasos de 0,05) con la que caben todas las etiquetas.
 * La barra siempre pinta el nombre con este tope; si ni con 1 caben, 1.
 */
export function escalaEtiquetaPestanas({ anchoVentana, escala = 1, etiquetas, rellenoHorizontal } = {}) {
  let e = escalaCompacta(escala);
  while (e > 1 && pestanasSoloIcono({ anchoVentana, escala: e, etiquetas, rellenoHorizontal })) e = Math.max(1, Math.round((e - 0.05) * 100) / 100);
  return e;
}

/** Ancho del indicador de la maqueta, acotado al espacio dentro de la pestaña. */
export const anchoIndicadorPestana = (anchoPestana) => {
  const a = Number(anchoPestana);
  return Number.isFinite(a) ? Math.max(0, Math.min(P.anchoIndicador, a - TOKENS.spacing.xs)) : P.anchoIndicador;
};
