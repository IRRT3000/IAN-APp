import React, { useEffect, useRef, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import ModalAccesible from './ModalAccesible';
import { Text, TextInput } from './base/Texto';
import { Esqueleto, Tocable } from './base';
import { Feather } from '@expo/vector-icons';
import { TOKENS } from '../theme/tokens';
import { useSafeInsets } from '../utils/useSafeInsets';
import {
  analizarComidaConGemini,
  LIMITE_DESCRIPCION_COMIDA,
} from '../services/gemini';
import { sanearValoresComida } from '../utils/validacionComida';
import { textoProgresoGemini } from '../utils/progresoGemini';
import { anunciar, anunciarError } from '../utils/accesibilidad';
import { vibrarExito, vibrarError } from '../services/haptics';
import { reproducirSonido } from '../services/sonidos';
import SelectorMomento from './nutricion/SelectorMomento';
import ListaIngredientes from './nutricion/ListaIngredientes';
import { aplicarCambioIngredientes, nombreUnidad } from '../utils/ingredientes';
import { momentoPorHora } from '../utils/momentoComida';
import { useConfirmarDescarte } from '../utils/useConfirmarDescarte';

export default function ModalAnalisisComida({
  visible,
  fotoUri,
  fotoBase64,
  // Spec 071: el momento se elige en la revisión; `tipoComida` queda como alias de la sugerencia.
  momentoSugerido,
  tipoComida,
  perfilUsuario = null,
  onCambiarFoto,
  onCerrar,
  onGuardar,
}) {
  const insets = useSafeInsets();
  const [estadoModal, setEstadoModal] = useState('preparacion'); // 'preparacion' | 'analizando' | 'revision'
  const [descripcionUsuario, setDescripcionUsuario] = useState('');
  const [textoProgreso, setTextoProgreso] = useState('');
  const [errorAnalisis, setErrorAnalisis] = useState('');
  // Spec 266 (CA-3): la foto no es comida; solo se ofrece cambiarla o cerrar.
  const [sinComida, setSinComida] = useState(false);

  // Campos editables del estado de revisión
  const [nombreEditado, setNombreEditado] = useState('');
  const [caloriasEditadas, setCaloriasEditadas] = useState('0');
  const [proteinasEditadas, setProteinasEditadas] = useState('0');
  const [carbohidratosEditados, setCarbohidratosEditados] = useState('0');
  const [grasasEditadas, setGrasasEditadas] = useState('0');
  const [detallesIA, setDetallesIA] = useState('');
  // Spec 084: ingredientes de la respuesta para ajustar los gramos (solo mientras el modal está abierto).
  const [ingredientes, setIngredientes] = useState([]);
  const [guardando, setGuardando] = useState(false);
  const sugerencia = momentoSugerido || tipoComida || momentoPorHora();
  const [momento, setMomento] = useState(sugerencia);

  // Spec 070: al cambiar de foto se borra el error del análisis de la foto anterior.
  const fotoPreviaRef = useRef(fotoUri);
  useEffect(() => {
    if (fotoPreviaRef.current === fotoUri) return;
    fotoPreviaRef.current = fotoUri;
    setErrorAnalisis('');
    setSinComida(false);
  }, [fotoUri]);

  // Spec 096: la foto sola no cuenta como cambio; el análisis, la revisión o una descripción sí.
  const hayCambios = estadoModal !== 'preparacion' || descripcionUsuario.trim() !== '';
  const pedirCierre = useConfirmarDescarte({ hayCambios, onCerrar });

  const ejecutarAnalisis = async () => {
    try {
      setEstadoModal('analizando');
      setErrorAnalisis('');
      setSinComida(false);
      setIngredientes([]);
      setTextoProgreso('Analizando la foto con Gemini…');

      const resultado = await analizarComidaConGemini(fotoBase64, sugerencia, {
        descripcionUsuario,
        perfilUsuario,
        onProgreso: (info) => {
          setTextoProgreso(
            textoProgresoGemini(info, `Analizando la foto con Gemini (intento ${info.indice} de ${info.total})…`)
          );
        },
      });

      const saneado = sanearValoresComida({
        nombre: resultado?.nombre || 'Comida analizada',
        calorias: resultado?.calorias,
        proteinas: resultado?.proteinas ?? resultado?.macros?.proteinas,
        carbohidratos: resultado?.carbohidratos ?? resultado?.macros?.carbohidratos,
        grasas: resultado?.grasas ?? resultado?.macros?.grasas,
        detalles: resultado?.detalles,
      });

      setNombreEditado(saneado.nombre);
      setCaloriasEditadas(String(saneado.calorias));
      setProteinasEditadas(String(saneado.proteinas));
      setCarbohidratosEditados(String(saneado.carbohidratos));
      setGrasasEditadas(String(saneado.grasas));
      setDetallesIA(saneado.detalles);
      setIngredientes(Array.isArray(resultado?.ingredientes) ? resultado.ingredientes : []);
      setEstadoModal('revision');
      anunciar(`Análisis listo: ${saneado.nombre}, ${saneado.calorias} kilocalorías`);
      vibrarExito();
      reproducirSonido('exito');
    } catch (error) {
      if (error?.status === 'FOTO_NO_VALIDA') setSinComida(true);
      vibrarError();
      reproducirSonido('error');
      const mensajeError =
        error?.message || 'No se pudo analizar la foto. Conservamos tus datos para reintentar.';
      setErrorAnalisis(mensajeError);
      anunciarError(mensajeError);
      setEstadoModal('preparacion'); // Preserva foto y descripción (Defensa 1)
    }
  };

  const cambiarIngredientes = (nueva, anterior) => {
    const totales = aplicarCambioIngredientes(
      { calorias: caloriasEditadas, proteinas: proteinasEditadas, carbohidratos: carbohidratosEditados, grasas: grasasEditadas },
      anterior,
      nueva
    );
    setIngredientes(nueva);
    setCaloriasEditadas(String(totales.calorias));
    setProteinasEditadas(String(totales.proteinas));
    setCarbohidratosEditados(String(totales.carbohidratos));
    setGrasasEditadas(String(totales.grasas));
    const cambiado = nueva.find((ing, i) => ing.gramos !== anterior[i]?.gramos);
    if (cambiado) anunciar(`${cambiado.nombre}: ${cambiado.gramos} ${nombreUnidad(cambiado)}. Total: ${totales.calorias} kilocalorías`);
  };

  const handleConfirmarGuardado = async () => {
    if (guardando) return;
    try {
      setGuardando(true);
      const comidaSaneada = sanearValoresComida({
        nombre: nombreEditado,
        nombreDefault: 'Comida analizada',
        calorias: caloriasEditadas,
        proteinas: proteinasEditadas,
        carbohidratos: carbohidratosEditados,
        grasas: grasasEditadas,
        detalles: detallesIA,
      });

      // Spec 253 (CA-3): también los ingredientes con sus gramos ajustados.
      await onGuardar?.({ ...comidaSaneada, tipo: momento, ingredientes });
    } finally {
      setGuardando(false);
    }
  };

  return (
    <ModalAccesible
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={pedirCierre}
    >
      <View style={styles.backdrop}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboardContainer}
        >
          <View
            style={[
              styles.tarjetaModal,
              {
                paddingTop: Math.max(16, insets.top),
                paddingBottom: Math.max(16, insets.bottom),
              },
            ]}
          >
            {/* Cabecera común fija */}
            <View style={styles.cabecera}>
              <View style={styles.columnaCabecera}>
                <Text accessibilityRole="header" aria-level={2} style={styles.tituloCabecera}>
                  {estadoModal === 'revision'
                    ? 'Revisa y guarda'
                    : 'Analizar comida'}
                </Text>
              </View>

              {estadoModal !== 'analizando' ? (
                <Tocable
                  accessibilityRole="button" accessibilityLabel="Cerrar análisis de comida"
                  style={styles.botonCerrar}
                  onPress={pedirCierre}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                >
                  <Feather name="x" size={20} color={TOKENS.colors.textSecondary} />
                </Tocable>
              ) : null}
            </View>

            {/* Cuerpo con ScrollView */}
            <ScrollView
              style={styles.scrollArea}
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* ESTADO 1: PREPARACIÓN */}
              {estadoModal === 'preparacion' ? (
                <View style={styles.bloqueEstado}>
                  {fotoUri ? (
                    <View style={styles.contenedorFoto}>
                      <Image source={{ uri: fotoUri }} style={styles.fotoPrevia} />
                      {typeof onCambiarFoto === 'function' ? (
                        <Tocable
                          accessibilityRole="button" accessibilityLabel="Cambiar foto"
                          style={styles.botonCambiarFoto}
                          onPress={onCambiarFoto}
                        >
                          <Feather name="camera" size={14} color={TOKENS.colors.textPrimary} />
                          <Text style={styles.textoCambiarFoto}>Cambiar foto</Text>
                        </Tocable>
                      ) : null}
                    </View>
                  ) : null}

                  <Text style={styles.etiquetaCampo}>
                    Detalles (opcional)
                  </Text>
                  <Text style={styles.textoAyudaCampo}>
                    La IA mira la foto y usa estos detalles para afinar cantidades e ingredientes que no se ven.
                  </Text>
                  <TextInput
                    accessibilityLabel="Detalles de la comida, opcional"
                    style={styles.inputMultiline}
                    placeholder="Ej.: 200 g de pollo, 1 taza de arroz, frito con 1 cucharada de aceite"
                    placeholderTextColor={TOKENS.colors.textMuted}
                    multiline
                    numberOfLines={3}
                    maxLength={LIMITE_DESCRIPCION_COMIDA}
                    value={descripcionUsuario}
                    onChangeText={setDescripcionUsuario}
                  />

                  {errorAnalisis ? (
                    <View
                      style={styles.bloqueError}
                      accessible
                      accessibilityRole="alert"
                      accessibilityLiveRegion="assertive"
                    >
                      <Feather
                        name="alert-circle"
                        size={14}
                        color={TOKENS.colors.danger}
                        style={{ marginRight: 6 }}
                      />
                      <Text style={styles.textoError}>{errorAnalisis}</Text>
                    </View>
                  ) : null}
                </View>
              ) : null}

              {/* ESTADO 2: ANALIZANDO */}
              {estadoModal === 'analizando' ? (
                <View style={styles.bloqueAnalizando}>
                  <Text style={styles.textoAnalizandoTitulo}>
                    Desglosando nutrientes
                  </Text>
                  <Text style={styles.textoAnalizandoProgreso}>{textoProgreso}</Text>
                  {/* Spec 162 (CA-2): la forma del resultado en lugar del spinner grande. */}
                  <View style={styles.esqueletoAnalizando}>
                    <Esqueleto forma="comida" testID="esqueleto-comida" />
                  </View>
                </View>
              ) : null}

              {/* ESTADO 3: REVISIÓN */}
              {estadoModal === 'revision' ? (
                <View style={styles.bloqueEstado}>
                  <View style={styles.filaMiniaturaNombre}>
                    {fotoUri ? (
                      <Image source={{ uri: fotoUri }} style={styles.fotoMiniatura} />
                    ) : null}
                    <View style={styles.columnaNombrePlato}>
                      <Text style={styles.etiquetaCampo}>Nombre del plato</Text>
                      <TextInput
                        accessibilityLabel="Nombre del plato"
                        style={styles.inputSimple}
                        value={nombreEditado}
                        onChangeText={setNombreEditado}
                        placeholder="Nombre de la comida"
                        placeholderTextColor={TOKENS.colors.textMuted}
                      />
                    </View>
                  </View>

                  <Text style={[styles.etiquetaCampo, { marginTop: 16 }]}>
                    Macros estimados (puedes corregirlos)
                  </Text>

                  <View style={styles.gridMacros}>
                    <View style={styles.cajaMacro}>
                      <Text style={styles.etiquetaMacroInput}>Calorías (kcal)</Text>
                      <TextInput
                        accessibilityLabel="Calorías en kilocalorías"
                        style={styles.inputMacro}
                        keyboardType="numeric"
                        value={caloriasEditadas}
                        onChangeText={setCaloriasEditadas}
                      />
                    </View>
                    <View style={styles.cajaMacro}>
                      <Text style={styles.etiquetaMacroInput}>Proteínas (g)</Text>
                      <TextInput
                        accessibilityLabel="Proteínas en gramos"
                        style={styles.inputMacro}
                        keyboardType="decimal-pad"
                        value={proteinasEditadas}
                        onChangeText={setProteinasEditadas}
                      />
                    </View>
                    <View style={styles.cajaMacro}>
                      <Text style={styles.etiquetaMacroInput}>Carbohidr. (g)</Text>
                      <TextInput
                        accessibilityLabel="Carbohidratos en gramos"
                        style={styles.inputMacro}
                        keyboardType="decimal-pad"
                        value={carbohidratosEditados}
                        onChangeText={setCarbohidratosEditados}
                      />
                    </View>
                    <View style={styles.cajaMacro}>
                      <Text style={styles.etiquetaMacroInput}>Grasas (g)</Text>
                      <TextInput
                        accessibilityLabel="Grasas en gramos"
                        style={styles.inputMacro}
                        keyboardType="decimal-pad"
                        value={grasasEditadas}
                        onChangeText={setGrasasEditadas}
                      />
                    </View>
                  </View>

                  <ListaIngredientes
                    ingredientes={ingredientes}
                    onCambiar={cambiarIngredientes}
                    style={styles.listaIngredientes}
                  />

                  {detallesIA ? (
                    <View style={styles.bloqueDetallesIA}>
                      <View style={styles.filaCabeceraDetalles}>
                        <Feather
                          name="target"
                          size={11}
                          color={TOKENS.colors.textSecondary}
                          style={{ marginRight: 6 }}
                        />
                        <Text style={styles.etiquetaDetalles}>
                          Cómo encaja con tu objetivo
                        </Text>
                      </View>
                      <Text style={styles.textoDetalles}>{detallesIA}</Text>
                    </View>
                  ) : null}

                  {/* Spec 071: el momento del día se elige aquí, al guardar (sugerido por la hora). */}
                  <Text style={[styles.etiquetaCampo, { marginTop: 16 }]}>Momento del día</Text>
                  <SelectorMomento valor={momento} onCambiar={setMomento} />
                </View>
              ) : null}
            </ScrollView>

            {/* Footer Fijo con Acciones Destacadas en Thumb Zone */}
            {estadoModal === 'preparacion' ? (
              <View style={styles.footerAcciones}>
                {sinComida ? (
                  <Tocable
                    accessibilityRole="button" accessibilityLabel="Cerrar"
                    style={styles.botonPrimarioLleno}
                    onPress={pedirCierre}
                  >
                    <Text style={styles.textoBotonPrimario}>Cerrar</Text>
                  </Tocable>
                ) : (
                  <Tocable
                    accessibilityRole="button" accessibilityLabel="Analizar con IA"
                    style={styles.botonPrimarioLleno}
                    onPress={ejecutarAnalisis}
                  >
                    <Feather
                      name="cpu"
                      size={16}
                      color={TOKENS.colors.textInverse}
                      style={{ marginRight: 8 }}
                    />
                    <Text style={styles.textoBotonPrimario}>Analizar con IA</Text>
                  </Tocable>
                )}
              </View>
            ) : null}

            {estadoModal === 'revision' ? (
              <View style={styles.footerAcciones}>
                <View style={styles.thumbZoneAccionesRevision}>
                  <Tocable
                    accessibilityRole="button" accessibilityLabel="Descartar análisis" aria-disabled={guardando || undefined}
                    style={styles.botonSecundario}
                    onPress={pedirCierre}
                    disabled={guardando}
                  >
                    <Feather
                      name="trash-2"
                      size={16}
                      color={TOKENS.colors.danger}
                      style={{ marginRight: 6 }}
                    />
                    <Text style={styles.textoBotonSecundario}>Descartar</Text>
                  </Tocable>

                  <Tocable
                    accessibilityRole="button" accessibilityLabel="Guardar en mi día" aria-busy={guardando || undefined}
                    style={styles.botonPrimario}
                    onPress={handleConfirmarGuardado}
                    disabled={guardando}
                  >
                    <Feather
                      name="check"
                      size={16}
                      color={TOKENS.colors.textInverse}
                      style={{ marginRight: 6 }}
                    />
                    <Text style={styles.textoBotonPrimario}>Guardar en mi día</Text>
                  </Tocable>
                </View>
              </View>
            ) : null}
          </View>
        </KeyboardAvoidingView>
      </View>
    </ModalAccesible>
  );
}

