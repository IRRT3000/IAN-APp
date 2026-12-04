/**
 * Spec 286: bloque sin fondo ni borde. Encabezado opcional (`EncabezadoSeccion`) y su contenido debajo.
 * Se separa de lo anterior con `layout.sectionGap`, salvo `primera`.
 */
import React from 'react';
import { View } from 'react-native';
import EncabezadoSeccion from './EncabezadoSeccion';
import { TOKENS } from '../../theme/tokens';

export default function Seccion({ titulo, etiquetaAccesible, accion, primera = false, children, style, testID, onLayout }) {
  return (
    <View testID={testID} onLayout={onLayout} style={[{ marginTop: primera ? 0 : TOKENS.layout.sectionGap }, style]}>
      {titulo ? <EncabezadoSeccion etiqueta={titulo} etiquetaAccesible={etiquetaAccesible} accion={accion} /> : null}
      {children}
    </View>
  );
}
