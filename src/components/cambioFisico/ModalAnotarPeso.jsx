/**
 * Anotar el peso sin fotos ni IA (Spec 047, RF-2). Reutiliza el patrón de modal con teclado de la Spec 029.
 */
import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import ModalAccesible from '../ModalAccesible';
import { Boton, Chip, Text, TextInput } from '../base';
import { TOKENS } from '../../theme/tokens';
import { useSafeInsets } from '../../utils/useSafeInsets';
import { MOMENTOS_DIA, obtenerEstadoHoraInicial } from './base';
import { etiquetaMomento } from '../../utils/textosMomento';
import { useConfirmarDescarte } from '../../utils/useConfirmarDescarte';
import { etiquetaFecha, fechaCortaDiaMes, fechaEncabezado } from '../../utils/etiquetasFecha';
import { sumarDias } from '../../utils/tendenciaPeso';
import { PESO_MIN_KG, PESO_MAX_KG, entradaConUnidad, numeroEstricto, traeUnidad } from '../../utils/entradaNumerica';
import { esToqueDemasiadoPronto } from '../../utils/guardaToqueFantasma';
// Spec 308 (CA-7b): «mar 8 dic» en el chip, para que se lea completo; el nombre accesible es la fecha larga.
const diaCorto = (dia) => `${etiquetaFecha(dia, { conAnio: false }).slice(0, 3)} ${fechaCortaDiaMes(dia)}`;

export { PESO_MIN_KG, PESO_MAX_KG };

/** Spec 106 (RF-1): lo que no es un número positivo simple da este error y no se guarda. */
export const MENSAJE_PESO_FORMATO = 'Escribe el peso con números, por ejemplo 72,5.';
export const MENSAJE_PESO_RANGO = `El peso debe estar entre ${PESO_MIN_KG} y ${PESO_MAX_KG} kg.`;

/**
 * «74,5» o «74.5» → 74.5 (un decimal). null si no es un número positivo simple («-80», «8a», «1e2», «,»);
 * el rango lo decide `pesoValido`.
 */
export function parsearPeso(texto) {
  const n = numeroEstricto(texto);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n * 10) / 10;
}

export const pesoValido = (kg) => kg !== null && kg >= PESO_MIN_KG && kg <= PESO_MAX_KG;

const aTexto = (kg) => (Number(kg) > 0 ? String(Math.round(Number(kg) * 10) / 10).replace('.', ',') : '');

