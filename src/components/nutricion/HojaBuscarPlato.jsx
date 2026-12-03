/**
 * Hoja «Buscar plato» (Spec 122, RF-1, RF-4 y RF-5).
 * - Buscador con Mis comidas arriba, después los platos comunes (8 frecuentes sin texto) y, con texto, la fila
 *   «Calcular "<texto>" con IA» (`BotonIA`: sin clave sale apagada y nunca llama a `onCalcularConIA`).
 * - «Editar Mis comidas» muestra «Quitar» en cada fila. B2: el aviso global de «Deshacer» quedaría detrás del
 *   modal, así que la fila se cambia en su sitio por «Quitada · Deshacer» durante 5 s, con su propio temporizador.
 *   Quitar se guarda al momento; si la hoja se cierra antes, la comida ya está quitada.
 * - Spec 140: con texto, entre Mis comidas y la lista común, la sección «De tu historial» (prop `historial`).
 * - Sin `cerrarConEscape` (INC-035/039/040): el Escape de RNW ya cierra la hoja de arriba.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import ModalAccesible from '../ModalAccesible';
import { Text, TextInput } from '../base/Texto';
import { Boton, BotonIA, Pulsable, Tocable } from '../base';
import { TOKENS } from '../../theme/tokens';
import { useSafeInsets } from '../../utils/useSafeInsets';
import { estilosFormulario as styles } from './estilosFormulario';
import { buscarPlatos } from '../../utils/buscarPlatos';
import { factorParaPlato, separarCantidadYPlato } from '../../utils/cantidadPlato';
import { quitarDeMisComidas, restaurarEnMisComidas } from '../../services/misComidas';
import { anunciar } from '../../utils/accesibilidad';
import { mostrarAlerta } from '../../utils/alertUtils';

export const MS_DESHACER_QUITAR = 5000;
export const TEXTO_SIN_RESULTADOS = 'No está en la lista. Prueba con otra palabra o calcúlalo con IA.';
const C = TOKENS.colors;
const T = TOKENS.typography;

/** «1 plato mediano, unos 350 g» → «1 plato mediano». */
const porcionCorta = (porcion) => String(porcion || '').split(',')[0].trim();

export const etiquetaResultado = (r) => {
  if (r.origen === 'mias') return `${r.nombre}, ${r.kcal} kilocalorías, de Mis comidas`;
  // Spec 140 (CA-5): lo que ya comiste no es aproximado.
  if (r.origen === 'historial') return `${r.nombre}, ${r.kcal} kilocalorías, de tu historial`;
  if (r.origen === 'frecuente') return `${r.nombre}, ${r.kcal} kilocalorías, de lo que más comes`;
  return `${r.nombre}, ${porcionCorta(r.porcion)}, unas ${r.kcal} kilocalorías, aproximado`;
};

function FilaResultado({ resultado, onPress }) {
  const comun = resultado.origen === 'comun';
  const detalle = comun ? `${porcionCorta(resultado.porcion)} · ≈ ${resultado.kcal} kcal` : `${resultado.kcal} kcal`;
  return (
    <Pulsable
      accessibilityRole="button"
      accessibilityLabel={etiquetaResultado(resultado)}
      onPress={() => onPress?.(resultado)}
      style={({ pressed }) => [propios.fila, pressed && propios.filaPulsada]}
    >
      <View style={propios.textosFila}>
        <Text style={propios.nombre}>{resultado.nombre}</Text>
        <Text style={propios.detalle}>{detalle}</Text>
        {comun ? <Text style={propios.etiquetaAprox}>aproximado</Text> : null}
      </View>
      <Feather name="plus" size={18} color={C.textSecondary} />
    </Pulsable>
  );
}

