/**
 * Hoja «Más opciones de la serie N» de la sesión en vivo (Spec 121, RF-2). Sustituye a la papelera de cada fila,
 * así que no suma botones: tipo de serie, esfuerzo (RPE, solo si está activado en Configuración), ayuda de
 * máquina (solo en peso corporal) y «Eliminar serie» (Spec 140: también con una sola fuera de edición, que la vacía).
 * Va sobre `ModalAccesible` SIN `cerrarConEscape`, como `HojaGlosario`: siempre se abre encima de la sesión en
 * vivo, y el Escape de RNW (keyup) cierra solo el modal de arriba; con el keydown propio, el mismo Escape abría
 * también el «Descartar» de debajo. El foco va al título y Atrás la cierra.
 * Cada cambio llama a `onCambiar(campos)`: `{ tipo }`, `{ rpe }` o `{ asistida }`; `null` quita el campo.
 */
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import ModalAccesible from '../ModalAccesible';
import { Boton, Chip, InterruptorFila, Pulsable, Text } from '../base';
import { TOKENS } from '../../theme/tokens';
import { useSafeInsets } from '../../utils/useSafeInsets';
import { formatearDecimal } from '../../utils/formatoNumero';
import { ETIQUETAS_TIPO, NOTAS_TIPO, RPE_VALORES, TIPOS_SERIE, esRpeValido, esTipoValido } from '../../utils/tipoSerie';

const C = TOKENS.colors;
const T = TOKENS.typography;
const OPCIONES_TIPO = ['normal', ...TIPOS_SERIE];

export default function HojaOpcionesSerie({
  visible,
  numero,
  serie,
  corporal = false,
  anotarRPE = false,
  puedeEliminar = false,
  onCambiar,
  onEliminar,
  onCerrar,
}) {
  const insets = useSafeInsets();
  const tipoActual = esTipoValido(serie?.tipo) ? serie.tipo : 'normal';
  const rpeActual = esRpeValido(serie?.rpe) ? serie.rpe : null;
  const asistida = corporal && serie?.asistida === true;
  const cambiar = (campos) => onCambiar?.(campos);

  return (
    <ModalAccesible visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onCerrar}>
      <View style={[styles.fondo, { paddingTop: insets.top + TOKENS.spacing.md, paddingBottom: insets.bottom + TOKENS.spacing.md }]}>
        <View style={styles.tarjeta} testID="hoja-opciones-serie">
          <Text style={styles.titulo} accessibilityRole="header" aria-level={2}>
            {`Serie ${numero}`}
          </Text>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.contenido} showsVerticalScrollIndicator={false}>
            <Text style={styles.etiqueta}>Tipo de serie</Text>
            <View accessibilityRole="radiogroup" accessibilityLabel="Tipo de serie" style={styles.grupoTipos}>
              {OPCIONES_TIPO.map((tipo) => {
                const elegido = tipoActual === tipo;
                return (
                  <Pulsable
                    key={tipo}
                    accessibilityRole="radio"
                    aria-checked={elegido}
                    accessibilityLabel={`${ETIQUETAS_TIPO[tipo]}, ${NOTAS_TIPO[tipo].toLowerCase()}`}
                    onPress={() => cambiar({ tipo: tipo === 'normal' ? null : tipo })}
                    style={[styles.opcionTipo, elegido ? styles.opcionElegida : null]}
                    testID={`tipo-serie-${tipo}`}
                  >
                    <View style={[styles.radio, elegido ? styles.radioElegido : null]}>
                      {elegido ? <View style={styles.radioPunto} /> : null}
                    </View>
                    <View style={styles.textosTipo}>
                      <Text style={styles.nombreTipo}>{ETIQUETAS_TIPO[tipo]}</Text>
                      <Text style={styles.notaTipo}>{NOTAS_TIPO[tipo]}</Text>
                    </View>
                  </Pulsable>
                );
              })}
            </View>

            {anotarRPE ? (
              <>
                <Text style={[styles.etiqueta, styles.etiquetaSeccion]}>Esfuerzo (RPE)</Text>
                <View accessibilityRole="radiogroup" accessibilityLabel="Esfuerzo (RPE)" style={styles.grupoRpe}>
                  <Chip
                    etiqueta="Sin RPE"
                    seleccionado={rpeActual === null}
                    onPress={() => cambiar({ rpe: null })}
                    style={styles.chipRpe}
                  />
                  {RPE_VALORES.map((valor) => (
                    <Chip
                      key={valor}
                      etiqueta={formatearDecimal(valor, { decimales: 1 })}
                      seleccionado={rpeActual === valor}
                      onPress={() => cambiar({ rpe: valor })}
                      style={styles.chipRpe}
                    />
                  ))}
                </View>
              </>
            ) : null}

            {corporal ? (
              <InterruptorFila
                icono="minus-circle"
                titulo="Ayuda de máquina (asistida)"
                descripcion="El peso que escribas se resta de tu cuerpo"
                valor={asistida}
                onCambiar={(v) => cambiar({ asistida: v ? true : null })}
                style={styles.filaAsistida}
                testID="interruptor-asistida"
              />
            ) : null}

            {puedeEliminar ? (
              <Boton
                variante="peligro"
                icono="trash-2"
                texto="Eliminar serie"
                etiqueta={`Eliminar serie ${numero}`}
                anchoCompleto
                onPress={onEliminar}
                style={styles.botonEliminar}
              />
            ) : null}
          </ScrollView>
          <Boton variante="secundario" texto="Listo" anchoCompleto onPress={onCerrar} style={styles.botonListo} />
        </View>
      </View>
    </ModalAccesible>
  );
}

