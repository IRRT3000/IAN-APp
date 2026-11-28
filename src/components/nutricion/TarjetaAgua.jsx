/**
 * Tarjeta «Agua» de Nutrición (Spec 063, RF-3 y RF-4; meta configurable en la Spec 066).
 * Lee y guarda directamente en storage (`cargarAgua` y `sumarAgua`): el agua no afecta a
 * ninguna otra vista, así que el estado no sube a `App.js`. La meta vive en las preferencias.
 */
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '../base/Texto';
import Boton from '../base/Boton';
import BarraProgreso from '../base/BarraProgreso';
import Tarjeta from '../base/Tarjeta';
import Chip from '../base/Chip';
import { HIT_SLOP_META } from '../TarjetaMotivacion';
import { TOKENS } from '../../theme/tokens';
import { MAX_AGUA_ML, cargarAgua, sumarAgua } from '../../services/storage';
import { META_AGUA_POR_DEFECTO, METAS_AGUA_ML, cargarMetaAgua, guardarMetaAgua } from '../../services/preferenciaMetaAgua';
import { vibrarExito } from '../../services/haptics';
import { anunciar } from '../../utils/accesibilidad';
import { mostrarAlerta } from '../../utils/alertUtils';

const C = TOKENS.colors;
const T = TOKENS.typography;

/** Meta por defecto (2 L). La meta elegida vive en las preferencias (Spec 066). */
export { META_AGUA_POR_DEFECTO };
export const VASO_ML = 250;

/** «250 ml» por debajo de 1 L; desde 1 L, litros con coma y como mucho dos decimales («1,25 L»). */
export const formatearCantidadAgua = (ml) => {
  const valor = Math.max(0, Number(ml) || 0);
  if (valor < 1000) return `${valor} ml`;
  const litros = (valor / 1000).toFixed(2).replace(/\.?0+$/, '').replace('.', ',');
  return `${litros} L`;
};

/** Cadena común de la cifra, el anuncio y la barra: «250 ml de 2 L». */
export const textoAgua = (ml, meta = META_AGUA_POR_DEFECTO) =>
  `${formatearCantidadAgua(ml)} de ${formatearCantidadAgua(meta)}`;

