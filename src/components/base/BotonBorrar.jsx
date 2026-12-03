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
import { MARGEN_TOQUE_FANTASMA_MS, guardasActivas } from '../../utils/guardaToqueFantasma';

// Spec 131: un doble toque físico no borra dos filas. Tras borrar, la lista se recoloca y el segundo toque caía en la
// fila de debajo (otro BotonBorrar, con su propio candado). Se compara la hora del toque que trae el evento
// (`nativeEvent.timestamp` en nativo, `timeStamp` en la web): dos toques a menos del margen son un doble toque.
export const MARGEN_DOBLE_TOQUE_MS = MARGEN_TOQUE_FANTASMA_MS;
let ultimoToqueBorrado = null;

const horaDelToque = (evento) => {
  const t = evento?.nativeEvent?.timestamp ?? evento?.timeStamp;
  return typeof t === 'number' && Number.isFinite(t) && t > 0 ? t : null;
};

/** ¿Es este toque la segunda mitad de un doble toque sobre cualquier «Borrar»? Lo apunta si no lo es. */
export const esDobleToqueBorrado = (evento) => {
  const t = horaDelToque(evento);
  if (t === null || !guardasActivas()) return false;
  if (ultimoToqueBorrado !== null && t >= ultimoToqueBorrado && t - ultimoToqueBorrado < MARGEN_DOBLE_TOQUE_MS) {
    return true;
  }
  ultimoToqueBorrado = t;
  return false;
};

export const __reiniciarDobleToqueParaTests = () => {
  ultimoToqueBorrado = null;
};

// Spec 298 (CA-2): `soloIcono` pinta solo la papelera, sin caja ni texto (filas de lista).
export default function BotonBorrar({ que, onBorrar, disabled = false, ancho = false, soloIcono = false, style }) {
  const nombre = String(que ?? '').trim();
  // Candado ante doble toque: un segundo toque mientras dura el borrado no vuelve a borrar
  // (si no, el segundo «Deshacer» confirmaría el primero y borraría sus fotos).
  const ocupadoRef = useRef(false);
  const alTocar = async (evento) => {
    if (disabled || ocupadoRef.current || typeof onBorrar !== 'function') return;
    if (esDobleToqueBorrado(evento)) return;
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
      style={
        soloIcono
          ? ({ pressed }) => [styles.botonSoloIcono, pressed ? styles.soloIconoPulsado : null, style]
          : [styles.boton, ancho ? styles.botonAncho : null, style]
      }
    >
      <Feather
        name="trash-2"
        size={16}
        color={soloIcono ? TOKENS.colors.textSecondary : disabled ? TOKENS.colors.textMuted : TOKENS.colors.danger}
      />
      {soloIcono ? null : (
        <Text style={[styles.texto, disabled ? styles.textoDesactivado : null]} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
          Borrar
        </Text>
      )}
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
  },
  botonSoloIcono: {
    alignItems: 'center',
    justifyContent: 'center',
    width: TOKENS.touchTarget.minSize,
    height: TOKENS.touchTarget.minSize,
    paddingHorizontal: 0,
    borderRadius: TOKENS.radii.md,
  },
  soloIconoPulsado: { backgroundColor: TOKENS.colors.surfaceInteractive },
  contenedorAncho: { flex: 1 },
  botonAncho: { height: TOKENS.touchTarget.ctaHeight },
  // Spec 295 (CA-7): botón de texto sin fondo; `danger` sobre las superficies llega a AA (antes, Spec 054, iba
  // en textPrimary porque `danger` sobre `dangerBg` no llegaba). Desactivado, en textMuted para que se distinga.
  texto: { ...TOKENS.typography.callout, fontWeight: '700', color: TOKENS.colors.danger },
  textoDesactivado: { color: TOKENS.colors.textMuted },
});
