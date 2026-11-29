/**
 * Progreso de un ejercicio: récords, gráfica de las últimas sesiones e historial (Spec 030, RF-4).
 */
import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import ModalAccesible from '../ModalAccesible';
import HojaGlosario, { BotonGlosario } from '../base/HojaGlosario';
import { Text } from '../base/Texto';
import { TOKENS } from '../../theme/tokens';
import { useSafeInsets } from '../../utils/useSafeInsets';
import { etiquetaFecha } from '../../utils/etiquetasFecha';
import {
  estimar1RM,
  formatearKg,
  historialEjercicio,
  normalizarNombre,
  recordsEjercicio,
} from '../../utils/progresoEjercicio';
import { notaDeEjercicio } from '../../utils/nombresEjercicio';
import { cargarNotasEjercicio } from '../../services/storage';
import { formatearPesoSerie } from '../../utils/formatoNumero';

const MAX_SESIONES_GRAFICA = 12;
const ALTURA_GRAFICA = 120;
const MAX_SESIONES_LISTA = 30;

export const METRICAS = [
  { clave: 'mejor1RM', titulo: '1RM', nombre: '1RM estimado' },
  { clave: 'pesoMaximo', titulo: 'Peso máx', nombre: 'Peso máximo' },
  { clave: 'volumen', titulo: 'Volumen', nombre: 'Volumen' },
];

const fechaCorta = (fecha, conAnio) => {
  const [anio, mes, dia] = String(fecha).split('-');
  return conAnio ? `${dia}/${mes}/${String(anio).slice(2)}` : `${dia}/${mes}`;
};

const tieneDatos = (historial, clave) => historial.some((d) => d[clave] > 0);

// Spec 106 (RF-2): peso y volumen con hasta 2 decimales; el 1RM estimado sigue con 1.
function FichaRecord({ titulo, record, formatear = formatearPesoSerie }) {
  const valor = record && record.valor > 0 ? `${formatear(record.valor)} kg` : '—';
  const fecha = record && record.valor > 0 ? etiquetaFecha(record.fecha, { conDiaSemana: false }) : '';
  return (
    <View
      style={styles.ficha}
      accessible
      accessibilityLabel={fecha ? `${titulo}: ${valor.replace(' kg', ' kilos')}, el ${fecha}` : `${titulo}: sin datos`}
    >
      <Text style={styles.fichaTitulo}>{titulo}</Text>
      <Text style={styles.fichaValor}>{valor}</Text>
      {fecha ? <Text style={styles.fichaFecha}>{fecha}</Text> : null}
    </View>
  );
}

