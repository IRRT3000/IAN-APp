import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  TouchableWithoutFeedback,
  View,
  useWindowDimensions,
} from 'react-native';
import Tocable from '../base/Tocable';
import ModalAccesible from '../ModalAccesible';
import { Text } from '../base/Texto';
import { Feather } from '@expo/vector-icons';
import { formatearFechaLegible } from '../../utils/dateUtilsLocal';
import { PALETA_NIVELES_VASO, calcularAreasDia, contextoDeFecha, ordenarAreas } from '../../utils/waterGlassEngine';
import { ETIQUETAS_ANIMO, textoSueno } from '../../utils/textosCheckin';
import { formatearCantidadAgua } from '../../utils/formatoAgua';
import { TOKENS } from '../../theme/tokens';
import { textoEntrenoDia } from '../../utils/cardio';
import { conNumero } from '../../utils/plural';
import { repartirRedondeo } from '../../utils/repartoPorcentajes';
import { alPulsarEspacio } from '../../utils/teclaEspacio';

/**
 * Modal emergente interactivo que desglosa los hábitos del día seleccionado (Spec 006: Monocromo Matte Luxury):
 * - «Día completo» con porcentaje continuo y barra visual
 * - Las 6 áreas (Specs 077 y 090): entreno o descanso, comida, agua, estudio, ánimo y sueño, con lo que aporta cada una
 * - Fotos de progreso corporal (insignia)
 * - Botón para alternar descanso únicamente si la fecha es hoy (Inmutabilidad temporal)
 * - CERO EMOJIS: iconos Feather integrados con estética editorial.
 */