export default function HojaBuscarPlato({
  visible,
  misComidas = [],
  historial = [],
  onCerrar,
  onElegir,
  onCalcularConIA,
  onIrAConfiguracion,
  onCambioMisComidas,
}) {
  const insets = useSafeInsets();
  const [texto, setTexto] = useState('');
  const [editando, setEditando] = useState(false);
  // B2: filas de la edición, con las quitadas en su sitio mientras se pueden deshacer.
  const [filasEdicion, setFilasEdicion] = useState([]);
  const temporizadores = useRef(new Map());
  const montadoRef = useRef(true);

  const limpiarTemporizadores = () => {
    temporizadores.current.forEach((t) => clearTimeout(t));
    temporizadores.current.clear();
  };
  useEffect(
    () => () => {
      montadoRef.current = false;
      limpiarTemporizadores();
    },
    []
  );
  useEffect(() => {
    if (!visible) limpiarTemporizadores();
  }, [visible]);

  const consulta = texto.trim();
  // Spec 159 (CA-4): «2 huevos» o «200 g pollo» busca por el nombre y lleva la porción a la hoja siguiente.
  const separado = useMemo(() => separarCantidadYPlato(consulta), [consulta]);
  const resultados = useMemo(
    () => buscarPlatos(separado.nombre, { misComidas, historial }),
    [separado, misComidas, historial]
  );
  const elegir = (resultado) => {
    const factor = factorParaPlato(separado, resultado);
    onElegir?.(factor === 1 ? resultado : { ...resultado, factorInicial: factor });
  };
  const mias = resultados.filter((r) => r.origen === 'mias');
  const delHistorial = resultados.filter((r) => r.origen === 'historial');
  const frecuentes = resultados.filter((r) => r.origen === 'frecuente');
  const comunes = resultados.filter((r) => r.origen === 'comun');
  const hayMisComidas = misComidas.length > 0;

  const empezarEdicion = () => {
    setFilasEdicion(misComidas.map((item) => ({ item, quitada: false })));
    setEditando(true);
  };
  const terminarEdicion = () => {
    limpiarTemporizadores();
    setFilasEdicion([]);
    setEditando(false);
  };

  const avisar = (mensaje) =>
    mostrarAlerta('Mis comidas', mensaje, [{ text: 'Entendido', style: 'cancel' }]);

  // Doble toque en «Quitar»: una sola eliminación por fila.
  const quitandoRef = useRef(new Set());
  const quitar = async (item) => {
    if (!item || quitandoRef.current.has(item.id)) return;
    if (filasEdicion.some((f) => f.item.id === item.id && f.quitada)) return;
    quitandoRef.current.add(item.id);
    try {
      const { lista, indice } = await quitarDeMisComidas(item.id);
      if (!montadoRef.current) return;
      onCambioMisComidas?.(lista);
      setFilasEdicion((filas) => filas.map((f) => (f.item.id === item.id ? { ...f, quitada: true, indice } : f)));
      anunciar('Quitada de Mis comidas');
      const anterior = temporizadores.current.get(item.id);
      if (anterior) clearTimeout(anterior);
      temporizadores.current.set(
        item.id,
        setTimeout(() => {
          temporizadores.current.delete(item.id);
          if (!montadoRef.current) return;
          setFilasEdicion((filas) => filas.filter((f) => f.item.id !== item.id));
        }, MS_DESHACER_QUITAR)
      );
    } catch (error) {
      avisar(error?.message || 'No se pudo quitar.');
    } finally {
      quitandoRef.current.delete(item.id);
    }
  };

  const deshacer = async (fila) => {
    const t = temporizadores.current.get(fila.item.id);
    if (t) clearTimeout(t);
    temporizadores.current.delete(fila.item.id);
    try {
      const lista = await restaurarEnMisComidas(fila.item, fila.indice);
      if (!montadoRef.current) return;
      onCambioMisComidas?.(lista);
      setFilasEdicion((filas) => filas.map((f) => (f.item.id === fila.item.id ? { item: f.item, quitada: false } : f)));
      anunciar(`${fila.item.nombre} recuperada`);
    } catch (error) {
      avisar(error?.message || 'No se pudo recuperar.');
    }
  };

  const tituloMias = (
    <View style={propios.filaEncabezado}>
      <Text style={propios.encabezado} accessibilityRole="header" aria-level={3}>
        Mis comidas
      </Text>
      <Boton
        variante="fantasma"
        tamano="mediano"
        texto={editando ? 'Listo' : 'Editar Mis comidas'}
        etiqueta={editando ? 'Listo, terminar de editar Mis comidas' : 'Editar Mis comidas'}
        onPress={editando ? terminarEdicion : empezarEdicion}
      />
    </View>
  );

  const bloqueEdicion = (
    <View>
      {tituloMias}
      {filasEdicion.length === 0 ? <Text style={propios.vacio}>No te quedan comidas guardadas.</Text> : null}
      {filasEdicion.map((fila) =>
        fila.quitada ? (
          <View key={fila.item.id} style={[propios.fila, propios.filaQuitada]}>
            <Text style={[propios.detalle, propios.textosFila]}>{`${fila.item.nombre} · Quitada`}</Text>
            <Boton
              variante="secundario"
              tamano="mediano"
              texto="Deshacer"
              etiqueta={`Deshacer: recuperar ${fila.item.nombre}`}
              onPress={() => deshacer(fila)}
            />
          </View>
        ) : (
          <View key={fila.item.id} style={propios.fila}>
            <View style={propios.textosFila}>
              <Text style={propios.nombre}>{fila.item.nombre}</Text>
              <Text style={propios.detalle}>{`${fila.item.kcal} kcal`}</Text>
            </View>
            <Boton
              variante="secundario"
              tamano="mediano"
              icono="trash-2"
              texto="Quitar"
              etiqueta={`Quitar ${fila.item.nombre} de Mis comidas`}
              onPress={() => quitar(fila.item)}
            />
          </View>
        )
      )}
    </View>
  );

  return (
    <ModalAccesible visible={visible} transparent animationType="fade" onRequestClose={onCerrar}>
      <View style={[styles.backdrop, { paddingTop: insets.top + TOKENS.spacing.md }]}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.keyboardContainer}>
          <View style={[styles.tarjetaModal, propios.tarjeta]}>
            <View style={styles.cabecera}>
              <Text style={styles.tituloCabecera} accessibilityRole="header" aria-level={2}>
                Buscar plato
              </Text>
              <Tocable
                accessibilityRole="button"
                accessibilityLabel="Cerrar la búsqueda"
                style={styles.botonCerrar}
                onPress={onCerrar}
              >
                <Feather name="x" size={20} color={C.textSecondary} />
              </Tocable>
            </View>
            {editando ? null : (
              <TextInput
                accessibilityLabel="Buscar plato"
                style={[styles.inputSimple, propios.buscador]}
                value={texto}
                onChangeText={setTexto}
                autoFocus
                autoCorrect={false}
                returnKeyType="search"
                maxLength={80}
                placeholder="Ej. arroz con pollo"
                placeholderTextColor={C.textMuted}
              />
            )}
            <ScrollView
              style={styles.scrollArea}
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {editando ? (
                bloqueEdicion
              ) : (
                <>
                  {mias.length > 0 || (hayMisComidas && !consulta) ? (
                    <View style={propios.seccion}>
                      {tituloMias}
                      {mias.map((r) => (
                        <FilaResultado key={`m-${r.id}`} resultado={r} onPress={elegir} />
                      ))}
                    </View>
                  ) : null}
                  {delHistorial.length > 0 ? (
                    <View style={propios.seccion}>
                      <Text style={[propios.encabezado, propios.encabezadoSolo]} accessibilityRole="header" aria-level={3}>
                        De tu historial
                      </Text>
                      {delHistorial.map((r) => (
                        <FilaResultado key={`h-${r.id}`} resultado={r} onPress={elegir} />
                      ))}
                    </View>
                  ) : null}
                  {frecuentes.length > 0 ? (
                    <View style={propios.seccion}>
                      <Text style={[propios.encabezado, propios.encabezadoSolo]} accessibilityRole="header" aria-level={3}>
                        Lo que más comes
                      </Text>
                      {frecuentes.map((r) => (
                        <FilaResultado key={`f-${r.id}`} resultado={r} onPress={elegir} />
                      ))}
                    </View>
                  ) : null}
                  {comunes.length > 0 ? (
                    <View style={propios.seccion}>
                      <Text style={[propios.encabezado, propios.encabezadoSolo]} accessibilityRole="header" aria-level={3}>
                        {consulta ? 'Platos comunes' : 'Platos frecuentes'}
                      </Text>
                      {comunes.map((r) => (
                        <FilaResultado key={`c-${r.id}`} resultado={r} onPress={elegir} />
                      ))}
                    </View>
                  ) : null}
                  {consulta && resultados.length === 0 ? (
                    <Text style={propios.vacio}>{TEXTO_SIN_RESULTADOS}</Text>
                  ) : null}
                  {consulta ? (
                    <BotonIA
                      variante="secundario"
                      texto={`Calcular "${consulta}" con IA`}
                      onPress={() => onCalcularConIA?.(consulta)}
                      onIrAConfiguracion={onIrAConfiguracion}
                      style={propios.botonIA}
                      testID="buscar-plato-ia"
                    />
                  ) : null}
                  <Text style={propios.nota}>Valores aproximados por porción típica.</Text>
                </>
              )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </ModalAccesible>
  );
}

