/**
 * Hoja «Registrar» del botón «+» (Spec 078, RF-2): comida, entreno, peso, agua, estudio y (Spec 114)
 * ánimo y sueño. Comida, entreno, peso y estudio llevan a su pestaña (con el formulario abierto, salvo
 * entreno); «Ánimo y sueño» abre el registro de Inicio. El agua suma 250 ml, 500 ml u otra cantidad aquí
 * mismo. La pastilla de confirmación de App queda bajo el Modal, así que la hoja muestra su propio
 * «Sumaste 250 ml» (con la cantidad real si el tope de 10 L la recorta).
 * Spec 143: fila «Caminé» (10, 20, 30 min u otra cantidad) que guarda una caminata de hoy aquí mismo.
 */
import React, { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Feather } from '@expo/vector-icons';
import ModalAccesible from '../ModalAccesible';
import Pulsable from '../base/Pulsable';
import Boton from '../base/Boton';
import { Text } from '../base/Texto';
import { TOKENS } from '../../theme/tokens';
import { useSafeInsets } from '../../utils/useSafeInsets';
import { formatearCantidadAgua } from '../../utils/formatoAgua';
import { useSumarVaso } from '../../utils/useSumarVaso';
import { MAX_AGUA_ML } from '../../services/storage';
import CampoOtraCantidadAgua from '../nutricion/CampoOtraCantidadAgua';
import { BotonOtraCantidad } from '../nutricion/TarjetaAgua';
import CampoOtrosMinutos from './CampoOtrosMinutos';
import { textoCaminataAnotada } from '../../services/caminata';
import { AVISO_AREA_ENTRENO } from '../../services/preferenciaAreas';
import { usePestanasOcultas } from '../../utils/usePestanasOcultas';
import { anunciar, anunciarError } from '../../utils/accesibilidad';
import { vibrarError, vibrarSeleccionBascula } from '../../services/haptics';
import { enfocarPorEtiquetaDiferido } from '../../utils/focoRespaldo';
import { mostrarAlerta } from '../../utils/alertUtils';

// Spec 143: minutos de los botones rápidos de «Caminé».
export const MINUTOS_CAMINATA_RAPIDOS = [10, 20, 30];

export const OPCIONES_REGISTRO = [
  { tipo: 'comida', icono: 'pie-chart', titulo: 'Comida', ayuda: 'Foto o a mano', destino: 'Abrir Nutrición' },
  { tipo: 'entreno', icono: 'activity', titulo: 'Entreno', ayuda: 'Empieza o sigue tu sesión', destino: 'Abrir Entrenos' },
  { tipo: 'peso', icono: 'trending-down', titulo: 'Peso', ayuda: 'Anota tu peso de hoy', destino: 'Abrir Físico' },
  { tipo: 'estudio', icono: 'book-open', titulo: 'Estudio', ayuda: 'Registra una sesión', destino: 'Abrir Estudio' },
  // Spec 114 (RF-4): abre el registro de ánimo y sueño de Inicio (el de `TarjetaCheckin`).
  { tipo: 'checkin', icono: 'smile', titulo: 'Ánimo y sueño', ayuda: 'Cómo te sientes y cuánto dormiste', destino: 'Abrir registro' },
];

function FilaOpcion({ opcion, onPress, deshabilitado = false }) {
  return (
    <Pulsable
      haptico={deshabilitado ? false : 'ligero'}
      accessibilityRole="button"
      accessibilityLabel={`${opcion.titulo}: ${opcion.ayuda.toLowerCase()}. ${opcion.destino}`}
      aria-disabled={deshabilitado}
      disabled={deshabilitado}
      onPress={deshabilitado ? undefined : onPress}
      style={[styles.fila, deshabilitado && styles.filaDeshabilitada]}
    >
      <View style={styles.icono}>
        <Feather name={opcion.icono} size={18} color={TOKENS.colors.textPrimary} />
      </View>
      <View style={styles.textos}>
        <Text style={styles.titulo}>{opcion.titulo}</Text>
        <Text style={styles.ayuda}>{opcion.ayuda}</Text>
      </View>
      <Feather name="chevron-right" size={18} color={TOKENS.colors.textMuted} />
    </Pulsable>
  );
}