export default function TarjetaAgua({ fecha }) {
  const [ml, setMl] = useState(0);
  const [cargado, setCargado] = useState(false);
  const [guardando, setGuardando] = useState(false);
  // Mientras la meta carga se usa 2 L, así la tarjeta no cambia de alto (Spec 066).
  const [meta, setMeta] = useState(META_AGUA_POR_DEFECTO);
  const [eligiendo, setEligiendo] = useState(false);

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
  // Si la persona ya eligió una meta, la carga inicial (que puede llegar tarde) no la pisa.
  const metaElegidaRef = useRef(false);
  const guardandoMetaRef = useRef(false);

  useEffect(() => {
    montadoRef.current = true;
    return () => {
      montadoRef.current = false;
    };
  }, []);

  useEffect(() => {
    (async () => {
      const guardada = await cargarMetaAgua(); // Nunca lanza: ante un fallo devuelve 2000.
      if (!montadoRef.current || metaElegidaRef.current) return;
      setMeta(guardada);
    })();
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

  const cambiar = async (delta) => {
    if (guardandoRef.current || !cargado) return;
    const fechaAlGuardar = fecha;
    const previo = ml;
    guardandoRef.current = true;
    setGuardando(true);
    try {
      const mapa = await sumarAgua(fechaAlGuardar, delta);
      // Si el día cambió mientras se guardaba, la respuesta no se aplica a la tarjeta.
      if (!montadoRef.current || fechaRef.current !== fechaAlGuardar) return;
      // El guardado invalida cualquier carga en vuelo, que podría traer un valor anterior.
      peticionRef.current += 1;
      const nuevo = mapa[fechaAlGuardar] ?? 0;
      setMl(nuevo);
      setCargado(true);
      anunciar(`Agua: ${textoAgua(nuevo, meta)}`);
      const cruzaMeta = delta > 0 && previo < meta && nuevo >= meta;
      if (cruzaMeta && !celebradasRef.current.has(fechaAlGuardar)) {
        celebradasRef.current.add(fechaAlGuardar);
        vibrarExito();
      }
    } catch {
      if (!montadoRef.current) return;
      mostrarAlerta('No se pudo guardar el agua', 'Inténtalo de nuevo en un momento.');
    } finally {
      guardandoRef.current = false;
      if (montadoRef.current) setGuardando(false);
    }
  };

  const elegirMeta = async (nueva) => {
    if (guardandoMetaRef.current) return;
    // Se guarda aunque coincida con la que se ve: si la carga aún no llegó, lo elegido manda.
    guardandoMetaRef.current = true;
    try {
      await guardarMetaAgua(nueva);
      // Desde aquí, una carga inicial tardía ya no pisa la meta elegida.
      metaElegidaRef.current = true;
      if (!montadoRef.current) return;
      setMeta(nueva);
      setEligiendo(false);
      anunciar(`Meta de agua: ${formatearCantidadAgua(nueva)}`);
    } catch {
      if (!montadoRef.current) return;
      mostrarAlerta('No se pudo guardar la meta de agua', 'Inténtalo de nuevo en un momento.');
    } finally {
      guardandoMetaRef.current = false;
    }
  };

  const texto = textoAgua(ml, meta);
  const bloqueado = guardando || !cargado;

  return (
    <Tarjeta>
      <View style={styles.cabecera}>
        <Text style={styles.titulo}>Agua</Text>
        <View style={styles.ladoDerecho}>
          <Text style={styles.cifra}>{texto}</Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Cambiar meta de agua"
            aria-expanded={eligiendo}
            style={styles.botonMeta}
            hitSlop={HIT_SLOP_META}
            onPress={() => setEligiendo((v) => !v)}
          >
            <Text style={styles.textoBotonMeta}>Cambiar meta</Text>
          </TouchableOpacity>
        </View>
      </View>
      {eligiendo ? (
        <View style={styles.selector} accessibilityRole="radiogroup" accessibilityLabel="Meta diaria de agua">
          {METAS_AGUA_ML.map((opcion) => (
            <Chip
              key={opcion}
              rol="radio"
              etiqueta={formatearCantidadAgua(opcion)}
              seleccionado={opcion === meta}
              onPress={() => {
                elegirMeta(opcion);
              }}
            />
          ))}
        </View>
      ) : null}
      <BarraProgreso
        valor={ml}
        meta={meta}
        etiquetaAccesible={`Agua: ${texto}`}
        style={styles.barra}
      />
      <View style={styles.filaBotones}>
        <Boton
          variante="fantasma"
          texto={`− ${VASO_ML} ml`}
          etiqueta="Quitar un vaso de agua"
          onPress={() => {
            cambiar(-VASO_ML);
          }}
          deshabilitado={bloqueado || ml <= 0}
        />
        <Boton
          variante="secundario"
          texto={`+ ${VASO_ML} ml`}
          etiqueta={`Añadir un vaso de agua, ${VASO_ML} mililitros`}
          onPress={() => {
            cambiar(VASO_ML);
          }}
          deshabilitado={bloqueado || ml >= MAX_AGUA_ML}
        />
      </View>
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  cabecera: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: TOKENS.spacing.sm,
  },
  titulo: { ...T.headline, color: C.textPrimary },
  // La cifra y «Cambiar meta» van juntas a la derecha; si no caben, bajan a su propia línea.
  ladoDerecho: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'flex-end',
    columnGap: TOKENS.spacing.sm,
    flexShrink: 1,
  },
  // Mismo botón de texto que en TarjetaMotivacion (Spec 054).
  botonMeta: { minHeight: T.callout.lineHeight, justifyContent: 'center', paddingLeft: TOKENS.spacing.ms },
  textoBotonMeta: { ...T.callout, fontWeight: '600', color: C.textPrimary },
  selector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: TOKENS.spacing.sm,
    marginTop: TOKENS.spacing.sm,
  },
  cifra: { ...T.callout, color: C.textSecondary, fontVariant: ['tabular-nums'] },
  barra: { marginTop: TOKENS.spacing.sm },
  filaBotones: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: TOKENS.spacing.sm,
    marginTop: TOKENS.spacing.ms,
  },
});