export default function ModalProgresoEjercicio({ visible, nombreEjercicio, entrenamientos, onCerrar }) {
  const insets = useSafeInsets();
  const historial = useMemo(
    () => (nombreEjercicio ? historialEjercicio(entrenamientos, nombreEjercicio) : []),
    [entrenamientos, nombreEjercicio]
  );
  const records = useMemo(() => recordsEjercicio(historial), [historial]);

  // Spec 065: nota fija del ejercicio (Spec 062), solo lectura. Se guarda con su clave y solo se
  // muestra si coincide con el ejercicio abierto, así nunca se ve un instante la del anterior.
  const claveNota = normalizarNombre(nombreEjercicio);
  const [notaCargada, setNotaCargada] = useState({ clave: null, texto: null });
  useEffect(() => {
    if (!visible || !claveNota) return undefined;
    let vigente = true;
    (async () => {
      const mapa = await cargarNotasEjercicio();
      if (vigente) setNotaCargada({ clave: claveNota, texto: notaDeEjercicio(mapa, claveNota)?.texto ?? null });
    })();
    return () => {
      vigente = false;
    };
  }, [visible, claveNota]);
  const nota = visible && notaCargada.clave === claveNota ? notaCargada.texto : null;
  const [metrica, setMetrica] = useState(
    () => (METRICAS.find((m) => tieneDatos(historial, m.clave)) ?? METRICAS[0]).clave
  );

  const ultimas = historial.slice(-MAX_SESIONES_GRAFICA);
  const cruzaAnio = ultimas.length > 0 && ultimas[0].fecha.slice(0, 4) !== ultimas[ultimas.length - 1].fecha.slice(0, 4);
  const maximo = Math.max(0, ...ultimas.map((d) => d[metrica]));
  const datosMetrica = METRICAS.find((m) => m.clave === metrica);
  const valoresConDatos = ultimas.map((d) => d[metrica]).filter((v) => v > 0);
  const primero = valoresConDatos[0];
  const ultimo = valoresConDatos[valoresConDatos.length - 1];
  const formatearMetrica = metrica === 'mejor1RM' ? formatearKg : formatearPesoSerie;
  let resumenGrafica = '';
  if (valoresConDatos.length === 1) {
    resumenGrafica = `${datosMetrica.nombre}: ${formatearMetrica(primero)} kilos en una sesión`;
  } else if (valoresConDatos.length > 1) {
    resumenGrafica = `${datosMetrica.nombre} en las últimas ${valoresConDatos.length} sesiones: ${
      primero === ultimo
        ? `se mantiene en ${formatearMetrica(primero)} kilos`
        : `de ${formatearMetrica(primero)} a ${formatearMetrica(ultimo)} kilos`
    }`;
  }
  // Con muchas columnas, la fecha solo va en algunas (siempre en la última) para que no se corte.
  const pasoEtiqueta = ultimas.length > 6 ? Math.ceil(ultimas.length / (cruzaAnio ? 3 : 6)) : 1;
  const sesionesLista = [...historial].reverse().slice(0, MAX_SESIONES_LISTA);
  // Spec 114 (RF-6): su propia hoja «¿Qué significa?», encima de este modal.
  const [glosarioVisible, setGlosarioVisible] = useState(false);
  // Si el padre se cierra con el glosario abierto, no debe reaparecer al reabrirlo (ajuste durante el render).
  const [visibleAnterior, setVisibleAnterior] = useState(visible);
  if (visible !== visibleAnterior) {
    setVisibleAnterior(visible);
    if (!visible) setGlosarioVisible(false);
  }

  return (
    <ModalAccesible visible={visible} transparent animationType="fade" onRequestClose={onCerrar}>
      <View style={[styles.backdrop, { paddingTop: insets.top + TOKENS.spacing.md }]}>
        <View style={styles.tarjeta}>
          <View style={styles.cabecera}>
            <View style={styles.cabeceraTextos}>
              <Text style={styles.etiquetaCabecera}>PROGRESO</Text>
              <Text style={styles.titulo} accessibilityRole="header" aria-level={2} numberOfLines={2}>
                {nombreEjercicio || 'Ejercicio'}
              </Text>
              {nota ? (
                <View style={styles.filaNota} accessible accessibilityLabel={`Nota: ${nota}`}>
                  <Feather
                    name="edit-3"
                    size={14}
                    color={TOKENS.colors.textSecondary}
                    style={styles.iconoNota}
                    importantForAccessibility="no"
                  />
                  <Text style={styles.textoNota} numberOfLines={2}>
                    {nota}
                  </Text>
                </View>
              ) : null}
            </View>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Cerrar progreso"
              style={styles.botonCerrar}
              onPress={onCerrar}
            >
              <Feather name="x" size={20} color={TOKENS.colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContenido} showsVerticalScrollIndicator={false}>
            {historial.length === 0 ? (
              <Text style={styles.textoAyuda}>Aún no hay sesiones de este ejercicio.</Text>
            ) : (
              <>
                <View style={styles.filaFichas}>
                  <FichaRecord titulo="Peso máximo" record={records?.pesoMaximo} />
                  <FichaRecord titulo="1RM estimado" record={records?.mejor1RM} formatear={formatearKg} />
                  <FichaRecord titulo="Mejor volumen" record={records?.mejorVolumen} />
                </View>

                {historial.length < 2 ? (
                  <Text style={styles.textoAyuda}>Registra este ejercicio otro día para ver tu progreso.</Text>
                ) : (
                  <View style={styles.bloqueGrafica}>
                    <View style={styles.selector} accessibilityRole="radiogroup" accessibilityLabel="Métrica de la gráfica">
                      {METRICAS.map((m) => {
                        const activa = m.clave === metrica;
                        return (
                          <TouchableOpacity
                            key={m.clave}
                            accessibilityRole="radio"
                            accessibilityLabel={m.nombre}
                            aria-checked={activa}
                            style={[styles.opcion, activa && styles.opcionActiva]}
                            onPress={() => setMetrica(m.clave)}
                          >
                            <Text style={[styles.textoOpcion, activa && styles.textoOpcionActiva]}>{m.titulo}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    {maximo > 0 ? (
                      <View style={styles.grafica} accessible accessibilityRole="image" accessibilityLabel={resumenGrafica}>
                        {ultimas.map((dia, indice) => (
                          <View
                            key={dia.fecha}
                            style={styles.columna}
                            aria-hidden
                            accessibilityElementsHidden
                            importantForAccessibility="no-hide-descendants"
                          >
                            <View style={styles.zonaBarra}>
                              <View
                                style={[
                                  styles.barra,
                                  { height: Math.max(4, (dia[metrica] / maximo) * ALTURA_GRAFICA) },
                                ]}
                              />
                            </View>
                            <Text
                              style={[
                                styles.fechaBarra,
                                indice === ultimas.length - 1 && ultimas.length > 1 && styles.fechaBarraFinal,
                                indice === 0 && ultimas.length > 1 && styles.fechaBarraInicial,
                              ]}
                              numberOfLines={1}
                              maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}
                            >
                              {(ultimas.length - 1 - indice) % pasoEtiqueta === 0
                                ? fechaCorta(dia.fecha, cruzaAnio)
                                : ' '}
                            </Text>
                          </View>
                        ))}
                      </View>
                    ) : (
                      <Text style={styles.textoAyuda}>Sin datos de peso para esta métrica.</Text>
                    )}
                  </View>
                )}

                <Text style={styles.etiquetaSeccion}>SESIONES</Text>
                {sesionesLista.map((dia) => {
                  const mejor = dia.mejorSerie;
                  const rm = mejor ? estimar1RM(mejor.peso, mejor.repeticiones) : 0;
                  const textoSerie = mejor ? `${formatearPesoSerie(mejor.peso)} kg × ${mejor.repeticiones}` : '—';
                  const fechaLarga = etiquetaFecha(dia.fecha, { conDiaSemana: false });
                  return (
                    <View
                      key={dia.fecha}
                      style={styles.filaSesion}
                      accessible
                      accessibilityLabel={`${fechaLarga}: ${
                        mejor ? `${formatearPesoSerie(mejor.peso)} kilos por ${mejor.repeticiones}` : 'sin series'
                      }, 1RM ${rm > 0 ? formatearKg(rm) : 'sin estimar'}`}
                    >
                      <Text style={styles.fechaSesion}>{fechaLarga}</Text>
                      <Text style={styles.serieSesion}>{textoSerie}</Text>
                      <Text style={styles.rmSesion}>{rm > 0 ? `1RM ${formatearKg(rm)}` : '1RM —'}</Text>
                    </View>
                  );
                })}

                {historial.length > MAX_SESIONES_LISTA ? (
                  <Text style={styles.nota}>{`Se muestran las ${MAX_SESIONES_LISTA} sesiones más recientes de ${historial.length}.`}</Text>
                ) : null}

                <Text style={styles.nota}>
                  1RM: el peso que podrías levantar una sola vez, estimado con tus series (hasta 12 repeticiones).
                </Text>
              </>
            )}
            <BotonGlosario onPress={() => setGlosarioVisible(true)} style={styles.botonGlosario} />
          </ScrollView>
        </View>
      </View>
      <HojaGlosario visible={visible && glosarioVisible} enfoque="serie" onCerrar={() => setGlosarioVisible(false)} />
    </ModalAccesible>
  );
}

const styles = StyleSheet.create({
  botonGlosario: { alignSelf: 'flex-start', marginTop: TOKENS.spacing.sm },
  backdrop: {
    flex: 1,
    backgroundColor: TOKENS.colors.scrim,
    justifyContent: 'center',
    padding: TOKENS.spacing.md,
  },
  tarjeta: {
    backgroundColor: TOKENS.colors.surface,
    borderColor: TOKENS.colors.borderDefault,
    borderWidth: 1,
    borderRadius: TOKENS.radii.lg,
    flexShrink: 1,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
    padding: TOKENS.spacing.md,
  },
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: TOKENS.spacing.md,
  },
  cabeceraTextos: { flex: 1, marginRight: TOKENS.spacing.sm },
  etiquetaCabecera: { ...TOKENS.typography.labelCategory },
  titulo: { ...TOKENS.typography.title },
  filaNota: { flexDirection: 'row', alignItems: 'flex-start', marginTop: TOKENS.spacing.xs },
  iconoNota: { marginTop: 2, marginRight: TOKENS.spacing.xs },
  textoNota: { ...TOKENS.typography.callout, color: TOKENS.colors.textSecondary, flex: 1 },
  botonCerrar: {
    width: TOKENS.touchTarget.minSize,
    height: TOKENS.touchTarget.minSize,
    borderRadius: TOKENS.touchTarget.minSize / 2,
    backgroundColor: TOKENS.colors.surfaceElevated,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scroll: { flexShrink: 1 },
  scrollContenido: { paddingBottom: TOKENS.spacing.xs },
  filaFichas: { flexDirection: 'row', gap: TOKENS.spacing.sm, marginBottom: TOKENS.spacing.md },
  ficha: {
    flex: 1,
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.md,
    padding: TOKENS.spacing.sm,
  },
  fichaTitulo: { ...TOKENS.typography.metricLabel },
  fichaValor: { ...TOKENS.typography.metricValue, fontSize: 18, marginTop: TOKENS.spacing.xs },
  fichaFecha: { fontSize: 11, color: TOKENS.colors.textMuted, marginTop: 2 },
  bloqueGrafica: { marginBottom: TOKENS.spacing.md },
  selector: { flexDirection: 'row', gap: TOKENS.spacing.sm, marginBottom: TOKENS.spacing.md },
  opcion: {
    flex: 1,
    minHeight: TOKENS.touchTarget.minSize,
    borderRadius: TOKENS.radii.pill,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    justifyContent: 'center',
    alignItems: 'center',
  },
  opcionActiva: { backgroundColor: TOKENS.colors.accentWhite, borderColor: TOKENS.colors.accentWhite },
  textoOpcion: { fontSize: 13, fontWeight: '600', color: TOKENS.colors.textSecondary },
  textoOpcionActiva: { color: TOKENS.colors.textInverse },
  grafica: { flexDirection: 'row', alignItems: 'flex-end', gap: 4 },
  columna: { flex: 1, alignItems: 'center' },
  zonaBarra: { height: ALTURA_GRAFICA, justifyContent: 'flex-end', width: '100%' },
  barra: { width: '100%', borderRadius: TOKENS.radii.xs, backgroundColor: TOKENS.colors.accentWhite },
  fechaBarra: {
    fontSize: 11,
    color: TOKENS.colors.textMuted,
    marginTop: TOKENS.spacing.xs,
    width: 72,
    textAlign: 'center',
  },
  // Las fechas de los extremos crecen hacia dentro para que el ScrollView no las recorte.
  fechaBarraInicial: { alignSelf: 'flex-start', textAlign: 'left' },
  fechaBarraFinal: { alignSelf: 'flex-end', textAlign: 'right' },
  etiquetaSeccion: { ...TOKENS.typography.labelCategory, marginBottom: TOKENS.spacing.sm },
  filaSesion: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: TOKENS.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: TOKENS.colors.borderSubtle,
  },
  fechaSesion: { flex: 1.4, fontSize: 13, color: TOKENS.colors.textSecondary },
  serieSesion: { flex: 1, fontSize: 13, fontWeight: '700', color: TOKENS.colors.textPrimary },
  rmSesion: { flex: 1, fontSize: 13, color: TOKENS.colors.textSecondary, textAlign: 'right' },
  textoAyuda: { fontSize: 13, color: TOKENS.colors.textSecondary, marginBottom: TOKENS.spacing.md },
  nota: { fontSize: 11, color: TOKENS.colors.textMuted, marginTop: TOKENS.spacing.md },
});
