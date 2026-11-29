/**
 * Vista de escaneo de código de barras dentro de «Registrar comida» (Spec 091).
 * Cámara en nativo (EAN-13, EAN-8, UPC-A) y campo para escribir el código siempre. Datos de Open Food Facts.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Text, TextInput } from '../base/Texto';
import Boton from '../base/Boton';
import BotonPaso from '../base/BotonPaso';
import { TOKENS } from '../../theme/tokens';
import { buscarProducto } from '../../services/openFoodFacts';
import {
  GRAMOS_MAX,
  GRAMOS_MIN,
  GRAMOS_POR_DEFECTO,
  acotarGramos,
  gramosValidos,
  limpiarCodigo,
  nombreConGramos,
  textoFaltan,
  textoPor100,
  totalesPorGramos,
} from '../../utils/codigoBarras';
import { anunciar, anunciarError } from '../../utils/accesibilidad';
import { vibrarError } from '../../services/haptics';

const C = TOKENS.colors;
const T = TOKENS.typography;
const S = TOKENS.spacing;
const PASO_GRAMOS = 10;
const ES_WEB = Platform.OS === 'web';
const TIPOS_CODIGO = ['ean13', 'ean8', 'upc_a'];

export const MENSAJES_ERROR = {
  'no-encontrado': 'No encontramos ese producto. Puedes registrarlo a mano.',
  'sin-datos': 'Ese producto no tiene calorías en Open Food Facts.',
  red: 'Sin conexión. Vuelve a intentarlo.',
  invalido: 'Ese código no es válido.',
};

const num = (n) => String(n).replace('.', ',');

export default function EscanerCodigo({ onUsar, onVolver }) {
  const [estado, setEstado] = useState('escaneando'); // escaneando | buscando | producto | error
  const [codigoEscrito, setCodigoEscrito] = useState('');
  const [producto, setProducto] = useState(null);
  const [error, setError] = useState(null);
  const [gramosTexto, setGramosTexto] = useState(String(GRAMOS_POR_DEFECTO));
  const [permiso, pedirPermiso] = useCameraPermissions();
  const candadoRef = useRef(false);
  const peticionRef = useRef(0);
  const montadoRef = useRef(true);
  const controlRef = useRef(null);

  useEffect(
    () => () => {
      montadoRef.current = false;
      controlRef.current?.abort();
    },
    []
  );

  const buscar = async (entrada) => {
    if (candadoRef.current) return;
    candadoRef.current = true;
    peticionRef.current += 1;
    const peticion = peticionRef.current;
    controlRef.current = new AbortController();
    setEstado('buscando');
    setError(null);
    try {
      const encontrado = await buscarProducto(entrada, { signal: controlRef.current.signal });
      if (!montadoRef.current || peticion !== peticionRef.current) return;
      setProducto(encontrado);
      setGramosTexto(String(encontrado.porcionG ?? GRAMOS_POR_DEFECTO));
      setEstado('producto');
      anunciar(`Encontrado: ${encontrado.nombre}`);
    } catch (e) {
      if (!montadoRef.current || peticion !== peticionRef.current) return;
      const mensaje = MENSAJES_ERROR[e?.tipo] ?? MENSAJES_ERROR.red;
      setError(mensaje);
      setEstado('error');
      vibrarError();
      anunciarError(mensaje);
    }
  };

  const otraVez = () => {
    peticionRef.current += 1;
    candadoRef.current = false;
    setProducto(null);
    setError(null);
    setCodigoEscrito('');
    setEstado('escaneando');
  };

  const gramos = Number(gramosTexto);
  const gramosOk = gramosValidos(gramos);
  const unidad = producto?.unidad ?? 'g';
  const totales = producto && gramosOk ? totalesPorGramos(producto.por100, gramos) : null;

  const usar = () => {
    if (!producto || !gramosOk) return;
    onUsar?.({ nombre: nombreConGramos(producto.nombre, gramos, unidad), ...totales });
  };

  const paso = (delta) => setGramosTexto(String(acotarGramos((gramosOk ? gramos : GRAMOS_POR_DEFECTO) + delta)));

  const codigoLimpio = limpiarCodigo(codigoEscrito);

  const bloqueCamara = () => {
    if (ES_WEB) return null;
    if (!permiso) return <View style={styles.camara} />;
    if (!permiso.granted) {
      const ajustes = permiso.canAskAgain === false;
      return (
        <View style={[styles.camara, styles.camaraSinPermiso]}>
          <Text style={styles.textoPermiso}>Para escanear, permite el uso de la cámara.</Text>
          <Boton
            variante="secundario"
            texto={ajustes ? 'Abrir ajustes' : 'Permitir'}
            onPress={() => (ajustes ? Linking.openSettings() : pedirPermiso())}
          />
        </View>
      );
    }
    return (
      <CameraView
        style={styles.camara}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: TIPOS_CODIGO }}
        onBarcodeScanned={({ data }) => buscar(data)}
        accessibilityLabel="Cámara para escanear el código de barras"
      />
    );
  };

  return (
    <View style={styles.raiz}>
      {estado === 'escaneando' ? (
        <>
          {bloqueCamara()}
          <Text style={styles.etiqueta}>ESCRIBIR EL CÓDIGO</Text>
          <View style={styles.filaCodigo}>
            <TextInput
              accessibilityLabel="Código de barras"
              style={styles.input}
              value={codigoEscrito}
              onChangeText={(t) => setCodigoEscrito(limpiarCodigo(t))}
              inputMode="numeric"
              keyboardType="number-pad"
              maxLength={14}
              placeholder="Ej. 7501055300075"
              placeholderTextColor={C.textMuted}
              onSubmitEditing={() => codigoLimpio && buscar(codigoLimpio)}
            />
            <Boton
              variante="secundario"
              texto="Buscar"
              etiqueta="Buscar el código"
              deshabilitado={!codigoLimpio}
              onPress={() => buscar(codigoLimpio)}
            />
          </View>
        </>
      ) : null}

      {estado === 'buscando' ? (
        <Text style={styles.estado} accessibilityLiveRegion="polite">
          Buscando el producto…
        </Text>
      ) : null}

      {estado === 'error' ? (
        <>
          <Text style={styles.error} accessibilityRole="alert">
            {error}
          </Text>
          <Boton variante="secundario" texto="Escanear otro" onPress={otraVez} style={styles.botonSuelto} />
        </>
      ) : null}

      {estado === 'producto' && producto ? (
        <>
          <Text style={styles.nombre} accessibilityRole="header">
            {producto.nombre}
          </Text>
          {producto.marca ? <Text style={styles.detalle}>{producto.marca}</Text> : null}
          <Text style={styles.detalle}>{textoPor100(producto)}</Text>
          {producto.faltan.length ? <Text style={styles.nota}>{textoFaltan(producto.faltan)}</Text> : null}

          <View style={styles.filaGramos}>
            <Text style={styles.etiquetaGramos}>Cantidad</Text>
            <BotonPaso
              icono="minus"
              etiqueta={`Quitar ${PASO_GRAMOS} ${unidad}`}
              deshabilitado={gramosOk && gramos <= GRAMOS_MIN}
              onPress={() => paso(-PASO_GRAMOS)}
            />
            <TextInput
              accessibilityLabel={`Cantidad en ${unidad === 'ml' ? 'mililitros' : 'gramos'}`}
              style={styles.inputGramos}
              value={gramosTexto}
              onChangeText={(t) => setGramosTexto(limpiarCodigo(t).slice(0, 4))}
              onBlur={() => setGramosTexto(String(acotarGramos(gramosTexto || GRAMOS_POR_DEFECTO)))}
              inputMode="numeric"
              keyboardType="number-pad"
            />
            <Text style={styles.unidad}>{unidad}</Text>
            <BotonPaso
              icono="plus"
              etiqueta={`Añadir ${PASO_GRAMOS} ${unidad}`}
              deshabilitado={gramosOk && gramos >= GRAMOS_MAX}
              onPress={() => paso(PASO_GRAMOS)}
            />
          </View>
          {totales ? (
            <Text style={styles.totales} accessibilityLiveRegion="polite">
              {`${totales.calorias} kcal · P ${num(totales.proteinas)} g · C ${num(totales.carbohidratos)} g · G ${num(totales.grasas)} g`}
            </Text>
          ) : (
            <Text style={styles.nota}>{`Escribe una cantidad entre ${GRAMOS_MIN} y ${GRAMOS_MAX} ${unidad}.`}</Text>
          )}
          <Text style={styles.nota}>Datos de Open Food Facts</Text>
          <View style={styles.filaBotones}>
            <Boton variante="fantasma" texto="Escanear otro" onPress={otraVez} />
            <Boton variante="primario" texto="Usar" etiqueta="Usar estos datos" deshabilitado={!gramosOk} onPress={usar} />
          </View>
        </>
      ) : null}

      <Boton variante="fantasma" texto="Volver al formulario" onPress={onVolver} style={styles.botonSuelto} />
    </View>
  );
}

const styles = StyleSheet.create({
  raiz: { gap: S.sm },
  camara: { height: 240, borderRadius: TOKENS.radii.md, overflow: 'hidden', backgroundColor: C.surfaceElevated },
  camaraSinPermiso: { alignItems: 'center', justifyContent: 'center', gap: S.md, padding: S.md },
  textoPermiso: { ...T.callout, color: C.textSecondary, textAlign: 'center' },
  etiqueta: { ...T.label, color: C.textMuted, marginTop: S.sm },
  filaCodigo: { flexDirection: 'row', alignItems: 'center', gap: S.sm },
  input: {
    ...T.body,
    flex: 1,
    minHeight: TOKENS.touchTarget.minSize,
    color: C.textPrimary,
    backgroundColor: C.surfaceElevated,
    borderRadius: TOKENS.radii.md,
    borderWidth: TOKENS.borders.width,
    borderColor: C.borderDefault,
    paddingHorizontal: S.md,
    fontVariant: ['tabular-nums'],
  },
  estado: { ...T.callout, color: C.textSecondary },
  error: { ...T.callout, color: C.danger },
  nombre: { ...T.headline, color: C.textPrimary },
  detalle: { ...T.callout, color: C.textSecondary },
  nota: { ...T.caption, color: C.textMuted },
  filaGramos: { flexDirection: 'row', alignItems: 'center', gap: S.sm, marginTop: S.sm },
  etiquetaGramos: { ...T.callout, color: C.textSecondary, flex: 1 },
  inputGramos: {
    ...T.headline,
    minWidth: 64,
    minHeight: TOKENS.touchTarget.minSize,
    color: C.textPrimary,
    textAlign: 'center',
    backgroundColor: C.surfaceElevated,
    borderRadius: TOKENS.radii.md,
    fontVariant: ['tabular-nums'],
  },
  unidad: { ...T.callout, color: C.textSecondary },
  totales: { ...T.callout, color: C.textPrimary, fontVariant: ['tabular-nums'] },
  filaBotones: { flexDirection: 'row', justifyContent: 'flex-end', gap: S.sm, marginTop: S.sm },
  botonSuelto: { alignSelf: 'flex-start' },
});
