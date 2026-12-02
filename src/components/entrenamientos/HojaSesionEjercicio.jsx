/**
 * Sesión de un día de un ejercicio (Spec 124, RF-3): se abre al tocar un punto de la gráfica o una fila de la
 * lista de sesiones del progreso. Muestra la fecha, todas las series (`seriesCompletasDeRegistro`, con su tipo
 * de la Spec 121: calentamiento, dropset, al fallo, RPE y asistida), y el 1RM estimado y el volumen de las series
 * que cuentan (`seriesDeRegistro`: sin calentamientos y la asistida a 0 kg).
 * Va encima del modal de progreso, así que NO usa `cerrarConEscape` (INC-039: el keyup de RNW cerraría
 * también el de debajo; su propio Escape ya cierra solo el de arriba). El foco va al título.
 */
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import ModalAccesible from '../ModalAccesible';
import { Boton, Pulsable, Text } from '../base';
import { TOKENS } from '../../theme/tokens';
import { useSafeInsets } from '../../utils/useSafeInsets';
import { etiquetaFechaConAnioSiOtro } from '../../utils/etiquetasFecha';
import { esCardio } from '../../utils/cardio';
import {
  formatearKg,
  normalizarNombre,
  resumirSeries,
  seriesCompletasDeRegistro,
  seriesDeRegistro,
} from '../../utils/progresoEjercicio';
import { formatearPesoSerie } from '../../utils/formatoNumero';
import { nombreTipo, textoRpe, textoSerie } from '../../utils/tipoSerie';
import { NOMBRE_METRICA_PUNTO } from '../../utils/graficaEjercicio';

const C = TOKENS.colors;
const T = TOKENS.typography;

/** Registros de fuerza de ese ejercicio y ese día, en el orden en que se guardaron. */
export function registrosDeSesion(entrenamientos, nombreEjercicio, fecha) {
  const clave = normalizarNombre(nombreEjercicio);
  if (!clave || typeof fecha !== 'string') return [];
  return (Array.isArray(entrenamientos) ? entrenamientos : [])
    .map((r, idx) => ({ r, idx }))
    .filter(({ r }) => !esCardio(r) && r?.fecha === fecha && normalizarNombre(r?.ejercicio) === clave)
    .sort((a, b) => (Number(a.r.creadoEn) || 0) - (Number(b.r.creadoEn) || 0) || a.idx - b.idx)
    .map(({ r }) => r);
}

/** Filas de la hoja: cada serie con su texto visible y su nombre accesible. */
export function filasSesion(registros) {
  const filas = [];
  registros.forEach((r) => {
    const corporal = r?.implemento === 'Corporal';
    seriesCompletasDeRegistro(r).forEach((s) => {
      const numero = filas.length + 1;
      const extras = [nombreTipo(s), corporal && s.asistida === true ? 'asistida' : '', textoRpe(s)].filter(Boolean);
      // Spec 126 (RF-7): una serie en segundos se ve «40 s» y se lee «40 segundos».
      const { texto, leido } = textoSerie(s, { corporal });
      filas.push({
        clave: `${numero}`,
        numero,
        texto,
        extras: extras.join(' · '),
        leido: `Serie ${numero}: ${leido.replace(/ kg/g, ' kilos')}${extras.length ? `, ${extras.join(', ')}` : ''}`,
      });
    });
  });
  return filas;
}

