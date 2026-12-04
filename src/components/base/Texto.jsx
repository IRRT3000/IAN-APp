/**
 * Text y TextInput con tope de escala de letra (Spec 023, RF-4).
 *
 * La app respeta el tamaño de letra que el usuario elige en su teléfono, con un tope de
 * TOKENS.escalaTexto.max (1.4×) para que el diseño no se rompa. React 19 ignora defaultProps en
 * componentes función, así que el tope se aplica con estos envoltorios. Se exportan con los MISMOS
 * nombres que react-native para que los archivos solo cambien su import, no su JSX.
 * Un componente puede pasar su propio maxFontSizeMultiplier (p. ej. TOKENS.escalaTexto.compacta).
 * En React 19 `ref` llega como prop y se reenvía con el resto.
 *
 * Spec 103: también aplican el tamaño de texto de Configuración (`useFactorTexto`) con `escalarEstilo`,
 * sin pasar nunca del tope del texto. Con «Normal» el estilo llega intacto (mismo objeto).
 *
 * Spec 169: con las fuentes cargadas, elige la familia con el estilo SIN escalar (≥ 20 px → Barlow
 * Condensed; menor → Inter Tight; el peso elige la variante) y quita `fontWeight`. Un `fontFamily`
 * propio se respeta, y un estilo sin tamaño ni peso (texto anidado) hereda la del padre.
 *
 * Spec 307 (CA-2): en Android la estrategia de corte por defecto («highQuality») mide la línea con
 * la fuente propia de forma distinta a como la dibuja y recorta el final («650 / 207», «Sesiones de
 * ho»). Por eso, solo en Android y si el componente no elige otra, `textBreakStrategy="simple"`.
 * La web y iOS no reciben la prop.
 */
import React, { useMemo } from 'react';
import { Platform, StyleSheet, Text as TextNativo, TextInput as TextInputNativo } from 'react-native';
import { useFactorTexto } from '../../utils/estadoPantalla';
import { escalarEstilo } from '../../utils/escalaTexto';
import { familiaPara, fuentesListas } from '../../theme/fuentes';

export const conFamilia = (style) => {
  if (!fuentesListas()) return style;
  const plano = StyleSheet.flatten(style);
  if (!plano || plano.fontFamily || (plano.fontSize == null && plano.fontWeight == null)) return style;
  const conFuente = { ...plano, fontFamily: familiaPara(plano.fontSize, plano.fontWeight) };
  delete conFuente.fontWeight;
  return conFuente;
};

const useEstiloEscalado = (style, maxFontSizeMultiplier) => {
  const factor = useFactorTexto();
  return useMemo(
    () => escalarEstilo(conFamilia(style), factor, maxFontSizeMultiplier),
    [style, factor, maxFontSizeMultiplier]
  );
};

const CORTE_ANDROID = { textBreakStrategy: 'simple' };

export function Text(props) {
  const escalado = useEstiloEscalado(props.style, props.maxFontSizeMultiplier);
  return <TextNativo {...(Platform.OS === 'android' ? CORTE_ANDROID : null)} {...props} style={escalado.style} maxFontSizeMultiplier={escalado.maxFontSizeMultiplier} />;
}

export function TextInput(props) {
  const escalado = useEstiloEscalado(props.style, props.maxFontSizeMultiplier);
  return <TextInputNativo {...props} style={escalado.style} maxFontSizeMultiplier={escalado.maxFontSizeMultiplier} />;
}
