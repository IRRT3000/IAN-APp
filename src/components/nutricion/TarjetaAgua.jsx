/**
 * Sección «Agua» de la meta diaria de Nutrición (Spec 063; meta automática y dentro de la meta diaria en la Spec 073).
 * Lee y guarda el agua del día directamente en storage (`cargarAgua` y `sumarAgua`). La meta de agua la carga
 * NutricionView y llega por props: `metaGuardada` (null = automática) se resuelve con el perfil.
 * Con `incrustada` se pinta sin tarjeta propia, como una sección más del bloque de la meta diaria.
 */
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../base/Texto';
import { Feather } from '@expo/vector-icons';
import Boton from '../base/Boton';
import BarraProgreso from '../base/BarraProgreso';
import Tarjeta from '../base/Tarjeta';
import { TOKENS } from '../../theme/tokens';
import { MAX_AGUA_ML, cargarAgua, sumarAgua } from '../../services/storage';
import { META_AGUA_POR_DEFECTO } from '../../services/preferenciaMetaAgua';
import { resolverMetaAgua } from '../../utils/metaNutricional';
import { vibrarExito } from '../../services/haptics';
import { anunciar } from '../../utils/accesibilidad';
import { mostrarAlerta } from '../../utils/alertUtils';

const C = TOKENS.colors;
const T = TOKENS.typography;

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

export default function TarjetaAgua({ fecha, perfil = null, metaGuardada = null, metaCargada = true, incrustada = false }) {
  const [ml, setMl] = useState(0);
  const [cargado, setCargado] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const meta = resolverMetaAgua(metaGuardada, perfil);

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

  const cambiar = async (delta) => {
    if (guardandoRef.current || !listo) return;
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

  const texto = textoAgua(ml, meta);
  const bloqueado = guardando || !listo;

  const contenido = (
    <>
      <View style={styles.cabecera}>
        <Text style={incrustada ? styles.tituloIncrustado : styles.titulo}>Agua</Text>
        <Text style={styles.cifra}>{texto}</Text>
      </View>
      <BarraProgreso valor={ml} meta={meta} etiquetaAccesible={`Agua: ${texto}`} color={C.dato.agua} style={styles.barra} />
      {listo && meta > 0 && ml >= meta ? (
        <View style={styles.filaCumplida}>
          <Feather name="check" size={14} color={C.accent} />
          <Text style={styles.textoCumplida}>Meta cumplida</Text>
        </View>
      ) : null}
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
    </>
  );

  return incrustada ? <View style={styles.seccion}>{contenido}</View> : <Tarjeta>{contenido}</Tarjeta>;
}

const styles = StyleSheet.create({
  // Dentro de la meta diaria: separada de los macros por un borde fino.
  seccion: {
    marginTop: TOKENS.spacing.md,
    paddingTop: TOKENS.spacing.md,
    borderTopWidth: TOKENS.borders.width,
    borderTopColor: C.borderSubtle,
  },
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
  filaCumplida: { flexDirection: 'row', alignItems: 'center', gap: TOKENS.spacing.xs, marginTop: TOKENS.spacing.xs },
  textoCumplida: { ...T.caption, color: C.accent },
  filaBotones: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: TOKENS.spacing.sm,
    marginTop: TOKENS.spacing.ms,
  },
});
