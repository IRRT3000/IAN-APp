/**
 * Sección «Agua» de la meta diaria de Nutrición (Spec 063; meta automática y dentro de la meta diaria en la Spec 073).
 * Lee y guarda el agua del día directamente en storage (`cargarAgua` y `sumarAgua`). La meta de agua la carga
 * NutricionView y llega por props: `metaGuardada` (null = automática) se resuelve con el perfil.
 * Con `incrustada` se pinta sin tarjeta propia, como una sección más del bloque de la meta diaria.
 */
import { estadoAgua, formatearCantidadAgua, textoEstadoAgua } from '../../utils/formatoAgua';
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../base/Texto';
import { Feather } from '@expo/vector-icons';
import Boton from '../base/Boton';
import Pulsable from '../base/Pulsable';
import BarraProgreso from '../base/BarraProgreso';
import Tarjeta from '../base/Tarjeta';
import { TOKENS } from '../../theme/tokens';
import { MAX_AGUA_ML, cargarAgua } from '../../services/storage';
import { anuncioAguaSumada, sumarAguaConCandado } from '../../utils/useSumarVaso';
import CampoOtraCantidadAgua from './CampoOtraCantidadAgua';
import BarraMetaNutricion from './BarraMetaNutricion';
import BotonNutricion from './BotonNutricion';
import { META_AGUA_POR_DEFECTO } from '../../services/preferenciaMetaAgua';
import { metaAguaParaMostrar } from '../../utils/useMetaNutricionActiva';
import { vibrarExito } from '../../services/haptics';
import { anunciar } from '../../utils/accesibilidad';
import { mostrarAlerta } from '../../utils/alertUtils';

const C = TOKENS.colors;
const T = TOKENS.typography;
const { barras, botones, tarjeta, tipografia } = TOKENS.maqueta;

export { META_AGUA_POR_DEFECTO };
export const VASO_ML = 250;
/** Spec 114 (RF-3): botella de medio litro. */
export const BOTELLA_ML = 500;

// Spec 077: el formateador vive en utils para que el mapa de calor no cargue esta tarjeta.
export { formatearCantidadAgua };

/** Cadena común de la cifra, el anuncio y la barra: «250 ml de 2 L». */
export const textoAgua = (ml, meta = META_AGUA_POR_DEFECTO) =>
  `${formatearCantidadAgua(ml)} de ${formatearCantidadAgua(meta)}`;

