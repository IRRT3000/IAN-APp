/**
 * Menú «…» de un registro de Entrenos (Spec 152, CA-3): Editar y Borrar dejan de estar siempre a la vista.
 * El botón «…» abre, en la misma tarjeta, una fila con «Editar» y el `BotonBorrar` de siempre (un toque, háptico,
 * sonido y el «Deshacer» que ofrece quien borra). Se devuelve un fragmento: va dentro de la fila de acciones
 * (con `flexWrap`) y la fila abierta ocupa el ancho completo, debajo.
 * Accesibilidad: rol botón, «Más opciones de {nombre}» y `aria-expanded` (no `accessibilityState`, que la web ignora).
 */
import React, { useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Text } from '../base/Texto';
import BotonBorrar from '../base/BotonBorrar';
import { TOKENS } from '../../theme/tokens';

const C = TOKENS.colors;
const T = TOKENS.typography;

export default function MenuOpcionesRegistro({ nombre, item, onEditar, onBorrar }) {
  const [abierto, setAbierto] = useState(false);
  const nombreVisible = String(nombre ?? '').trim();
  const puedeEditar = typeof onEditar === 'function';
  return (
    <>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={nombreVisible ? `Más opciones de ${nombreVisible}` : 'Más opciones'}
        aria-expanded={abierto}
        style={[styles.botonMas, abierto ? styles.botonMasAbierto : null]}
        activeOpacity={0.7}
        onPress={() => setAbierto((prev) => !prev)}
      >
        <Feather name="more-horizontal" size={18} color={C.textPrimary} />
      </TouchableOpacity>
      {abierto ? (
        <View style={styles.filaOpciones}>
          {puedeEditar ? (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`Editar ${nombreVisible}`}
              style={styles.botonEditar}
              activeOpacity={0.7}
              onPress={() => {
                setAbierto(false);
                onEditar(item);
              }}
            >
              <Feather name="edit-2" size={14} color={C.textPrimary} style={styles.iconoEditar} />
              <Text style={styles.textoEditar} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
                Editar
              </Text>
            </TouchableOpacity>
          ) : null}
          <View style={styles.espaciador} />
          <BotonBorrar que={nombreVisible || 'ejercicio'} onBorrar={() => onBorrar?.(item)} />
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  botonMas: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: TOKENS.touchTarget.minSize,
    minWidth: TOKENS.touchTarget.minSize,
    borderRadius: TOKENS.radii.md,
    backgroundColor: C.surfaceElevated,
    borderWidth: TOKENS.borders.width,
    borderColor: C.borderStrong,
  },
  botonMasAbierto: { borderColor: C.textSecondary },
  filaOpciones: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: TOKENS.spacing.sm,
  },
  botonEditar: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: TOKENS.touchTarget.minSize,
    paddingHorizontal: TOKENS.spacing.ms,
    borderRadius: TOKENS.radii.md,
    backgroundColor: C.surfaceElevated,
    borderWidth: TOKENS.borders.width,
    borderColor: C.borderStrong,
  },
  iconoEditar: { marginRight: TOKENS.spacing.sm },
  textoEditar: { ...T.callout, fontWeight: '600', color: C.textPrimary },
  espaciador: { flexGrow: 1 },
});
