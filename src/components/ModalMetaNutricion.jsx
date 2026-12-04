/**
 * Meta diaria de kcal y macros: automática desde el perfil o propia (Spec 028, RF-4).
 */
import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import ModalAccesible from './ModalAccesible';
import { Text, TextInput } from './base/Texto';
import { TOKENS } from '../theme/tokens';
import { useSafeInsets } from '../utils/useSafeInsets';
import { LIMITES_META_NUTRICION } from '../services/storage';
import { anunciarError } from '../utils/accesibilidad';
import {
  TEXTO_CONSULTAR_MEDICO,
  consultarMedico,
  esMenorConPerfilReal,
  kcalMinimaMetaPropia,
  reescalarMacros,
} from '../utils/metaNutricional';
import { estilosFormulario as styles } from './nutricion/estilosFormulario';
import { Chip, Tocable } from './base';
import { METAS_AGUA_ML } from '../utils/metaAgua';
import { useConfirmarDescarte } from '../utils/useConfirmarDescarte';

/** «2,5 L» para las opciones del agua (Spec 073). */
const litros = (ml) => `${String(ml / 1000).replace('.', ',')} L`;
const litrosLeidos = (ml) => `${String(ml / 1000).replace('.', ',')} litros`;

export const TEXTO_METAS_MEDICO = '¿Tu médico te dio metas? Escríbelas aquí';

const CAMPOS = [
  { clave: 'calorias', titulo: 'Calorías (kcal)', etiqueta: 'Meta de calorías en kilocalorías' },
  { clave: 'proteinas', titulo: 'Proteínas (g)', etiqueta: 'Meta de proteínas en gramos' },
  { clave: 'carbohidratos', titulo: 'Carbohidr. (g)', etiqueta: 'Meta de carbohidratos en gramos' },
  { clave: 'grasas', titulo: 'Grasas (g)', etiqueta: 'Meta de grasas en gramos' },
];

const aNumero = (texto) => Number(String(texto ?? '').replace(',', '.').trim());

/** Devuelve el mensaje de error o '' si los valores están en rango. */
export function validarMetaEditada(valores, { kcalMin } = {}) {
  const kcal = aNumero(valores.calorias);
  const { calorias: lk, macro: lm } = LIMITES_META_NUTRICION;
  // Spec 274 (CA-2): un menor no baja del 90 % de su gasto.
  const min = Number.isFinite(kcalMin) ? kcalMin : lk.min;
  if (kcal < min && min > lk.min) {
    return `Por tener menos de 18 años, la meta no baja de ${min} kcal.`;
  }
  if (!Number.isFinite(kcal) || kcal < lk.min || kcal > lk.max) {
    return `Las calorías deben estar entre ${lk.min} y ${lk.max}.`;
  }
  const fuera = ['proteinas', 'carbohidratos', 'grasas'].some((k) => {
    const n = aNumero(valores[k]);
    return String(valores[k] ?? '').trim() === '' || !Number.isFinite(n) || n < lm.min || n > lm.max;
  });
  return fuera ? `Cada macro debe estar entre ${lm.min} y ${lm.max} g.` : '';
}

