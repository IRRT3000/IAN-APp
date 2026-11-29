/**
 * Nota fija por ejercicio en Live Mode (Spec 062, RF-3 y RF-4).
 * La nota vive aparte del borrador de la sesión: se guarda al momento con
 * `guardarNotaEjercicio` y no depende de terminar la serie ni de descartar la sesión.
 */
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Text, TextInput } from '../base/Texto';
import Boton from '../base/Boton';
import Pulsable from '../base/Pulsable';
import { TOKENS } from '../../theme/tokens';
import {
  MAX_LARGO_NOTA_EJERCICIO,
  cargarNotasEjercicio,
  guardarNotaEjercicio,
} from '../../services/storage';
import { normalizarNombre } from '../../utils/progresoEjercicio';
import { anunciar } from '../../utils/accesibilidad';
import { mostrarAlerta } from '../../utils/alertUtils';
import { useConfirmarDescarte } from '../../utils/useConfirmarDescarte';

const C = TOKENS.colors;

export default function NotaEjercicio({ nombre }) {
  const [nota, setNota] = useState(null);
  const [cargada, setCargada] = useState(false);
  const [editando, setEditando] = useState(false);
  const [borrador, setBorrador] = useState('');
  const [guardando, setGuardando] = useState(false);

  // Al cambiar de ejercicio se reinicia el estado durante el render (patrón de React
  // para ajustar el estado a una prop) y el efecto de abajo vuelve a cargar.
  const [nombreEstado, setNombreEstado] = useState(nombre);
  if (nombreEstado !== nombre) {
    setNombreEstado(nombre);
    setNota(null);
    setCargada(false);
    setEditando(false);
    setBorrador('');
    setGuardando(false);
  }

  // Defensas contra respuestas asíncronas tardías: el componente pudo desmontarse,
  // el ejercicio pudo cambiar o un guardado pudo llegar antes que la carga.
  const montadoRef = useRef(true);
  const nombreRef = useRef(nombre);
  const peticionRef = useRef(0);

  useEffect(() => {
    montadoRef.current = true;
    return () => {
      montadoRef.current = false;
    };
  }, []);

  useEffect(() => {
    nombreRef.current = nombre;
    peticionRef.current += 1;
    const peticion = peticionRef.current;

    const vigente = () =>
      montadoRef.current && peticionRef.current === peticion && nombreRef.current === nombre;

    (async () => {
      let texto = null;
      try {
        const notas = await cargarNotasEjercicio();
        texto = notas[normalizarNombre(nombre)]?.texto ?? null;
      } catch {
        texto = null; // Si falla la carga se muestra «Añadir nota».
      }
      if (!vigente()) return;
      // Solo cambia la nota guardada: el texto que se esté editando nunca se pisa.
      setNota(texto);
      setCargada(true);
    })();
  }, [nombre]);

  const empezarEdicion = () => {
    setBorrador(nota ?? '');
    setEditando(true);
  };

  const cancelar = () => {
    // Vuelve a la nota guardada sin guardar nada.
    setBorrador('');
    setEditando(false);
  };
  // Spec 096: «Cancelar» pregunta si el borrador cambió (antes, Spec 062, se descartaba sin preguntar).
  const pedirCancelar = useConfirmarDescarte({ hayCambios: editando && borrador !== (nota ?? ''), onCerrar: cancelar });

  const guardar = async () => {
    if (guardando) return;
    const nombreAlGuardar = nombre;
    // Un guardado invalida cualquier carga que siga en vuelo.
    peticionRef.current += 1;
    const peticion = peticionRef.current;
    setGuardando(true);
    try {
      const notas = await guardarNotaEjercicio(nombreAlGuardar, borrador);
      if (!montadoRef.current || nombreRef.current !== nombreAlGuardar || peticionRef.current !== peticion) {
        return;
      }
      const texto = notas[normalizarNombre(nombreAlGuardar)]?.texto ?? null;
      setNota(texto);
      setCargada(true);
      setEditando(false);
      setBorrador('');
      anunciar(texto ? 'Nota guardada' : 'Nota borrada');
    } catch {
      if (!montadoRef.current || nombreRef.current !== nombreAlGuardar) return;
      // El texto se conserva en el campo para reintentar.
      mostrarAlerta('No se pudo guardar la nota', 'Inténtalo de nuevo en un momento.');
    } finally {
      if (montadoRef.current && nombreRef.current === nombreAlGuardar) setGuardando(false);
    }
  };

  if (editando) {
    return (
      <View style={styles.contenedor}>
        <TextInput
          accessibilityLabel="Nota del ejercicio"
          value={borrador}
          onChangeText={setBorrador}
          maxLength={MAX_LARGO_NOTA_EJERCICIO}
          multiline
          autoFocus
          placeholder="Ej.: asiento en 4, agarre ancho"
          placeholderTextColor={C.textMuted}
          style={styles.campo}
        />
        <Text
          style={styles.contador}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          aria-hidden
        >
          {`${borrador.length}/${MAX_LARGO_NOTA_EJERCICIO}`}
        </Text>
        <View style={styles.filaAcciones}>
          <Boton variante="fantasma" texto="Cancelar" onPress={pedirCancelar} deshabilitado={guardando} />
          <Boton
            variante="secundario"
            icono="check"
            texto="Guardar"
            etiqueta="Guardar nota"
            onPress={guardar}
            deshabilitado={guardando}
          />
        </View>
      </View>
    );
  }

  if (!cargada) return null;

  if (nota) {
    return (
      <Pulsable
        accessibilityRole="button"
        accessibilityLabel={`Nota del ejercicio: ${nota}. Editar`}
        onPress={empezarEdicion}
        contenedorStyle={styles.contenedor}
        style={({ pressed }) => [styles.filaNota, pressed && styles.filaNotaPulsada]}
      >
        <Feather name="edit-3" size={16} color={C.textSecondary} style={styles.iconoNota} />
        <Text style={styles.textoNota}>{nota}</Text>
      </Pulsable>
    );
  }

  return (
    <View style={styles.contenedor}>
      <Boton
        variante="fantasma"
        icono="edit-3"
        texto="Añadir nota"
        etiqueta="Añadir nota al ejercicio"
        onPress={empezarEdicion}
        style={styles.botonAnadir}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { marginTop: TOKENS.spacing.ms },
  filaNota: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    minHeight: TOKENS.touchTarget.minSize,
    paddingVertical: TOKENS.spacing.ms,
    paddingHorizontal: TOKENS.spacing.ms,
    borderRadius: TOKENS.radii.md,
    backgroundColor: C.surfaceElevated,
  },
  filaNotaPulsada: { backgroundColor: C.surfaceInteractive },
  iconoNota: { marginTop: 2, marginRight: TOKENS.spacing.sm },
  textoNota: { ...TOKENS.typography.callout, color: C.textSecondary, flexShrink: 1 },
  botonAnadir: { alignSelf: 'flex-start', marginLeft: -TOKENS.spacing.md },
  campo: {
    ...TOKENS.typography.body,
    color: C.textPrimary,
    backgroundColor: C.surfaceElevated,
    borderWidth: TOKENS.borders.width,
    borderColor: C.borderControl,
    borderRadius: TOKENS.radii.md,
    paddingHorizontal: TOKENS.spacing.ms,
    paddingVertical: TOKENS.spacing.ms,
    minHeight: 88,
    textAlignVertical: 'top',
  },
  contador: {
    ...TOKENS.typography.caption,
    color: C.textMuted,
    alignSelf: 'flex-end',
    marginTop: TOKENS.spacing.xs,
    fontVariant: ['tabular-nums'],
  },
  filaAcciones: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: TOKENS.spacing.sm,
    marginTop: TOKENS.spacing.sm,
  },
});
