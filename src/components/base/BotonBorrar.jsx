/**
 * Botón «Borrar» de un toque (Spec 094). Sustituye a las cápsulas de mantener pulsado 1 s.
 * Texto visible «Borrar» con icono `trash-2`; el nombre accesible dice qué se borra («Borrar Press de banca»).
 * Vibra y suena al tocar (como hacía la cápsula al completarse); el «Deshacer» lo ofrece quien borra.
 */
import React, { useRef } from 'react';
import { StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Text } from './Texto';
import Pulsable from './Pulsable';
import { TOKENS } from '../../theme/tokens';
import { vibrarConfirmacionBorrado } from '../../services/haptics';
import { reproducirSonido } from '../../services/sonidos';

export default function BotonBorrar({ que, onBorrar, disabled = false, ancho = false, style }) {
  const nombre = String(que ?? '').trim();
  // Candado ante doble toque: un segundo toque mientras dura el borrado no vuelve a borrar
  // (si no, el segundo «Deshacer» confirmaría el primero y borraría sus fotos).
  const ocupadoRef = useRef(false);
  const alTocar = async () => {
    if (disabled || ocupadoRef.current || typeof onBorrar !== 'function') return;
    ocupadoRef.current = true;
    vibrarConfirmacionBorrado();
    reproducirSonido('borrado');
    try {
      await onBorrar();
    } catch {
      // cada vista muestra su propia alerta
    } finally {
      ocupadoRef.current = false;
    }
  };
  return (
    <Pulsable
      accessibilityRole="button"
      accessibilityLabel={nombre ? `Borrar ${nombre}` : 'Borrar'}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={alTocar}
      hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
      contenedorStyle={ancho ? styles.contenedorAncho : null}
      style={[styles.boton, ancho ? styles.botonAncho : null, style]}
    >
      <Feather name="trash-2" size={16} color={TOKENS.colors.danger} />
      <Text style={styles.texto} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
        Borrar
      </Text>
    </Pulsable>
  );
}

const styles = StyleSheet.create({
  boton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: TOKENS.spacing.xs,
    minHeight: TOKENS.touchTarget.minSize,
    minWidth: TOKENS.touchTarget.minSize,
    paddingHorizontal: TOKENS.spacing.ms,
    borderRadius: TOKENS.radii.md,
    backgroundColor: TOKENS.colors.dangerBg,
  },
  contenedorAncho: { flex: 1 },
  botonAncho: {
    height: TOKENS.touchTarget.ctaHeight,
    borderWidth: TOKENS.borders.width,
    borderColor: TOKENS.colors.danger,
  },
  // Spec 054: el texto en textPrimary; en danger sobre dangerBg no llega a AA.
  texto: { ...TOKENS.typography.callout, fontWeight: '700', color: TOKENS.colors.textPrimary },
});