export default function DaySummaryModal({
  visible = false,
  fechaStr = null,
  resumen = null,
  contextoHabitos = null,
  // Spec 123 (RF-3): las áreas desmarcadas no se pintan. Sin la prop, las del contexto (o las seis).
  areasActivas,
  fechaHoy,
  onClose,
  onAlternarDescanso,
  onIrAEntrenos,
  onIrANutricion,
}) {
  // Spec 077: el desglose se desplaza si no cabe (130 % de letra en 360 dp).
  const { height: altoVentana } = useWindowDimensions();
  if (!visible || !fechaStr) {
    return null;
  }

  const esHoy = fechaStr === fechaHoy;
  const esFuturo = fechaStr > fechaHoy;
  const alternarDescanso = () => {
    if (typeof onAlternarDescanso === 'function') onAlternarDescanso(fechaStr);
  };

  const score = resumen?.score || 0;
  const nivel = resumen?.nivelColor || 0;
  const comidasCount = resumen?.comidasCount || 0;
  const hasWorkout = Boolean(resumen?.hasWorkout);
  const isRestDay = Boolean(resumen?.isRestDay);
  const hasPhoto = Boolean(resumen?.hasPhoto);
  const fotosCount = resumen?.fotosCount || 0;
  const calorias = resumen?.calorias || 0;
  const porcentaje = Math.round(score * 100);

  const estiloNivel = PALETA_NIVELES_VASO[nivel] || PALETA_NIVELES_VASO[0];

  // Spec 077: un día sin entrada (vacío) se mide con el mismo corte y las mismas metas que el mapa.
  const areas = resumen?.areas ?? calcularAreasDia(resumen || {}, contextoDeFecha(contextoHabitos, fechaStr));
  const areasQueCuentan = Object.values(areas).filter((v) => v !== null).length || 1;
  const areasVisibles = ordenarAreas(areasActivas) || ordenarAreas(contextoHabitos?.areasActivas);
  const aguaMl = resumen?.aguaMl || 0;
  const metaAgua = resumen?.metaAgua || contextoHabitos?.metaAgua || 0;
  const minutosEstudio = resumen?.minutosEstudio || 0;
  const filasVisibles = [
    {
      clave: 'entreno',
      icono: !hasWorkout && isRestDay ? 'moon' : 'activity',
      titulo: 'Entreno',
      // Spec 097: «2 ejercicios», «30 min de cardio» o los dos.
      detalle: hasWorkout
        ? textoEntrenoDia(resumen?.entrenamientos)
        : isRestDay
        ? 'Día de descanso'
        : 'Sin entreno ni descanso',
      valor: areas.entreno,
    },
    {
      clave: 'comida',
      icono: 'pie-chart',
      titulo: 'Comida',
      detalle:
        comidasCount > 0
          ? `${comidasCount} de 3 comidas · ${Math.round(calorias)} kcal`
          : 'Sin comidas',
      valor: areas.comida,
    },
    {
      clave: 'agua',
      icono: 'droplet',
      titulo: 'Agua',
      detalle:
        aguaMl > 0
          ? metaAgua > 0
            ? `${formatearCantidadAgua(aguaMl)} de ${formatearCantidadAgua(metaAgua)}`
            : formatearCantidadAgua(aguaMl)
          : 'Sin agua',
      valor: areas.agua,
    },
    {
      clave: 'estudio',
      icono: 'book-open',
      titulo: 'Estudio',
      detalle: minutosEstudio > 0 ? `${Math.round(minutosEstudio)} min` : 'Sin estudio',
      valor: areas.estudio,
    },
    {
      clave: 'animo',
      icono: 'smile',
      titulo: 'Ánimo',
      detalle: Number.isInteger(resumen?.animo)
        ? `${resumen.animo} de 5, ${ETIQUETAS_ANIMO[resumen.animo - 1]}`
        : 'Sin registrar',
      valor: areas.animo ?? null,
    },
    {
      clave: 'sueno',
      icono: 'moon',
      titulo: 'Sueño',
      detalle: Number(resumen?.suenoHoras) > 0 ? textoSueno(resumen.suenoHoras) : 'Sin registrar',
      valor: areas.sueno ?? null,
    },
  ]
    .filter((f) => !areasVisibles || areasVisibles.includes(f.clave));
  // Spec 231: los aportes se reparten para que sumen lo mismo que el total (sin 89 % frente a 90 %).
  const aportes = repartirRedondeo(filasVisibles.map((f) => (f.valor === null ? null : (f.valor * 100) / areasQueCuentan)));
  const filasAreas = filasVisibles.map((f, i) => {
    const aporte = aportes[i];
    return {
      ...f,
      aporte,
      etiqueta: `${f.titulo}: ${f.detalle}, ${aporte === null ? 'aún no cuenta' : `aporta ${aporte} %`}`,
    };
  });

  return (
    <ModalAccesible
      visible={visible}
      transparent={true}
      statusBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback
        accessible={false}
        accessibilityRole="button" accessibilityLabel="Cerrar resumen del día"
        onPress={onClose}>
        <View style={styles.fondoOverlay}>
          <TouchableWithoutFeedback
            accessible={false} accessibilityRole="none" accessibilityLabel="Contenido del resumen"
            >
            <View style={styles.tarjetaModal}>
              {/* Encabezado con fecha y botón cerrar */}
              <View style={styles.encabezado}>
                <View style={{ flex: 1 }}>
                  <Text accessibilityRole="header" aria-level={2} style={styles.fechaTexto}>
                    {formatearFechaLegible(fechaStr)}
                  </Text>
                  <Text style={styles.subtituloModal}>
                    {esHoy
                      ? 'Día de Hoy · Acciones activas'
                      : esFuturo
                      ? 'Fecha Futura'
                      : 'Registro Histórico'}
                  </Text>
                </View>

                <Tocable
                  accessibilityRole="button"
                  style={styles.botonCerrarCruz}
                  onPress={onClose}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  accessibilityLabel="Cerrar resumen del día"
                >
                  <Feather name="x" size={18} color={TOKENS.colors.textPrimary} />
                </Tocable>
              </View>

              {/* Indicador del Vaso de Agua */}
              <View style={styles.seccionVaso}>
                <View style={styles.filaVasoHeader}>
                  <Text style={styles.etiquetaVaso}>Día completo</Text>
                  <Text style={[styles.porcentajeVaso, { color: estiloNivel.tinta }]}>
                    {porcentaje} %
                  </Text>
                </View>

                {/* Barra de progreso continua */}
                <View style={styles.contenedorBarra}>
                  <View
                    testID="barra-dia"
                    style={[
                      styles.barraProgreso,
                      {
                        width: `${Math.min(100, Math.max(4, porcentaje))}%`,
                        backgroundColor: estiloNivel.tinta,
                      },
                    ]}
                  />
                </View>
              </View>

              {/* Desglose de las 6 áreas (Specs 077 y 090) */}
              <ScrollView
                style={[styles.contenedorDesglose, { maxHeight: Math.round(altoVentana * 0.45) }]}
                showsVerticalScrollIndicator={false}
              >
                {filasAreas.map((fila) => (
                  <View
                    key={fila.clave}
                    style={styles.filaHabito}
                    accessible
                    accessibilityLabel={fila.etiqueta}
                    testID={`area-${fila.clave}`}
                  >
                    <View style={styles.iconoHabitoContenedor}>
                      <Feather name={fila.icono} size={16} color={TOKENS.colors.textPrimary} />
                    </View>
                    <View style={styles.infoHabito}>
                      <Text style={styles.tituloHabito}>{fila.titulo}</Text>
                      <Text style={styles.detalleHabito}>{fila.detalle}</Text>
                    </View>
                    <Text
                      style={[
                        styles.scoreHabito,
                        fila.aporte > 0 && styles.scoreHabitoPositivo,
                      ]}
                    >
                      {fila.aporte === null ? 'Aún no cuenta' : `+${fila.aporte} %`}
                    </Text>
                  </View>
                ))}

                {/* 3. Fotos de Progreso (Insignia) */}
                <View style={[styles.filaHabito, { borderBottomWidth: 0 }]}>
                  <View style={styles.iconoHabitoContenedor}>
                    <Feather name="camera" size={16} color={TOKENS.colors.textPrimary} />
                  </View>
                  <View style={styles.infoHabito}>
                    <Text style={styles.tituloHabito}>Fotos de Progreso</Text>
                    <Text style={styles.detalleHabito}>
                      {hasPhoto
                        ? conNumero(fotosCount, 'foto física registrada', 'fotos físicas registradas')
                        : 'Sin fotos físicas'}
                    </Text>
                  </View>
                  {hasPhoto ? (
                    <View style={styles.badgeInsignia}>
                      <Feather name="award" size={10} color={TOKENS.colors.textInverse} style={{ marginRight: 3 }} />
                      <Text style={styles.textoInsignia}>Insignia</Text>
                    </View>
                  ) : (
                    <Text style={styles.scoreHabito}>Opcional</Text>
                  )}
                </View>
              </ScrollView>

              {/* Acciones interactivas (solo habilitadas para el día de hoy) */}
              {esHoy ? (
                <View style={styles.contenedorAcciones}>
                  {/* Spec 126 (RF-1): Pressable y no TouchableOpacity, que en RNW pisa `onKeyDown`; Espacio la marca en la web. */}
                  <Pressable
                    accessibilityRole="checkbox" accessibilityLabel="Marcar como día de descanso" aria-checked={Boolean(isRestDay)}
                    style={({ pressed }) => [
                      styles.botonAccionModal,
                      isRestDay ? styles.botonDescansoActivo : styles.botonDescansoInactivo,
                      pressed && { opacity: 0.85 },
                    ]}
                    onPress={alternarDescanso}
                    onKeyDown={alPulsarEspacio(alternarDescanso)}
                  >
                    <Feather
                      name="moon"
                      size={14}
                      color={isRestDay ? TOKENS.colors.textPrimary : TOKENS.colors.textSecondary}
                      style={{ marginRight: 6 }}
                    />
                    <Text
                      style={[
                        styles.textoBotonAccion,
                        isRestDay ? styles.textoDescansoActivo : styles.textoDescansoInactivo,
                      ]}
                    >
                      {isRestDay ? 'Quitar Día de Descanso' : 'Marcar como Día de Descanso'}
                    </Text>
                  </Pressable>

                  <View style={styles.filaBotonesAccesos}>
                    <Tocable
                      accessibilityRole="button" accessibilityLabel="Ir a entrenar"
                      style={[styles.botonAccesoPequeno, styles.botonPrimario]}
                      onPress={() => {
                        onClose();
                        if (typeof onIrAEntrenos === 'function') onIrAEntrenos();
                      }}
                    >
                      <Feather name="activity" size={14} color={TOKENS.colors.textInverse} style={{ marginRight: 4 }} />
                      <Text style={styles.textoBotonPrimario}>Entrenar</Text>
                    </Tocable>

                    <Tocable
                      accessibilityRole="button" accessibilityLabel="Ir a registrar comida"
                      style={styles.botonAccesoPequeno}
                      onPress={() => {
                        onClose();
                        if (typeof onIrANutricion === 'function') onIrANutricion();
                      }}
                    >
                      <Feather name="pie-chart" size={14} color={TOKENS.colors.textPrimary} style={{ marginRight: 4 }} />
                      <Text style={styles.textoBotonSecundario}>Comida</Text>
                    </Tocable>
                  </View>
                </View>
              ) : (
                <View style={styles.bloqueSoloLectura}>
                  <Text style={styles.textoSoloLectura}>
                    Aquí ves el resumen del día. Para corregir algo, ábrelo desde Entrenos, Nutrición o Físico.
                  </Text>
                </View>
              )}

              <Tocable
                accessibilityRole="button" accessibilityLabel="Cerrar"
                style={styles.botonCerrar}
                onPress={onClose}
              >
                <Text style={styles.textoBotonCerrar}>Cerrar</Text>
              </Tocable>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </ModalAccesible>
  );
}