export default function HojaRegistro({
  visible,
  onCerrar,
  onElegir,
  fechaHoy,
  aguaMl = 0,
  metaAgua = null,
  onAguaSumada,
  // Spec 114: «Ánimo y sueño» se ve desactivado hasta que el registro de Inicio termina de cargar.
  checkinDisponible = true,
  // Spec 114: al terminar de cerrarse (en la web, cuando RNW ya devolvió el foco).
  onDismiss,
  // Spec 143: fila «Caminé»; `onCaminata(minutos)` devuelve `{ lista, entrenoMarcado }` o null si no guardó.
  mostrarCaminar = false,
  onCaminata,
}) {
  const insets = useSafeInsets();
  const { height } = useWindowDimensions();
  // Spec 304 (CA-3): una sola confirmación, la franja de la hoja; sin el aviso flotante de App.
  const { sumar, guardando } = useSumarVaso(fechaHoy, onAguaSumada, { sinAvisoFlotante: true });
  // Texto de la última suma («Sumaste 250 ml»); '' sin suma.
  const [sumado, setSumado] = useState('');
  // Spec 197 (CA-3): deshacer la última suma desde la hoja (la pastilla de App queda bajo el Modal).
  const [deshacerAgua, setDeshacerAgua] = useState(null);
  const [cantidadSumada, setCantidadSumada] = useState(0);
  const deshaciendoRef = useRef(false);
  const [otraAbierta, setOtraAbierta] = useState(false);
  const enTope = aguaMl >= MAX_AGUA_ML;
  // Spec 143: mensaje de la última caminata, campo «Otra cantidad» y candado síncrono (CA-5).
  const [caminado, setCaminado] = useState('');
  const [otrosMinutosAbierto, setOtrosMinutosAbierto] = useState(false);
  // Spec 308 (CA-3): alto real de la franja «Sumaste…» (crece con la letra grande).
  const [altoFranja, setAltoFranja] = useState(TOKENS.touchTarget.minSize);
  // Spec 312 (CA-5): medidas del desplazable para saber si queda contenido debajo.
  const [medidaScroll, setMedidaScroll] = useState({ vista: 0, contenido: 0, y: 0 });
  const quedaMas = medidaScroll.vista > 0 && medidaScroll.contenido - (medidaScroll.y + medidaScroll.vista) > 1;
  const [guardandoCaminata, setGuardandoCaminata] = useState(false);
  const caminandoRef = useRef(false);

  const textoAgua = metaAgua
    ? `${formatearCantidadAgua(aguaMl)} de ${formatearCantidadAgua(metaAgua)}`
    : formatearCantidadAgua(aguaMl);

  const alSumar = async (ml) => {
    const r = await sumar(ml);
    setSumado(r.ok ? r.texto : '');
    setDeshacerAgua(() => (r.ok && r.deshacer ? r.deshacer : null));
    setCantidadSumada(r.ok ? r.sumado : 0);
    return r.ok;
  };

  const alDeshacerAgua = async () => {
    if (!deshacerAgua || deshaciendoRef.current) return;
    deshaciendoRef.current = true;
    try {
      // false: ya se deshizo desde el aviso de App; solo se limpia el texto.
      const quitado = await deshacerAgua();
      setSumado('');
      setDeshacerAgua(null);
      if (quitado) {
        vibrarSeleccionBascula();
        anunciar(`Quitaste ${formatearCantidadAgua(cantidadSumada)}`);
        // Spec 236: «Deshacer» desaparece; en la web el foco vuelve a «250 ml».
        enfocarPorEtiquetaDiferido('250 ml: sumar un vaso de agua');
      }
    } catch {
      vibrarError();
      anunciarError('No se pudo quitar el agua');
      mostrarAlerta('No se pudo quitar el agua', 'Inténtalo de nuevo en un momento.');
    } finally {
      deshaciendoRef.current = false;
    }
  };

  const alCaminar = async (minutos) => {
    if (caminandoRef.current || typeof onCaminata !== 'function') return false;
    caminandoRef.current = true;
    setGuardandoCaminata(true);
    try {
      const r = await onCaminata(minutos);
      if (!r) return false;
      const texto = textoCaminataAnotada(minutos);
      setCaminado(r.entrenoMarcado ? `${texto}. ${AVISO_AREA_ENTRENO}` : texto);
      return true;
    } finally {
      caminandoRef.current = false;
      setGuardandoCaminata(false);
    }
  };

  const reiniciar = () => {
    setSumado('');
    setOtraAbierta(false);
    setCaminado('');
    setOtrosMinutosAbierto(false);
  };

  const cerrar = () => {
    reiniciar();
    onCerrar?.();
  };

  const [comida, entreno, peso, estudio, checkin] = OPCIONES_REGISTRO;
  // Spec 179 (R1): una opción que lleva a una pestaña oculta (Spec 145) no se ofrece.
  const ocultas = usePestanasOcultas();
  const pestanaVisible = (pestana) => !ocultas.includes(pestana);
  const elegir = (tipo) => () => {
    reiniciar();
    onElegir?.(tipo);
  };

  return (
    <ModalAccesible
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={cerrar}
      onDismiss={onDismiss}
    >
      <View style={styles.raiz}>
        <Pressable style={styles.fondo} accessibilityRole="button" accessibilityLabel="Cerrar hoja" onPress={cerrar} />
        <View style={[styles.hoja, { paddingBottom: insets.bottom + TOKENS.spacing.md, maxHeight: Math.round(height * 0.85) }]}>
          <View style={styles.cabecera}>
            <Text style={styles.tituloHoja} accessibilityRole="header" aria-level={2}>
              Registrar
            </Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Cerrar" onPress={cerrar} style={styles.botonCerrar}>
              <Feather name="x" size={20} color={TOKENS.colors.textSecondary} />
            </Pressable>
          </View>
          {/* Spec 304 (CA-3): flexShrink para que el contenido se desplace dentro del maxHeight de la hoja. */}
          {/* Spec 308 (CA-3): hueco final siempre reservado (alto medido de la franja): al aparecer «Sumaste…» la hoja no crece ni salta. */}
          <ScrollView
            style={styles.desplazable}
            contentContainerStyle={{ paddingBottom: altoFranja }}
            showsVerticalScrollIndicator={false}
            onLayout={(e) => {
              const vista = e.nativeEvent.layout.height;
              setMedidaScroll((m) => ({ ...m, vista }));
            }}
            onContentSizeChange={(_ancho, contenido) => setMedidaScroll((m) => ({ ...m, contenido }))}
            onScroll={(e) => {
              const y = e.nativeEvent.contentOffset.y;
              setMedidaScroll((m) => ({ ...m, y }));
            }}
            scrollEventThrottle={32}
          >
            {pestanaVisible('nutricion') ? <FilaOpcion opcion={comida} onPress={elegir('comida')} /> : null}
            {pestanaVisible('tracker') ? <FilaOpcion opcion={entreno} onPress={elegir('entreno')} /> : null}
            {mostrarCaminar ? (
              <>
                <View style={[styles.fila, styles.filaAgua]} testID="fila-caminar">
                  <View style={styles.filaAguaTexto}>
                    <View style={styles.icono}>
                      <Feather name="navigation" size={18} color={TOKENS.colors.textPrimary} />
                    </View>
                    <View style={styles.textos}>
                      <Text style={styles.titulo}>Caminé</Text>
                      <Text style={styles.ayuda}>Anota una caminata de hoy</Text>
                    </View>
                  </View>
                  <View style={styles.botonesAgua}>
                    {MINUTOS_CAMINATA_RAPIDOS.map((m) => (
                      <Boton
                        key={m}
                        variante="secundario"
                        tamano="mediano"
                        icono="plus"
                        texto={`${m} min`}
                        etiqueta={`${m} min: anotar una caminata de ${m} minutos`}
                        deshabilitado={guardandoCaminata}
                        onPress={() => alCaminar(m)}
                      />
                    ))}
                    <BotonOtraCantidad
                      chip
                      abierta={otrosMinutosAbierto}
                      deshabilitado={false}
                      etiqueta="Otra cantidad de minutos caminados"
                      onPress={() => setOtrosMinutosAbierto((v) => !v)}
                    />
                  </View>
                </View>
                {otrosMinutosAbierto ? (
                  <CampoOtrosMinutos deshabilitado={guardandoCaminata} onGuardar={alCaminar} autoFocus />
                ) : null}
                {caminado ? (
                  <Text style={styles.sumado} accessibilityLiveRegion="polite">
                    {caminado}
                  </Text>
                ) : null}
              </>
            ) : null}
            {pestanaVisible('fisico') ? <FilaOpcion opcion={peso} onPress={elegir('peso')} /> : null}

            <View style={[styles.fila, styles.filaAgua]} testID="fila-agua">
              <View style={styles.filaAguaTexto}>
                <View style={styles.icono}>
                  <Feather name="droplet" size={18} color={TOKENS.colors.textSecondary} />
                </View>
                <View style={styles.textos}>
                  <Text style={styles.titulo}>Agua</Text>
                  <Text style={styles.ayuda} accessibilityLabel={`Agua de hoy: ${textoAgua}`}>
                    {textoAgua}
                  </Text>
                </View>
              </View>
              <View style={styles.botonesAgua}>
                <Boton
                  variante="secundario"
                  tamano="mediano"
                  icono="plus"
                  texto="250 ml"
                  etiqueta="250 ml: sumar un vaso de agua"
                  deshabilitado={guardando || enTope}
                  onPress={() => alSumar(250)}
                />
                <Boton
                  variante="secundario"
                  tamano="mediano"
                  icono="plus"
                  texto="500 ml"
                  etiqueta="500 ml: sumar medio litro de agua"
                  deshabilitado={guardando || enTope}
                  onPress={() => alSumar(500)}
                />
                <BotonOtraCantidad
                  chip
                  abierta={otraAbierta}
                  deshabilitado={enTope}
                  onPress={() => setOtraAbierta((v) => !v)}
                />
              </View>
            </View>
            {otraAbierta && !enTope ? (
              <CampoOtraCantidadAgua deshabilitado={guardando} onSumar={alSumar} autoFocus />
            ) : null}
            {pestanaVisible('estudio') ? <FilaOpcion opcion={estudio} onPress={elegir('estudio')} /> : null}
            <FilaOpcion opcion={checkin} onPress={elegir('checkin')} deshabilitado={!checkinDisponible} />
          </ScrollView>
          {/* Spec 314 (CA-10): con la franja «Sumaste…» la pista no se pinta; en Android la tapaba. */}
          {quedaMas && !sumado ? (
            <View style={styles.pistaMas} testID="pista-desliza">
              <Feather name="chevron-down" size={16} color={TOKENS.colors.textMuted} />
              <Text style={styles.textoPistaMas}>Desliza para ver más</Text>
            </View>
          ) : null}
          {/* Spec 308 (CA-3): la franja va superpuesta al pie de la hoja, sobre el hueco fijo del final; no empuja nada. */}
          {sumado ? (
            <View
              style={[styles.filaSumado, { bottom: insets.bottom + TOKENS.spacing.md }]}
              testID="franja-sumado"
              onLayout={(e) => setAltoFranja(Math.max(TOKENS.touchTarget.minSize, Math.ceil(e.nativeEvent.layout.height)))}
            >
              <Text style={styles.sumado} accessibilityLiveRegion="polite">
                {sumado}
              </Text>
              {deshacerAgua ? (
                <Boton variante="fantasma" tamano="pequeno" texto="Deshacer" etiqueta={`Deshacer: ${sumado}`} onPress={alDeshacerAgua} />
              ) : null}
            </View>
          ) : null}
        </View>
      </View>
    </ModalAccesible>
  );
}