export default function ModalMetaNutricion({
  visible,
  metaActiva,
  metaAutomatica,
  onCerrar,
  onGuardar,
  onRecalcular,
  // Spec 073: el agua es parte de la meta diaria. null = automática.
  metaAguaGuardada = null,
  metaAguaAutomatica = 2000,
  metaAguaCargada = true,
  // Spec 144: con 60 años o más, nota «Consúltalo con tu médico» tras la meta automática.
  perfilUsuario = null,
}) {
  const insets = useSafeInsets();
  const [valores, setValores] = useState({
    calorias: String(metaActiva?.calorias ?? ''),
    proteinas: String(metaActiva?.proteinas ?? ''),
    carbohidratos: String(metaActiva?.carbohidratos ?? ''),
    grasas: String(metaActiva?.grasas ?? ''),
  });
  // Spec 274 (CA-2, CA-3): mínimo de la meta propia para menores (sin estado, del perfil).
  const menor = esMenorConPerfilReal(perfilUsuario);
  const kcalMin = menor ? kcalMinimaMetaPropia(perfilUsuario) : undefined;
  // Spec 096 (M3): foto de las cifras al abrir para saber si hay cambios (sin leer refs en el render).
  const [valoresAlAbrir] = useState(() => valores);
  const [error, setError] = useState('');
  const [aguaElegida, setAguaElegida] = useState(metaAguaGuardada);
  // Si el editor se abrió antes de que llegara la meta de agua, se toma al llegar (si no se tocó).
  const [aguaTocada, setAguaTocada] = useState(false);
  const [cargaPrevia, setCargaPrevia] = useState(metaAguaCargada);
  if (metaAguaCargada && !cargaPrevia) {
    setCargaPrevia(true);
    if (!aguaTocada) setAguaElegida(metaAguaGuardada);
  }
  const elegirAgua = (ml) => {
    setAguaTocada(true);
    setAguaElegida(ml);
  };
  const hayCambios =
    CAMPOS.some(({ clave }) => String(valores[clave]).trim() !== valoresAlAbrir[clave].trim()) ||
    (aguaTocada && aguaElegida !== metaAguaGuardada);
  const pedirCierre = useConfirmarDescarte({ hayCambios, onCerrar });
  // Valores con los que se abrió: si no se tocan, las calorías se quedan como estaban (automáticas o propias).
  const inicialesRef = useRef(null);
  if (inicialesRef.current === null) {
    inicialesRef.current = {
      calorias: String(metaActiva?.calorias ?? ''),
      proteinas: String(metaActiva?.proteinas ?? ''),
      carbohidratos: String(metaActiva?.carbohidratos ?? ''),
      grasas: String(metaActiva?.grasas ?? ''),
    };
  }
  const [guardando, setGuardando] = useState(false);
  const guardandoRef = useRef(false);
  // Reparto del que parte el reescalado al cambiar las kcal (Spec 029, CA-4).
  const baseRef = useRef({
    calorias: Number(metaActiva?.calorias),
    proteinas: Number(metaActiva?.proteinas),
    carbohidratos: Number(metaActiva?.carbohidratos),
    grasas: Number(metaActiva?.grasas),
  });

  const cambiarCampo = (clave, texto) => {
    setError('');
    const siguiente = { ...valores, [clave]: texto };
    if (clave === 'calorias') {
      const macros = reescalarMacros(baseRef.current, aNumero(texto));
      setValores(
        macros
          ? {
              ...siguiente,
              proteinas: String(macros.proteinas),
              carbohidratos: String(macros.carbohidratos),
              grasas: String(macros.grasas),
            }
          : siguiente
      );
      return;
    }
    // Un macro editado a mano pasa a ser la base. Solo se toman unas kcal en rango
    // para que un valor parcial («5») no deforme el reparto.
    const kcal = aNumero(siguiente.calorias);
    const { min, max } = LIMITES_META_NUTRICION.calorias;
    baseRef.current = {
      calorias: Number.isFinite(kcal) && kcal >= min && kcal <= max ? kcal : baseRef.current.calorias,
      proteinas: aNumero(siguiente.proteinas),
      carbohidratos: aNumero(siguiente.carbohidratos),
      grasas: aNumero(siguiente.grasas),
    };
    setValores(siguiente);
  };

  const ejecutar = async (meta) => {
    if (guardandoRef.current) return;
    guardandoRef.current = true;
    setGuardando(true);
    try {
      await onGuardar?.(meta);
    } finally {
      guardandoRef.current = false;
      setGuardando(false);
    }
  };

  const guardarPropia = () => {
    const tocada = ['calorias', 'proteinas', 'carbohidratos', 'grasas'].some(
      (k) => String(valores[k]) !== inicialesRef.current[k]
    );
    // Spec 073: cambiar solo el agua no convierte en propia una meta automática.
    if (!tocada) {
      setError('');
      ejecutar({ meta: null, aguaMl: aguaElegida });
      return;
    }
    const mensaje = validarMetaEditada(valores, { kcalMin });
    if (mensaje) {
      setError(mensaje);
      anunciarError(mensaje);
      return;
    }
    setError('');
    ejecutar({
      meta: {
        modo: 'manual',
        calorias: Math.round(aNumero(valores.calorias)),
        proteinas: Math.round(aNumero(valores.proteinas)),
        carbohidratos: Math.round(aNumero(valores.carbohidratos)),
        grasas: Math.round(aNumero(valores.grasas)),
      },
      aguaMl: aguaElegida,
    });
  };

  return (
    <ModalAccesible visible={visible} transparent animationType="fade" onRequestClose={pedirCierre}>
      {/* Spec 029: el inset inferior no se usa; en Android edge-to-edge puede incluir el teclado. */}
      <View style={[styles.backdrop, { paddingTop: insets.top + TOKENS.spacing.md }]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardContainer}
        >
          <View
            style={styles.tarjetaModal}
          >
            <View style={styles.cabecera}>
              <Text style={styles.tituloCabecera} accessibilityRole="header" aria-level={2}>
                Meta diaria
              </Text>
              <Tocable
                accessibilityRole="button"
                accessibilityLabel="Cerrar sin guardar"
                style={styles.botonCerrar}
                onPress={pedirCierre}
              >
                <Feather name="x" size={20} color={TOKENS.colors.textSecondary} />
              </Tocable>
            </View>

            <ScrollView
              style={styles.scrollArea}
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <Text style={styles.textoAyuda}>
                {/* Spec 093: sin perfil completo no hay meta automática que enseñar. */}
                {metaAutomatica
                  ? `Automática según tu perfil: ${metaAutomatica.calorias ?? 0} kcal · P ${
                      metaAutomatica.proteinas ?? 0
                    } g · C ${metaAutomatica.carbohidratos ?? 0} g · G ${metaAutomatica.grasas ?? 0} g. `
                  : // Spec 152 (CA-1): sin repetir «Completa tu perfil» (vive solo en Inicio).
                    'La meta automática sale de tu perfil, que aún no está completo. '}
                Estimación orientativa, no es consejo médico.
              </Text>
              {consultarMedico(perfilUsuario) ? (
                <Text style={styles.textoAyuda} testID="linea-consultar-medico">
                  {TEXTO_CONSULTAR_MEDICO}
                </Text>
              ) : null}

              <Tocable
                accessibilityRole="button"
                accessibilityLabel="Usar meta automática"
                aria-disabled={guardando || undefined}
                style={styles.enlace}
                onPress={() => ejecutar({ meta: { modo: 'auto' }, aguaMl: null })}
                disabled={guardando}
              >
                <Text style={styles.textoEnlace}>Usar meta automática</Text>
              </Tocable>
              {/* Spec 069: recalcular con las preguntas de actividad, días, ritmo, proteína y grasa. */}
              {typeof onRecalcular === 'function' ? (
                <Tocable
                  accessibilityRole="button"
                  accessibilityLabel="Recalcular con preguntas"
                  aria-disabled={guardando || undefined}
                  style={styles.enlace}
                  onPress={onRecalcular}
                  disabled={guardando}
                >
                  <Text style={styles.textoEnlace}>Recalcular con preguntas</Text>
                </Tocable>
              ) : null}

              {/* Spec 123 (RF-6): las metas que dio el médico van en la meta propia (kcal, macros y agua). */}
              <Text style={styles.textoAyuda} testID="linea-metas-medico">
                {TEXTO_METAS_MEDICO}
              </Text>
              <Text style={styles.etiquetaCampo}>Meta propia</Text>
              {menor ? (
                <Text style={styles.textoAyuda} testID="linea-meta-menor">
                  {`Tienes menos de 18 años: tu meta no baja de ${kcalMin} kcal. Antes de hacer dieta, consúltalo con un profesional de la salud.`}
                </Text>
              ) : null}
              <View style={styles.gridMacros}>
                {CAMPOS.map((campo) => (
                  <View key={campo.clave} style={styles.cajaMacro}>
                    <Text style={styles.etiquetaMacroInput}>{campo.titulo}</Text>
                    <TextInput
                      accessibilityLabel={campo.etiqueta}
                      style={styles.inputMacro}
                      keyboardType="number-pad"
                      value={valores[campo.clave]}
                      onChangeText={(texto) => cambiarCampo(campo.clave, texto)}
                    />
                  </View>
                ))}
              </View>

              <Text style={styles.etiquetaCampo}>Agua</Text>
              <View style={styles.filaAgua} accessibilityRole="radiogroup" accessibilityLabel="Meta de agua">
                <Chip
                  etiqueta={`Automática (${litros(metaAguaAutomatica)})`}
                  etiquetaAccesible={`Agua: automática, ${litrosLeidos(metaAguaAutomatica)}`}
                  seleccionado={aguaElegida === null}
                  onPress={() => elegirAgua(null)}
                />
                {METAS_AGUA_ML.map((ml) => (
                  <Chip
                    key={ml}
                    etiqueta={litros(ml)}
                    etiquetaAccesible={`Agua: ${litrosLeidos(ml)}`}
                    seleccionado={aguaElegida === ml}
                    onPress={() => elegirAgua(ml)}
                  />
                ))}
              </View>
              {error ? (
                <View style={styles.bloqueError}>
                  <Feather name="alert-circle" size={14} color={TOKENS.colors.danger} />
                  <Text style={styles.textoError}>{error}</Text>
                </View>
              ) : null}
            </ScrollView>

            <View style={styles.footerAcciones}>
              <Tocable
                accessibilityRole="button"
                accessibilityLabel="Cancelar"
                style={styles.botonSecundario}
                onPress={pedirCierre}
              >
                <Text style={styles.textoBotonSecundario}>Cancelar</Text>
              </Tocable>
              <Tocable
                accessibilityRole="button"
                accessibilityLabel="Guardar meta"
                aria-disabled={guardando || !metaAguaCargada || undefined}
                aria-busy={guardando || undefined}
                style={[styles.botonPrimario, (guardando || !metaAguaCargada) && styles.botonDeshabilitado]}
                onPress={guardarPropia}
                disabled={guardando || !metaAguaCargada}
                estiloDesactivado={false}
              >
                <Text style={[styles.textoBotonPrimario, (guardando || !metaAguaCargada) && styles.textoDeshabilitado]}>Guardar meta</Text>
              </Tocable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </ModalAccesible>
  );
}