const styles = StyleSheet.create({
  listaIngredientes: { marginTop: TOKENS.spacing.md },
  backdrop: {
    flex: 1,
    backgroundColor: TOKENS.colors.scrim,
    justifyContent: 'center',
    padding: TOKENS.spacing.md,
  },
  keyboardContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  tarjetaModal: {
    backgroundColor: TOKENS.colors.surface,
    borderColor: TOKENS.colors.borderDefault,
    borderWidth: 1,
    borderRadius: TOKENS.radii.lg,
    maxHeight: '92%',
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: TOKENS.spacing.md,
  },
  scrollArea: {
    flexShrink: 1,
  },
  scrollContent: {
    paddingVertical: TOKENS.spacing.xs,
  },
  cabecera: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: TOKENS.spacing.sm,
  },
  columnaCabecera: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tituloCabecera: {
    ...TOKENS.typography.title,
    fontSize: TOKENS.fontSize.base,
    marginRight: TOKENS.spacing.sm,
  },
  botonCerrar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: TOKENS.colors.surfaceElevated,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bloqueEstado: {
    width: '100%',
  },
  contenedorFoto: {
    position: 'relative',
    width: '100%',
    height: 135,
    borderRadius: TOKENS.radii.md,
    overflow: 'hidden',
    backgroundColor: TOKENS.colors.surfaceElevated,
    marginBottom: TOKENS.spacing.sm,
  },
  fotoPrevia: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  botonCambiarFoto: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    backgroundColor: TOKENS.colors.scrim,
    borderColor: TOKENS.colors.borderStrong,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: TOKENS.radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
  },
  textoCambiarFoto: {
    ...TOKENS.typography.subtitle,
    fontSize: TOKENS.fontSize.xs,
    color: TOKENS.colors.textPrimary,
    marginLeft: 5,
  },
  etiquetaCampo: {
    ...TOKENS.typography.labelCategory,
    fontSize: TOKENS.fontSize.xs,
    marginBottom: 6,
  },
  textoAyudaCampo: {
    ...TOKENS.typography.caption,
    color: TOKENS.colors.textSecondary,
    marginBottom: TOKENS.spacing.sm,
  },
  inputMultiline: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderColor: TOKENS.colors.borderControl,
    borderWidth: 1,
    borderRadius: TOKENS.radii.md,
    color: TOKENS.colors.textPrimary,
    padding: TOKENS.spacing.sm + 4,
    fontSize: TOKENS.fontSize.sm,
    textAlignVertical: 'top',
    minHeight: 60,
    marginBottom: TOKENS.spacing.sm,
  },
  inputSimple: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderColor: TOKENS.colors.borderControl,
    borderWidth: 1,
    borderRadius: TOKENS.radii.md,
    color: TOKENS.colors.textPrimary,
    paddingHorizontal: TOKENS.spacing.sm + 4,
    paddingVertical: 8,
    fontSize: TOKENS.fontSize.md,
  },
  bloqueAnalizando: {
    paddingVertical: TOKENS.spacing.xxl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  esqueletoAnalizando: {
    alignSelf: 'stretch',
    marginTop: TOKENS.spacing.lg,
  },
  textoAnalizandoTitulo: {
    ...TOKENS.typography.title,
    marginTop: TOKENS.spacing.md,
    fontSize: TOKENS.fontSize.md,
  },
  textoAnalizandoProgreso: {
    ...TOKENS.typography.subtitle,
    fontSize: TOKENS.fontSize.xs,
    marginTop: 6,
    textAlign: 'center',
  },
  bloqueError: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: TOKENS.colors.dangerBg,
    borderColor: TOKENS.colors.danger,
    borderWidth: 1,
    borderRadius: TOKENS.radii.sm,
    padding: TOKENS.spacing.sm,
    marginBottom: TOKENS.spacing.md,
  },
  textoError: {
    color: TOKENS.colors.danger,
    fontSize: TOKENS.fontSize.xs,
    flex: 1,
  },
  filaMiniaturaNombre: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: TOKENS.spacing.sm,
  },
  fotoMiniatura: {
    width: 60,
    height: 60,
    borderRadius: TOKENS.radii.sm,
    marginRight: TOKENS.spacing.sm,
    backgroundColor: TOKENS.colors.surfaceElevated,
  },
  columnaNombrePlato: {
    flex: 1,
  },
  gridMacros: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: TOKENS.spacing.md,
  },
  cajaMacro: {
    width: '48%',
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderColor: TOKENS.colors.borderControl,
    borderWidth: 1,
    borderRadius: TOKENS.radii.md,
    padding: TOKENS.spacing.sm,
    marginBottom: TOKENS.spacing.sm,
  },
  etiquetaMacroInput: {
    ...TOKENS.typography.labelCategory,
    fontSize: TOKENS.fontSize.xs,
    marginBottom: 4,
  },
  inputMacro: {
    ...TOKENS.typography.metricValue,
    fontSize: TOKENS.fontSize.lg,
    color: TOKENS.colors.textPrimary,
    padding: 0,
  },
  bloqueDetallesIA: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderColor: TOKENS.colors.borderDefault,
    borderWidth: 1,
    borderRadius: TOKENS.radii.md,
    padding: TOKENS.spacing.sm + 4,
    marginBottom: TOKENS.spacing.md,
  },
  filaCabeceraDetalles: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  etiquetaDetalles: {
    ...TOKENS.typography.labelCategory,
    fontSize: TOKENS.fontSize.xs,
  },
  textoDetalles: {
    ...TOKENS.typography.subtitle,
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xs,
    lineHeight: 17,
  },
  thumbZoneAcciones: {
    marginTop: TOKENS.spacing.sm,
  },
  thumbZoneAccionesRevision: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: TOKENS.spacing.sm,
  },
  botonPrimario: {
    flex: 1,
    backgroundColor: TOKENS.colors.accent, // Spec 074: la acción principal es salvia
    borderRadius: TOKENS.radii.md,
    height: TOKENS.touchTarget.minHeight,
    minHeight: TOKENS.touchTarget.minSize,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    marginLeft: 6,
  },
  textoBotonPrimario: {
    color: TOKENS.colors.textInverse,
    fontWeight: '700',
    fontSize: TOKENS.fontSize.md,
  },
  botonSecundario: {
    flex: 0.8,
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderColor: TOKENS.colors.borderDefault,
    borderWidth: 1,
    borderRadius: TOKENS.radii.md,
    height: TOKENS.touchTarget.minHeight,
    minHeight: TOKENS.touchTarget.minSize,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    marginRight: 6,
  },
  textoBotonSecundario: {
    color: TOKENS.colors.danger,
    fontWeight: '600',
    fontSize: TOKENS.fontSize.md,
  },
  footerAcciones: {
    paddingTop: TOKENS.spacing.sm,
    marginTop: TOKENS.spacing.xs,
    borderTopWidth: 1,
    borderTopColor: TOKENS.colors.borderDefault,
  },
  botonPrimarioLleno: {
    width: '100%',
    backgroundColor: TOKENS.colors.accentWhite,
    borderRadius: TOKENS.radii.md,
    height: TOKENS.touchTarget.minHeight,
    minHeight: TOKENS.touchTarget.minSize,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
  },
});