export default function ModalAnotarPeso({ visible, pesoInicial, onCerrar, onGuardar, fecha, fechaHoy }) {
  const insets = useSafeInsets();
  const [texto, setTexto] = useState(aTexto(pesoInicial));
  // Spec 168: el día se elige aquí («Hoy / Ayer / Otro día», con los 14 días anteriores); parte de `fecha`.
  const hoy = fechaHoy || fecha;
  const ayer = hoy ? sumarDias(hoy, -1) : null;
  const [fechaElegida, setFechaElegida] = useState(fecha || hoy);
  const [modoDia, setModoDia] = useState(() =>
    !fecha || fecha === hoy ? 'hoy' : fecha === ayer ? 'ayer' : 'otro'
  );
  const diasAnteriores = hoy ? Array.from({ length: 14 }, (_, i) => sumarDias(hoy, -(i + 1))) : [];
  const elegirModoDia = (modo) => {
    setModoDia(modo);
    if (modo === 'hoy') setFechaElegida(hoy);
    else if (modo === 'ayer') setFechaElegida(ayer);
    else if (fechaElegida === hoy || fechaElegida === ayer) setFechaElegida(sumarDias(hoy, -2));
  };
  // Spec 098: en un día pasado no hay hora real, así que se parte de «En ayunas».
  const esDiaPasado = Boolean(fecha && fechaHoy && fecha !== fechaHoy);
  const [momento, setMomento] = useState(() =>
    esDiaPasado ? 'En ayunas' : obtenerEstadoHoraInicial().momentoDia
  );
  // Spec 096 (M1): se compara con el peso y el momento con los que se abrió (el de la Spec 098 incluido).
  const [inicial] = useState(() => ({ texto, momento, fecha: fechaElegida }));
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const guardandoRef = useRef(false);
  // Spec 131: un toque que llega justo al abrir la hoja (p. ej. el segundo de «+» → «Peso») no la confirma.
  const abiertaEnRef = useRef(null);
  useEffect(() => {
    abiertaEnRef.current = visible ? Date.now() : null;
  }, [visible]);
  const hayCambios = texto.trim() !== inicial.texto || momento !== inicial.momento || fechaElegida !== inicial.fecha;
  const pedirCierre = useConfirmarDescarte({ hayCambios, onCerrar });

  const guardar = async () => {
    if (guardandoRef.current || esToqueDemasiadoPronto(abiertaEnRef.current)) return;
    const kg = parsearPeso(texto);
    if (kg === null) {
      setError(MENSAJE_PESO_FORMATO);
      return;
    }
    if (!pesoValido(kg)) {
      setError(MENSAJE_PESO_RANGO);
      return;
    }
    guardandoRef.current = true;
    setGuardando(true);
    try {
      await onGuardar?.(kg, momento, fechaElegida);
    } finally {
      guardandoRef.current = false;
      setGuardando(false);
    }
  };

  return (
    <ModalAccesible visible={visible} transparent animationType="fade" onRequestClose={pedirCierre}>
      {/* Spec 029: sin insets.bottom como padding (en edge-to-edge puede incluir el teclado). */}
      <View style={[styles.fondo, { paddingTop: insets.top + TOKENS.spacing.md }]}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.teclado}>
          <View style={styles.tarjeta}>
            <Text style={styles.titulo} accessibilityRole="header" aria-level={2}>
              Anotar peso
            </Text>
            <Text style={styles.ayuda}>Sin fotos ni IA. Se suma a tu gráfica de peso.</Text>
            <Text style={styles.etiqueta}>Día</Text>
            <View style={styles.filaChips} accessibilityRole="radiogroup" accessibilityLabel="Día del peso">
              {[
                ['hoy', 'Hoy'],
                ['ayer', 'Ayer'],
                ['otro', 'Otro día'],
              ].map(([modo, etiqueta]) => (
                <Chip key={modo} etiqueta={etiqueta} seleccionado={modoDia === modo} onPress={() => elegirModoDia(modo)} />
              ))}
            </View>
            {modoDia === 'otro' ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.scrollDias}
              >
                <View style={styles.filaDias} accessibilityRole="radiogroup" accessibilityLabel="Elegir día">
                  {diasAnteriores.map((dia) => (
                    <Chip
                      key={dia}
                      etiqueta={diaCorto(dia)}
                      etiquetaAccesible={fechaEncabezado(dia, hoy)}
                      seleccionado={fechaElegida === dia}
                      onPress={() => setFechaElegida(dia)}
                    />
                  ))}
                </View>
              </ScrollView>
            ) : null}

            <View style={styles.filaPeso}>
              <TextInput
                accessibilityLabel="Peso en kilogramos"
                style={[styles.campoPeso, error ? styles.campoError : null]}
                keyboardType="decimal-pad"
                value={texto}
                onChangeText={(t) => {
                  // Spec 159: «72.5kg» o «72,5 kg» pegado o dictado se entiende entero; si no se entiende, el campo
                  // se queda como estaba y avisa con el error de formato.
                  if (traeUnidad(t)) {
                    const interpretado = entradaConUnidad(t, 'peso', { decimales: 1 });
                    if (interpretado === null) {
                      setError(MENSAJE_PESO_FORMATO);
                      return;
                    }
                    setTexto(interpretado);
                    setError('');
                    return;
                  }
                  // Spec 106 (RF-1): se conserva lo tecleado; el formato se valida al guardar.
                  setTexto(t);
                  setError('');
                }}
                selectTextOnFocus
                maxLength={10}
                placeholder="Ej. 72,5"
                placeholderTextColor={TOKENS.colors.textMuted}
              />
              <Text style={styles.unidad}>kg</Text>
            </View>
            {error ? (
              <Text style={styles.textoError} accessibilityLiveRegion="polite" accessibilityRole="alert">
                {error}
              </Text>
            ) : null}

            <Text style={styles.etiqueta}>Momento del día</Text>
            <View style={styles.filaChips} accessibilityRole="radiogroup" accessibilityLabel="Momento del día">
              {MOMENTOS_DIA.map((m) => (
                <Chip key={m} etiqueta={etiquetaMomento(m)} seleccionado={momento === m} onPress={() => setMomento(m)} />
              ))}
            </View>

            <View style={styles.filaAcciones}>
              <Boton variante="secundario" tamano="mediano" texto="Cancelar" onPress={pedirCierre} style={styles.accion} />
              <Boton
                variante="primario"
                tamano="mediano"
                icono="check"
                texto="Guardar"
                etiqueta="Guardar peso"
                deshabilitado={guardando}
                onPress={guardar}
                style={styles.accion}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </ModalAccesible>
  );
}

const C = TOKENS.colors;
const T = TOKENS.typography;

const styles = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: C.scrim, justifyContent: 'flex-end' },
  teclado: { flex: 1, justifyContent: 'flex-end' },
  tarjeta: {
    flexShrink: 1,
    backgroundColor: C.surfaceElevated,
    borderTopLeftRadius: TOKENS.radii.bar,
    borderTopRightRadius: TOKENS.radii.bar,
    borderWidth: TOKENS.borders.width,
    borderColor: C.borderDefault,
    // Spec 312 (CA-8h): el mismo sangrado lateral que las hojas de Nutrición e Inicio.
    paddingHorizontal: TOKENS.spacing.md,
    paddingTop: TOKENS.spacing.lg,
    paddingBottom: TOKENS.spacing.xl,
  },
  titulo: { ...T.tituloHoja, color: C.textPrimary },
  ayuda: { ...T.callout, color: C.textSecondary, marginTop: TOKENS.spacing.xs },
  filaPeso: { flexDirection: 'row', alignItems: 'baseline', marginTop: TOKENS.spacing.lg },
  campoPeso: {
    ...T.metricL,
    color: C.textPrimary,
    minWidth: 140,
    minHeight: 64,
    paddingHorizontal: TOKENS.spacing.md,
    borderRadius: TOKENS.radii.md,
    backgroundColor: C.surface,
    borderWidth: TOKENS.borders.width,
    borderColor: C.borderControl,
    textAlign: 'center',
  },
  campoError: { borderColor: C.danger },
  unidad: { ...T.headline, color: C.textSecondary, marginLeft: TOKENS.spacing.sm },
  textoError: { ...T.callout, color: C.danger, marginTop: TOKENS.spacing.sm },
  etiqueta: { ...T.label, color: C.textMuted, marginTop: TOKENS.spacing.lg, marginBottom: TOKENS.spacing.sm },
  filaChips: { flexDirection: 'row', flexWrap: 'wrap', gap: TOKENS.spacing.sm },
  scrollDias: { marginTop: TOKENS.spacing.sm, flexGrow: 0 },
  filaDias: { flexDirection: 'row', gap: TOKENS.spacing.sm },
  filaAcciones: { flexDirection: 'row', gap: TOKENS.spacing.sm, marginTop: TOKENS.spacing.lg },
  accion: { flex: 1 },
});