export default function TarjetaAgua({
  fecha, perfil = null, metaGuardada = null, metaCargada = true,
  incrustada = false, maqueta = false, botellaVisible = false, onEnfocarOtraCantidad,
}) {
  const [ml, setMl] = useState(0);
  const [cargado, setCargado] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [otraAbierta, setOtraAbierta] = useState(false);
  // Spec 093: sin perfil completo ni meta propia, 2000 ml fijos.
  const meta = metaAguaParaMostrar(metaGuardada, perfil);

  // Al cambiar de día se reinicia la cifra durante el render y el efecto vuelve a cargar.
  // `guardando` no se reinicia: un guardado en vuelo sigue bloqueando los botones.
  const [fechaEstado, setFechaEstado] = useState(fecha);
  if (fechaEstado !== fecha) {
    setFechaEstado(fecha);
    setMl(0);
    setCargado(false);
  }

  // Defensas contra respuestas tardías: desmontaje, cambio de día y carga que llega tras un guardado.
  const montadoRef = useRef(true);
  const fechaRef = useRef(fecha);
  const peticionRef = useRef(0);
  const guardandoRef = useRef(false);
  // Días cuya meta ya celebró el háptico mientras la tarjeta está montada.
  const celebradasRef = useRef(new Set());

  useEffect(() => {
    montadoRef.current = true;
    return () => {
      montadoRef.current = false;
    };
  }, []);

  useEffect(() => {
    fechaRef.current = fecha;
    peticionRef.current += 1;
    const peticion = peticionRef.current;
    (async () => {
      const mapa = await cargarAgua(); // Nunca lanza: ante un fallo devuelve {}.
      if (!montadoRef.current || peticionRef.current !== peticion || fechaRef.current !== fecha) return;
      setMl(mapa[fecha] ?? 0);
      setCargado(true);
    })();
  }, [fecha]);

  // Spec 073: sin la meta cargada no se suma (ni se anuncia o celebra con una meta equivocada).
  const listo = cargado && metaCargada;

  /** Devuelve `true` si guardó. Spec 114: usa el candado compartido con Inicio (`sumarAguaConCandado`). */
  const cambiar = async (delta) => {
    if (guardandoRef.current || !listo) return false;
    const fechaAlGuardar = fecha;
    guardandoRef.current = true;
    setGuardando(true);
    try {
      const r = await sumarAguaConCandado(fechaAlGuardar, delta);
      if (!r) return false;
      // Si el día cambió mientras se guardaba, la respuesta no se aplica a la tarjeta.
      if (!montadoRef.current || fechaRef.current !== fechaAlGuardar) return true;
      // El guardado invalida cualquier carga en vuelo, que podría traer un valor anterior.
      peticionRef.current += 1;
      const { previo, nuevo } = r;
      setMl(nuevo);
      setCargado(true);
      // Spec 114: al sumar se dice la cantidad real (el tope de 10 L puede recortarla).
      const resumen = `Agua: ${textoAgua(nuevo, meta)}`;
      anunciar(delta > 0 ? `${anuncioAguaSumada(Math.max(0, nuevo - previo), delta, nuevo)}. ${resumen}` : resumen);
      const cruzaMeta = delta > 0 && previo < meta && nuevo >= meta;
      if (cruzaMeta && !celebradasRef.current.has(fechaAlGuardar)) {
        celebradasRef.current.add(fechaAlGuardar);
        vibrarExito();
      }
      return true;
    } catch {
      if (!montadoRef.current) return false;
      mostrarAlerta('No se pudo guardar el agua', 'Inténtalo de nuevo en un momento.');
      return false;
    } finally {
      guardandoRef.current = false;
      if (montadoRef.current) setGuardando(false);
    }
  };

  const texto = textoAgua(ml, meta);
  const bloqueado = guardando || !listo;
  // Spec 111 (RF-9, D3): desde el doble de la meta el mensaje es neutro; en el tope se explica el límite.
  const estado = listo ? estadoAgua({ ml, meta, tope: MAX_AGUA_ML }) : 'en-curso';
  const textoEstado = textoEstadoAgua(estado, { ml, tope: MAX_AGUA_ML });
  const BotonAgua = maqueta ? BotonNutricion : Boton;

  const botonVaso = (
    <BotonAgua
      variante="secundario"
      style={maqueta ? styles.botonVasoMaqueta : undefined}
      texto={`+ ${VASO_ML} ml`}
      etiqueta={`+ ${VASO_ML} ml: añadir un vaso de agua`}
      onPress={() => {
        cambiar(VASO_ML);
      }}
      deshabilitado={bloqueado || ml >= MAX_AGUA_ML}
    />
  );

  const botonQuitar = (
    <BotonAgua
      variante={incrustada || maqueta ? 'secundario' : 'fantasma'}
      style={maqueta ? styles.botonVasoMaqueta : undefined}
      texto={`− ${VASO_ML} ml`}
      etiqueta={`− ${VASO_ML} ml: quitar un vaso de agua`}
      onPress={() => {
        cambiar(-VASO_ML);
      }}
      deshabilitado={bloqueado || ml <= 0}
    />
  );

  const botonBotella = (
    <BotonAgua
      variante="secundario"
      texto={`+ ${BOTELLA_ML} ml`}
      etiqueta={`+ ${BOTELLA_ML} ml: añadir medio litro de agua`}
      onPress={() => {
        cambiar(BOTELLA_ML);
      }}
      deshabilitado={bloqueado || ml >= MAX_AGUA_ML}
    />
  );
  const campoOtraCantidad = otraAbierta && ml < MAX_AGUA_ML ? (
    <CampoOtraCantidadAgua deshabilitado={bloqueado} onSumar={cambiar} autoFocus onFocus={onEnfocarOtraCantidad} />
  ) : null;

  if (maqueta) {
    const paleta = C.maqueta;
    const acento = paleta.areas.agua.acento;
    const cumplida = estado === 'cumplida';
    return (
      <View testID="nutricion-tarjeta-agua" style={[styles.tarjetaMaqueta, { backgroundColor: paleta.tarjeta }]}>
        <View style={styles.cabecera}>
          <View style={styles.filaMaqueta}>
            <Feather name="droplet" size={botones.iconoAgua} color={acento} style={styles.iconoMaqueta} />
            <Text accessibilityRole="header" aria-level={2} style={[styles.tituloMaqueta, { color: acento }]}>Agua</Text>
          </View>
          <View style={styles.filaMaqueta}>
            {cumplida ? <Feather name="check" size={TOKENS.fontSize.lg} color={acento} style={styles.iconoMaqueta} testID="nutricion-agua-cumplida" /> : null}
            <Text style={[styles.cifraMaqueta, { color: acento }]}>{texto}</Text>
          </View>
        </View>
        <BarraMetaNutricion
          valor={ml}
          meta={meta}
          altura={barras.altoAgua}
          color={acento}
          cumplida={cumplida}
          brillo={cumplida ? paleta.brilloMetaAgua : undefined}
          etiqueta={`Agua: ${texto}${cumplida ? ', meta cumplida' : ''}`}
          style={styles.barraMaqueta}
        />
        {estado === 'neutro' || estado === 'tope' ? (
          <Text style={[styles.textoNeutro, { color: paleta.tintaSecundaria }]}>{textoEstado}</Text>
        ) : null}
        <View style={styles.accionesMaqueta}>
          {botonQuitar}
          {botonVaso}
          <BotonNutricion
            variante="enlace"
            texto="Otra cantidad"
            etiqueta="Otra cantidad de agua"
            aria-expanded={otraAbierta}
            deshabilitado={!listo || ml >= MAX_AGUA_ML}
            onPress={() => setOtraAbierta((v) => !v)}
          />
        </View>
        {botellaVisible || (otraAbierta && ml < MAX_AGUA_ML) ? (
          <View style={styles.accionesMaqueta}>{botonBotella}</View>
        ) : null}
        {campoOtraCantidad}
      </View>
    );
  }

  const contenido = (
    <>
      <View style={styles.cabecera}>
        <Text style={incrustada ? styles.tituloIncrustado : styles.titulo}>Agua</Text>
        {/* Spec 303 (CA-2): incrustada, la cabecera solo lleva «Agua» y la cifra baja bajo la barra. */}
        {incrustada ? null : <Text style={styles.cifra}>{texto}</Text>}
      </View>
      <BarraProgreso
        valor={ml}
        meta={meta}
        etiquetaAccesible={`Agua: ${texto}`}
        cumplida={estado === 'cumplida'}
        style={styles.barra}
      />
      {incrustada ? <Text style={[styles.cifra, styles.cifraIncrustada]}>{texto}</Text> : null}
      {estado === 'cumplida' ? (
        <View style={styles.filaCumplida}>
          <Feather name="check" size={14} color={C.accent} />
          <Text style={styles.textoCumplida}>{textoEstado}</Text>
        </View>
      ) : null}
      {estado === 'neutro' || estado === 'tope' ? <Text style={styles.textoNeutro}>{textoEstado}</Text> : null}
      {/* Spec 303 (CA-2): incrustada, una sola fila de chips a la izquierda: + 250, + 500, − 250 y «Otra cantidad». */}
      <View style={[styles.filaBotones, incrustada && styles.filaBotonesIncrustada]}>
        {incrustada ? botonVaso : botonQuitar}
        {incrustada ? botonBotella : botonVaso}
        {incrustada ? botonQuitar : botonBotella}
        <BotonOtraCantidad
          chip={incrustada}
          abierta={otraAbierta}
          deshabilitado={!listo || ml >= MAX_AGUA_ML}
          onPress={() => setOtraAbierta((v) => !v)}
        />
      </View>
      {campoOtraCantidad}
    </>
  );

  return incrustada ? <View style={styles.seccion}>{contenido}</View> : <Tarjeta>{contenido}</Tarjeta>;
}