const propios = StyleSheet.create({
  tarjeta: { flex: 1, maxHeight: 640 },
  buscador: { marginBottom: TOKENS.spacing.sm },
  seccion: { marginBottom: TOKENS.spacing.md },
  filaEncabezado: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: TOKENS.spacing.xs,
  },
  encabezado: { ...T.labelCategory, fontSize: TOKENS.fontSize.xs, color: C.textSecondary, flexShrink: 1 },
  encabezadoSolo: { marginVertical: TOKENS.spacing.sm },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.sm,
    minHeight: TOKENS.touchTarget.minSize,
    paddingVertical: TOKENS.spacing.sm,
    paddingHorizontal: TOKENS.spacing.sm,
    borderRadius: TOKENS.radii.md,
    borderBottomWidth: TOKENS.borders.width,
    borderBottomColor: C.borderSubtle,
  },
  filaPulsada: { backgroundColor: C.surfaceInteractive },
  filaQuitada: { backgroundColor: C.surfaceElevated },
  textosFila: { flex: 1, minWidth: 0 },
  nombre: { ...T.callout, fontWeight: '600', color: C.textPrimary },
  detalle: { ...T.caption, color: C.textSecondary, fontVariant: ['tabular-nums'] },
  etiquetaAprox: {
    ...T.caption,
    color: C.textMuted,
    borderWidth: TOKENS.borders.width,
    borderColor: C.borderDefault,
    borderRadius: TOKENS.radii.sm,
    paddingHorizontal: TOKENS.spacing.xs,
    alignSelf: 'flex-start',
    marginTop: 2,
  },
  vacio: { ...T.callout, color: C.textSecondary, marginVertical: TOKENS.spacing.md },
  botonIA: { marginTop: TOKENS.spacing.sm },
  nota: { ...T.caption, color: C.textMuted, marginTop: TOKENS.spacing.md },
});