export default function HojaSesionEjercicio({ visible, fecha, nombreEjercicio, entrenamientos, onCerrar, hoy }) {
  const insets = useSafeInsets();
  const registros = visible ? registrosDeSesion(entrenamientos, nombreEjercicio, fecha) : [];
  const filas = filasSesion(registros);
  const calculo = resumirSeries(registros.flatMap(seriesDeRegistro));
  const fechaTexto = fecha ? etiquetaFechaConAnioSiOtro(fecha, hoy, { conDiaSemana: true }) : '';
  const titulo = fechaTexto ? `Sesión del ${fechaTexto}` : 'Sesión';
  const cifras = [
    { titulo: '1RM ESTIMADO', nombre: '1RM estimado', valor: calculo.mejor1RM > 0 ? formatearKg(calculo.mejor1RM) : null },
    { titulo: 'PESO MÁXIMO', nombre: 'Peso máximo', valor: calculo.pesoMaximo > 0 ? formatearPesoSerie(calculo.pesoMaximo) : null },
    { titulo: 'VOLUMEN', nombre: NOMBRE_METRICA_PUNTO.volumen, valor: calculo.volumen > 0 ? formatearPesoSerie(calculo.volumen) : null },
  ];

  return (
    <ModalAccesible visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onCerrar}>
      <View style={[styles.fondo, { paddingTop: insets.top + TOKENS.spacing.md, paddingBottom: insets.bottom + TOKENS.spacing.md }]}>
        <View style={styles.tarjeta} testID="hoja-sesion-ejercicio">
          <View style={styles.cabecera}>
            <View style={styles.cabeceraTextos}>
              <Text style={styles.etiqueta} numberOfLines={2}>
                {String(nombreEjercicio || '').toUpperCase()}
              </Text>
              <Text style={styles.titulo} accessibilityRole="header" aria-level={2}>
                {titulo}
              </Text>
            </View>
            <Pulsable
              accessibilityRole="button"
              accessibilityLabel={`Cerrar «${titulo}»`}
              onPress={onCerrar}
              style={styles.botonCerrar}
            >
              <Feather name="x" size={20} color={C.textSecondary} />
            </Pulsable>
          </View>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.contenido} showsVerticalScrollIndicator={false}>
            <View style={styles.filaCifras}>
              {cifras.map((c) => (
                <View
                  key={c.titulo}
                  style={styles.cifra}
                  accessible
                  accessibilityLabel={`${c.nombre}: ${c.valor ? `${c.valor} kilos` : 'sin datos'}`}
                >
                  <Text style={styles.cifraTitulo} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
                    {c.titulo}
                  </Text>
                  <Text style={styles.cifraValor}>{c.valor ? `${c.valor} kg` : '—'}</Text>
                </View>
              ))}
            </View>
            <Text style={styles.seccion}>SERIES</Text>
            {filas.length === 0 ? (
              <Text style={styles.ayuda}>No hay series guardadas en este día.</Text>
            ) : (
              filas.map((f) => (
                <View key={f.clave} style={styles.filaSerie} accessible accessibilityLabel={f.leido}>
                  <Text style={styles.numero}>{`Serie ${f.numero}`}</Text>
                  <View style={styles.serieTextos}>
                    <Text style={styles.serie}>{f.texto}</Text>
                    {f.extras ? <Text style={styles.extras}>{f.extras}</Text> : null}
                  </View>
                </View>
              ))
            )}
            <Text style={styles.nota}>El 1RM, el peso máximo y el volumen no cuentan los calentamientos.</Text>
          </ScrollView>
          <Boton variante="secundario" texto="Cerrar" anchoCompleto onPress={onCerrar} style={styles.boton} />
        </View>
      </View>
    </ModalAccesible>
  );
}

const styles = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: C.scrim, justifyContent: 'center', paddingHorizontal: TOKENS.spacing.md },
  tarjeta: {
    backgroundColor: C.surface,
    borderColor: C.borderDefault,
    borderWidth: TOKENS.borders.width,
    borderRadius: TOKENS.radii.lg,
    flexShrink: 1,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
    padding: TOKENS.spacing.md,
  },
  cabecera: { flexDirection: 'row', alignItems: 'center', marginBottom: TOKENS.spacing.sm },
  cabeceraTextos: { flex: 1, marginRight: TOKENS.spacing.sm },
  etiqueta: { ...T.labelCategory },
  titulo: { ...T.title2, color: C.textPrimary },
  botonCerrar: {
    width: TOKENS.touchTarget.minSize,
    height: TOKENS.touchTarget.minSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: { flexShrink: 1 },
  contenido: { paddingBottom: TOKENS.spacing.xs },
  filaCifras: { flexDirection: 'row', flexWrap: 'wrap', gap: TOKENS.spacing.sm, marginBottom: TOKENS.spacing.md },
  cifra: {
    flexGrow: 1,
    flexBasis: 88,
    backgroundColor: C.surfaceElevated,
    borderRadius: TOKENS.radii.md,
    padding: TOKENS.spacing.sm,
  },
  cifraTitulo: { ...T.metricLabel },
  cifraValor: { ...T.metricValue, fontSize: TOKENS.fontSize.lg, marginTop: TOKENS.spacing.xs },
  seccion: { ...T.labelCategory, marginBottom: TOKENS.spacing.xs },
  filaSerie: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: TOKENS.spacing.sm,
    paddingVertical: TOKENS.spacing.sm,
    borderBottomWidth: TOKENS.borders.width,
    borderBottomColor: C.borderSubtle,
  },
  numero: { ...T.callout, color: C.textSecondary, minWidth: 64 },
  serieTextos: { flex: 1, minWidth: 0 },
  serie: { ...T.callout, fontWeight: '700', color: C.textPrimary },
  extras: { ...T.caption, color: C.textSecondary, marginTop: 2 },
  ayuda: { ...T.callout, color: C.textSecondary },
  nota: { ...T.caption, color: C.textMuted, marginTop: TOKENS.spacing.md },
  boton: { marginTop: TOKENS.spacing.sm },
});
