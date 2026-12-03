/**
 * Sección «Respaldo de datos» de Configuración (Spec 025).
 * Exporta todos los datos a un archivo y los restaura desde uno, con confirmación y feedback.
 */
import React, { useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, View } from 'react-native';
import Tocable from './base/Tocable';
import { Feather } from '@expo/vector-icons';
import { Text } from './base/Texto';
import { TOKENS } from '../theme/tokens';
import { mostrarAlerta } from '../utils/alertUtils';
import { anunciar } from '../utils/accesibilidad';
import { vibrarError, vibrarExito, vibrarSeleccionBascula } from '../services/haptics';
import { reproducirSonido } from '../services/sonidos';
import { elegirYLeerRespaldo, exportarRespaldo, restaurarRespaldo } from '../services/respaldo';
import { textoCreadoRespaldo } from '../utils/textoRespaldo';
import { alPulsarEspacio } from '../utils/teclaEspacio';

/** Spec 114 (RF-7): cómo pasar los datos a otro teléfono, en 4 pasos. */
export const PASOS_PASAR_RESPALDO = Object.freeze([
  'Toca «Exportar» y guarda el archivo. Marca «Incluir fotos» si también quieres llevarlas.',
  'Envíate ese archivo por correo, Drive o WhatsApp.',
  'En el teléfono nuevo, instala y abre IXN.',
  'Ve a Configuración, toca «Restaurar» y elige el archivo.',
]);
export const TEXTO_SIN_FOTOS = 'Sin fotos: tus fotos de físico y comida no se guardan en el respaldo.';

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

export const describirResumen = (resumen = {}) =>
  [
    plural(resumen.entrenamientos || 0, 'entrenamiento', 'entrenamientos'),
    plural(resumen.comidas || 0, 'comida', 'comidas'),
    plural(resumen.cambiosFisicos || 0, 'registro físico', 'registros físicos'),
    plural(resumen.sesionesEstudio || 0, 'sesión de estudio', 'sesiones de estudio'),
    plural(resumen.fotos || 0, 'foto', 'fotos'),
  ].join(', ');

/** Spec 105 (RF-d1): frase de los registros fuera de rango que no se restaurarán; '' si no hay. */
export const describirOmitidos = (omitidos = 0) =>
  omitidos > 0
    ? ` ${plural(omitidos, 'registro fuera de rango no se restaurará', 'registros fuera de rango no se restaurarán')}.`
    : '';

const avisarError = (titulo, mensaje) => {
  vibrarError();
  reproducirSonido('error');
  mostrarAlerta(titulo, mensaje);
};

/**
 * @param {{ onDatosRestaurados?: () => Promise<void> | void, onRestauradoInterno?: () => Promise<void> | void }} props
 *   onDatosRestaurados: recarga los datos de la app (App.js → sincronizarDatos).
 *   onRestauradoInterno: deja que el panel relea su propio estado (preferencias de sonido).
 */