const styles = StyleSheet.create({
  // El oscurecido va en la raíz: un Pressable absoluto con fondo no se pintaba en Android.
  raiz: { flex: 1, justifyContent: 'flex-end', backgroundColor: TOKENS.colors.scrim },
  fondo: { flex: 1 },
  hoja: {
    backgroundColor: TOKENS.colors.surface,
    borderTopLeftRadius: TOKENS.radii.lg,
    borderTopRightRadius: TOKENS.radii.lg,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    paddingHorizontal: TOKENS.spacing.md,
    paddingTop: TOKENS.spacing.sm,
  },
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: TOKENS.spacing.sm },
  desplazable: { flexShrink: 1 },
  tituloHoja: { ...TOKENS.typography.tituloHoja, color: TOKENS.colors.textPrimary },
  botonCerrar: {
    width: TOKENS.touchTarget.minSize,
    height: TOKENS.touchTarget.minSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    paddingVertical: TOKENS.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: TOKENS.colors.borderDefault,
    gap: TOKENS.spacing.ms,
  },
  // Al 130 % la fila del agua pasa a dos líneas: texto arriba y botón abajo.
  filaAgua: { flexWrap: 'wrap', justifyContent: 'space-between' },
  // Spec 114: los tres botones del agua van en su propia línea, a todo lo ancho, y bajan de línea si no caben
  // (con ancho definido: en RNW un flexWrap sin él nunca parte la fila, INC-036).
  // Spec 304 (CA-3): todas las filas de chips empiezan en el mismo borde izquierdo.
  botonesAgua: { width: '100%', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-start', gap: TOKENS.spacing.xs },
  filaDeshabilitada: { opacity: 0.5 },
  filaAguaTexto: { flexDirection: 'row', alignItems: 'center', gap: TOKENS.spacing.ms, flexGrow: 1, flexShrink: 1 },
  icono: {
    width: 36,
    height: 36,
    borderRadius: TOKENS.radii.sm,
    backgroundColor: TOKENS.colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textos: { flex: 1 },
  titulo: { ...TOKENS.typography.callout, fontWeight: '600', color: TOKENS.colors.textPrimary },
  ayuda: { ...TOKENS.typography.caption, color: TOKENS.colors.textSecondary },
  pistaMas: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: TOKENS.spacing.xs, paddingTop: TOKENS.spacing.xs },
  textoPistaMas: { ...TOKENS.typography.caption, color: TOKENS.colors.textMuted },
  filaSumado: {
    position: 'absolute',
    left: TOKENS.spacing.md,
    right: TOKENS.spacing.md,
    backgroundColor: TOKENS.colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: TOKENS.spacing.sm,
    minHeight: TOKENS.touchTarget.minSize,
  },
  sumado: {
    ...TOKENS.typography.caption,
    color: TOKENS.colors.textSecondary,
    paddingVertical: TOKENS.spacing.xs,
  },
});