/** Spec 114: «Otra cantidad» abre y cierra el campo en línea (con `aria-expanded`). Spec 143: `etiqueta` opcional. */
/** Spec 303 (CA-2): con `chip`, el mismo aspecto que un `Boton` secundario (fondo `surfaceInteractive`). */
export function BotonOtraCantidad({ abierta, deshabilitado, onPress, etiqueta = 'Otra cantidad de agua', chip = false }) {
  return (
    <Pulsable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      aria-expanded={abierta}
      aria-disabled={deshabilitado}
      disabled={deshabilitado}
      onPress={deshabilitado ? undefined : onPress}
      style={({ pressed }) => [
        styles.otra,
        chip && styles.otraChip,
        pressed && !deshabilitado && (chip ? styles.otraChipPulsada : styles.otraPulsada),
      ]}
    >
      <Text style={[styles.textoOtra, deshabilitado && styles.textoOtraDeshabilitado]}>Otra cantidad</Text>
    </Pulsable>
  );
}

const styles = StyleSheet.create({
  tarjetaMaqueta: {
    marginTop: tarjeta.separacion,
    borderRadius: tarjeta.radio,
    padding: tarjeta.relleno,
  },
  filaMaqueta: { flexDirection: 'row', alignItems: 'center', gap: botones.separacionAcciones, flexShrink: 1 },
  iconoMaqueta: { lineHeight: botones.iconoAgua },
  tituloMaqueta: { ...T.callout, fontSize: tipografia.nutricion.textoTarjeta, fontWeight: '700' },
  cifraMaqueta: { ...T.callout, fontWeight: '600', fontVariant: ['tabular-nums'], flexShrink: 1 },
  barraMaqueta: { marginTop: barras.margenSuperior },
  accionesMaqueta: { flexDirection: 'row', flexWrap: 'wrap', gap: botones.separacionAcciones, marginTop: botones.margenAcciones },
  botonVasoMaqueta: { flexGrow: 1, flexBasis: 'auto', maxWidth: '100%' },
  otra: {
    minHeight: TOKENS.touchTarget.minSize,
    paddingHorizontal: TOKENS.spacing.md,
    borderRadius: TOKENS.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otraPulsada: { backgroundColor: C.surfaceElevated },
  otraChip: { backgroundColor: C.surfaceInteractive, borderRadius: TOKENS.radii.md },
  otraChipPulsada: { backgroundColor: C.borderDefault },
  textoOtra: { ...T.callout, fontWeight: '600', color: C.textPrimary },
  textoOtraDeshabilitado: { color: C.textMuted },
  // Spec 293 (CA-3): dentro del resumen del día, sección sin caja ni borde.
  seccion: { marginTop: TOKENS.layout.sectionGap },
  cabecera: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: TOKENS.spacing.sm,
  },
  titulo: { ...T.headline, color: C.textPrimary },
  tituloIncrustado: { ...T.label, color: C.textMuted },
  cifra: { ...T.callout, color: C.textSecondary, fontVariant: ['tabular-nums'] },
  barra: { marginTop: TOKENS.spacing.sm },
  cifraIncrustada: { marginTop: TOKENS.spacing.xs },
  filaCumplida: { flexDirection: 'row', alignItems: 'center', gap: TOKENS.spacing.xs, marginTop: TOKENS.spacing.xs },
  textoCumplida: { ...T.caption, color: C.accent },
  textoNeutro: { ...T.caption, color: C.textSecondary, marginTop: TOKENS.spacing.xs },
  filaBotones: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: TOKENS.spacing.sm,
    marginTop: TOKENS.spacing.ms,
  },
  filaBotonesIncrustada: { justifyContent: 'flex-start' },
});