export default function SeccionRespaldo({ onDatosRestaurados, onRestauradoInterno }) {
  const [incluirFotos, setIncluirFotos] = useState(false);
  const [ocupado, setOcupado] = useState(null); // 'exportar' | 'restaurar' | null
  const [pasosAbiertos, setPasosAbiertos] = useState(false);
  // Spec 197 (CA-1): en la web la descarga es silenciosa y Configuración tapa la pastilla de App; se dice aquí.
  const [descargado, setDescargado] = useState('');
  const enCursoRef = useRef(false);

  const empezar = (tipo) => {
    if (enCursoRef.current) return false;
    enCursoRef.current = true;
    setOcupado(tipo);
    return true;
  };
  const terminar = () => {
    enCursoRef.current = false;
    setOcupado(null);
  };

  const exportar = async () => {
    if (!empezar('exportar')) return;
    setDescargado('');
    try {
      const { fotosOmitidas = 0, nombre = '' } = (await exportarRespaldo({ incluirFotos })) || {};
      if (Platform.OS === 'web' && nombre) setDescargado(`Respaldo descargado: ${nombre}`);
      vibrarExito();
      reproducirSonido('exito');
      anunciar('Respaldo creado');
      if (fotosOmitidas > 0) {
        mostrarAlerta(
          'Respaldo creado',
          `${plural(fotosOmitidas, 'foto no cupo', 'fotos no cupieron')} en el respaldo por su tamaño. Todos tus registros sí se guardaron.`
        );
      }
    } catch (error) {
      avisarError('No se pudo crear el respaldo', error?.message || 'Intenta de nuevo.');
    } finally {
      terminar();
    }
  };

  const aplicar = async (validado) => {
    if (!empezar('restaurar')) return;
    try {
      await restaurarRespaldo(validado);
    } catch (error) {
      avisarError('No se pudo restaurar', error?.message || 'Tus datos siguen como estaban.');
      terminar();
      return;
    }
    // Los datos YA están escritos: si recargar la pantalla falla, no es un fallo de restauración.
    let recargado = true;
    try {
      if (typeof onRestauradoInterno === 'function') await onRestauradoInterno();
      if (typeof onDatosRestaurados === 'function') await onDatosRestaurados();
    } catch {
      recargado = false;
    }
    vibrarExito();
    reproducirSonido('exito');
    anunciar('Respaldo restaurado');
    mostrarAlerta(
      'Respaldo restaurado',
      recargado
        ? 'Tus datos se restauraron correctamente.'
        : 'Tus datos se restauraron. Cierra y vuelve a abrir la app para verlos.'
    );
    terminar();
  };

  const restaurar = async () => {
    if (!empezar('restaurar')) return;
    setDescargado('');
    let validado;
    try {
      validado = await elegirYLeerRespaldo();
    } catch (error) {
      terminar();
      avisarError('No se pudo leer el archivo', error?.message || 'Intenta con otro archivo.');
      return;
    }
    terminar();
    if (validado === null) return; // canceló el selector
    if (!validado.ok) {
      avisarError('Respaldo no válido', validado.error);
      return;
    }
    // Spec 106 (RF-8): «Respaldo del 29 de noviembre de 2026 a las 10:53».
    const fecha = validado.creado ? `Respaldo del ${textoCreadoRespaldo(validado.creado)}` : 'Respaldo';
    mostrarAlerta(
      'Restaurar respaldo',
      `${fecha}: ${describirResumen(validado.resumen)}.${describirOmitidos(validado.resumen?.omitidos)}\n\nReemplazará los datos actuales de este dispositivo. Tu clave de Gemini no cambia.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Restaurar', style: 'destructive', onPress: () => aplicar(validado) },
      ]
    );
  };

  const alternarFotos = () => {
    vibrarSeleccionBascula();
    setIncluirFotos((v) => !v);
  };

  return (
    <View style={styles.tarjeta}>
      <View style={styles.encabezado}>
        <Feather name="archive" size={16} color={TOKENS.colors.textSecondary} />
        <View style={styles.textos}>
          <Text style={styles.titulo}>Respaldo de datos</Text>
          <Text style={styles.descripcion}>
            Guarda una copia de tus datos o restáurala en otro dispositivo. Tu clave de Gemini no se incluye.
          </Text>
        </View>
      </View>

      {/* Spec 126 (RF-1): Pressable y no TouchableOpacity, que en RNW pisa `onKeyDown`; Espacio marca la casilla en la web. */}
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel="Incluir fotos en el respaldo"
        accessibilityHint="El archivo será más grande"
        aria-checked={incluirFotos}
        style={({ pressed }) => [styles.filaCasilla, pressed && styles.casillaPulsada]}
        onPress={alternarFotos}
        onKeyDown={alPulsarEspacio(alternarFotos)}
      >
        <View style={[styles.casilla, incluirFotos && styles.casillaMarcada]}>
          {incluirFotos ? <Feather name="check" size={14} color={TOKENS.colors.canvas} /> : null}
        </View>
        <Text style={styles.textoCasilla}>Incluir fotos (archivo más grande)</Text>
      </Pressable>
      {incluirFotos ? null : <Text style={styles.descripcion}>{TEXTO_SIN_FOTOS}</Text>}

      <View style={styles.filaBotones}>
        <Tocable
          accessibilityRole="button"
          accessibilityLabel="Exportar respaldo"
          aria-busy={ocupado === 'exportar'}
          aria-disabled={ocupado !== null}
          disabled={ocupado !== null}
          estiloDesactivado={false}
          style={[styles.boton, styles.botonPrimario, ocupado !== null && styles.botonInactivo]}
          onPress={exportar}
        >
          {ocupado === 'exportar' ? (
            <ActivityIndicator size="small" color={TOKENS.colors.canvas} />
          ) : (
            <Feather name="download" size={14} color={TOKENS.colors.canvas} />
          )}
          <Text style={[styles.textoBoton, styles.textoBotonPrimario]}>Exportar</Text>
        </Tocable>

        <Tocable
          accessibilityRole="button"
          accessibilityLabel="Restaurar respaldo"
          accessibilityHint="Reemplaza los datos actuales por los del archivo"
          aria-busy={ocupado === 'restaurar'}
          aria-disabled={ocupado !== null}
          disabled={ocupado !== null}
          estiloDesactivado={false}
          style={[styles.boton, styles.botonSecundario, ocupado !== null && styles.botonInactivo]}
          onPress={restaurar}
        >
          {ocupado === 'restaurar' ? (
            <ActivityIndicator size="small" color={TOKENS.colors.textPrimary} />
          ) : (
            <Feather name="upload" size={14} color={TOKENS.colors.textPrimary} />
          )}
          <Text style={styles.textoBoton}>Restaurar</Text>
        </Tocable>
      </View>
      {descargado ? (
        <Text style={styles.descargado} accessibilityLiveRegion="polite" aria-live="polite">
          {descargado}
        </Text>
      ) : null}

      {/* Spec 114 (RF-7): desplegable con los pasos para pasar los datos a otro teléfono. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Cómo pasar tus datos a otro teléfono"
        aria-expanded={pasosAbiertos}
        onPress={() => setPasosAbiertos((v) => !v)}
        style={({ pressed }) => [styles.filaDesplegable, pressed && styles.filaDesplegablePulsada]}
      >
        <Text style={styles.textoDesplegable}>Cómo pasar tus datos a otro teléfono</Text>
        <Feather name={pasosAbiertos ? 'chevron-up' : 'chevron-down'} size={16} color={TOKENS.colors.textSecondary} />
      </Pressable>
      {pasosAbiertos ? (
        <View role="list" style={styles.listaPasos} testID="pasos-pasar-respaldo">
          {PASOS_PASAR_RESPALDO.map((paso, i) => (
            <View key={paso} role="listitem" style={styles.paso}>
              <Text style={styles.numeroPaso} aria-hidden importantForAccessibility="no">{`${i + 1}.`}</Text>
              <Text style={styles.textoPaso} accessibilityLabel={`Paso ${i + 1}: ${paso}`}>
                {paso}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    borderRadius: TOKENS.radii.md,
    padding: 14,
    marginBottom: 20,
    gap: 12,
  },
  encabezado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  textos: {
    flex: 1,
  },
  titulo: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.md,
    fontWeight: '600',
  },
  descripcion: {
    color: TOKENS.colors.textMuted,
    fontSize: TOKENS.fontSize.xs,
    marginTop: 2,
  },
  casillaPulsada: { opacity: 0.85 },
  filaCasilla: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 44,
  },
  casilla: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: TOKENS.colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  casillaMarcada: {
    backgroundColor: TOKENS.colors.textPrimary,
    borderColor: TOKENS.colors.textPrimary,
  },
  textoCasilla: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.sm,
  },
  descargado: { ...TOKENS.typography.callout, color: TOKENS.colors.textSecondary },
  filaBotones: {
    flexDirection: 'row',
    gap: 10,
  },
  boton: {
    flex: 1,
    minHeight: 44,
    borderRadius: TOKENS.radii.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  botonPrimario: {
    backgroundColor: TOKENS.colors.accent, // Spec 074: la acción principal es salvia
  },
  botonSecundario: {
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
  },
  botonInactivo: {
    opacity: 0.6,
  },
  textoBoton: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.md,
    fontWeight: '600',
  },
  textoBotonPrimario: {
    color: TOKENS.colors.canvas,
  },
  filaDesplegable: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: TOKENS.spacing.sm,
    minHeight: TOKENS.touchTarget.minSize,
    borderTopWidth: 1,
    borderTopColor: TOKENS.colors.borderSubtle,
    paddingTop: TOKENS.spacing.xs,
  },
  filaDesplegablePulsada: { opacity: 0.8 },
  textoDesplegable: { ...TOKENS.typography.callout, fontWeight: '600', color: TOKENS.colors.textPrimary, flexShrink: 1 },
  listaPasos: { gap: TOKENS.spacing.sm },
  paso: { flexDirection: 'row', gap: TOKENS.spacing.sm },
  numeroPaso: { ...TOKENS.typography.callout, fontWeight: '600', color: TOKENS.colors.textSecondary, minWidth: 18 },
  textoPaso: { ...TOKENS.typography.callout, color: TOKENS.colors.textSecondary, flexShrink: 1 },
});