const styles = StyleSheet.create({
  fondoOverlay: {
    flex: 1,
    backgroundColor: TOKENS.colors.scrim,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  tarjetaModal: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    backgroundColor: TOKENS.colors.surface,
    borderRadius: TOKENS.radii.lg,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    padding: 20,
  },
  encabezado: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  fechaTexto: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.base,
    fontWeight: '700',
    marginBottom: 3,
  },
  subtituloModal: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '400',
  },
  botonCerrarCruz: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: TOKENS.colors.surfaceElevated,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
  },
  seccionVaso: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.md,
    padding: 14,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    marginBottom: 16,
  },
  filaVasoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  etiquetaVaso: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0,
  },
  porcentajeVaso: {
    fontSize: TOKENS.fontSize.md,
    fontWeight: '700',
  },
  contenedorBarra: {
    height: 6,
    backgroundColor: TOKENS.colors.surface,
    borderRadius: 3,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
  },
  barraProgreso: {
    height: '100%',
    borderRadius: 3,
  },
  contenedorDesglose: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.md,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    marginBottom: 16,
  },
  filaHabito: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: TOKENS.colors.borderDefault,
  },
  iconoHabitoContenedor: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: TOKENS.colors.surface,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  infoHabito: {
    flex: 1,
  },
  tituloHabito: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.sm,
    fontWeight: '700',
    marginBottom: 2,
  },
  detalleHabito: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '400',
  },
  scoreHabito: {
    color: TOKENS.colors.textMuted,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
  },
  scoreHabitoPositivo: {
    color: TOKENS.colors.textPrimary,
  },
  badgeInsignia: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: TOKENS.colors.accentWhite,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: TOKENS.radii.xs,
  },
  textoInsignia: {
    color: TOKENS.colors.textInverse,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  contenedorAcciones: {
    marginBottom: 12,
  },
  botonAccionModal: {
    flexDirection: 'row',
    height: 48,
    borderRadius: TOKENS.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    borderWidth: 1,
  },
  botonDescansoInactivo: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderColor: TOKENS.colors.borderDefault,
  },
  botonDescansoActivo: {
    backgroundColor: TOKENS.colors.surfaceInteractive,
    borderColor: TOKENS.colors.accentWhite,
  },
  textoBotonAccion: {
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
  },
  textoDescansoInactivo: {
    color: TOKENS.colors.textSecondary,
  },
  textoDescansoActivo: {
    color: TOKENS.colors.textPrimary,
  },
  filaBotonesAccesos: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  botonAccesoPequeno: {
    flex: 1,
    flexDirection: 'row',
    height: 46,
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
  },
  botonPrimario: {
    backgroundColor: TOKENS.colors.accentWhite,
    borderColor: TOKENS.colors.accentWhite,
  },
  textoBotonPrimario: {
    color: TOKENS.colors.textInverse,
    fontSize: TOKENS.fontSize.sm,
    fontWeight: '700',
  },
  textoBotonSecundario: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.sm,
    fontWeight: '700',
  },
  bloqueSoloLectura: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    padding: 10,
    borderRadius: TOKENS.radii.sm,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    marginBottom: 12,
  },
  textoSoloLectura: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  botonCerrar: {
    height: 46,
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
  },
  textoBotonCerrar: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.sm,
    fontWeight: '700',
  },
});