const styles = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: C.scrim, justifyContent: 'flex-end', paddingHorizontal: TOKENS.spacing.md },
  tarjeta: {
    backgroundColor: C.surface,
    borderColor: C.borderDefault,
    borderWidth: TOKENS.borders.width,
    borderRadius: TOKENS.radii.lg,
    flexShrink: 1,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
    padding: TOKENS.spacing.md,
  },
  titulo: { ...T.tituloHoja, color: C.textPrimary, marginBottom: TOKENS.spacing.sm },
  scroll: { flexShrink: 1 },
  contenido: { paddingBottom: TOKENS.spacing.xs },
  etiqueta: { ...T.labelCategory, marginBottom: TOKENS.spacing.sm },
  etiquetaSeccion: { marginTop: TOKENS.spacing.md },
  grupoTipos: { gap: TOKENS.spacing.sm },
  opcionTipo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.ms,
    minHeight: TOKENS.touchTarget.minSize,
    paddingHorizontal: TOKENS.spacing.ms,
    paddingVertical: TOKENS.spacing.sm,
    borderRadius: TOKENS.radii.md,
    borderWidth: TOKENS.borders.width,
    borderColor: C.borderStrong,
    backgroundColor: C.surfaceElevated,
  },
  opcionElegida: { borderColor: C.accentWhite },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: C.borderControl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioElegido: { borderColor: C.accentWhite },
  radioPunto: { width: 10, height: 10, borderRadius: 5, backgroundColor: C.accentWhite },
  textosTipo: { flex: 1 },
  nombreTipo: { ...T.callout, fontWeight: '600', color: C.textPrimary },
  notaTipo: { ...T.caption, fontWeight: '400', color: C.textMuted, marginTop: 2 },
  grupoRpe: { flexDirection: 'row', flexWrap: 'wrap', gap: TOKENS.spacing.sm },
  chipRpe: { minWidth: TOKENS.touchTarget.minSize },
  filaAsistida: { marginTop: TOKENS.spacing.md },
  botonEliminar: { marginTop: TOKENS.spacing.md },
  botonListo: { marginTop: TOKENS.spacing.sm },
});
