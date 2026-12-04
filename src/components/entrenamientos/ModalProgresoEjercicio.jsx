/**
 * Progreso de un ejercicio: récords, gráfica de las últimas sesiones e historial (Spec 030, RF-4).
 * Spec 124: gráfica de línea con ejes (`GraficaEjercicio`), selector de rango, hoja de la sesión al tocar un punto
 * o una fila de la lista, y «Explicar mi progreso» con IA.
 * Spec 151: tarjeta «Inicio → Ahora» (primer registro frente a la mejor marca) que se puede compartir (`puedeCompartir`).
 */
import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Feather } from '@expo/vector-icons';
import ModalAccesible from '../ModalAccesible';
import HojaGlosario, { BotonGlosario } from '../base/HojaGlosario';
import { Text } from '../base/Texto';
import { TOKENS } from '../../theme/tokens';
import { useSafeInsets } from '../../utils/useSafeInsets';
import { useEscalaEfectiva } from '../../utils/escalaTexto';
import { textoSerie as textoDeSerie } from '../../utils/tipoSerie';
import { etiquetaFecha } from '../../utils/etiquetasFecha';
import {
  estimar1RM,
  formatearKg,
  historialEjercicio,
  normalizarNombre,
  recordsEjercicio,
  ultimaSesionEjercicio,
} from '../../utils/progresoEjercicio';
import { notaDeEjercicio } from '../../utils/nombresEjercicio';
import { cargarNotasEjercicio } from '../../services/storage';
import { formatearPesoSerie } from '../../utils/formatoNumero';
import { obtenerFechaLocal } from '../../utils/dateUtilsLocal';
import { Chip, Pulsable, Tocable } from '../base';
import GraficaEjercicio from './GraficaEjercicio';
import HojaSesionEjercicio from './HojaSesionEjercicio';
import ExplicacionProgreso from './ExplicacionProgreso';
import TarjetaInicioAhora from './TarjetaInicioAhora';
import TarjetaProximaSesion from './TarjetaProximaSesion';
import ModalCompartirEntreno from './ModalCompartirEntreno';
import { calcularInicioAhora } from '../../utils/inicioAhora';
import { RANGOS_EJERCICIO, RANGO_POR_DEFECTO, puntosGrafica, textoAgrupado, unidadMetrica } from '../../utils/graficaEjercicio';

const MAX_SESIONES_LISTA = 30;
/**
 * Spec 126 (RF-3): desde esta escala de letra («Más grande») o por debajo de este ancho de ventana, las fichas de
 * récord van una por fila (a 320 px con letra normal «1RM ESTIMADO» y «2137,5 kg» ya no caben en un tercio).
 */
export const ESCALA_FICHAS_APILADAS = 1.15;
export const ANCHO_FICHAS_EN_FILA = 360;

export const METRICAS = [
  { clave: 'mejor1RM', titulo: '1RM', nombre: '1RM estimado' },
  { clave: 'pesoMaximo', titulo: 'Peso máx', nombre: 'Peso máximo' },
  { clave: 'volumen', titulo: 'Volumen', nombre: 'Volumen' },
  // Spec 260 (CA-5): peso corporal (mejor serie del día) y tiempo (serie más larga); solo se ofrecen con datos.
  { clave: 'maxReps', titulo: 'Reps', nombre: 'Repeticiones', soloConDatos: true },
  { clave: 'maxSegundos', titulo: 'Tiempo', nombre: 'Tiempo', soloConDatos: true },
];

const tieneDatos = (historial, clave) => historial.some((d) => d[clave] > 0);

// Spec 106 (RF-2): peso y volumen con hasta 2 decimales; el 1RM estimado sigue con 1.
// Spec 126 (RF-3): espacio duro entre la cifra y «kg», para que la unidad no baje sola de línea.
// Spec 260 (CA-5): `unidad` y `unidadLeida` para las fichas de repeticiones y tiempo.
function FichaRecord({ titulo, record, formatear = formatearPesoSerie, apilada = false, unidad = 'kg', unidadLeida = 'kilos' }) {
  const valor = record && record.valor > 0 ? `${formatear(record.valor)}\u00A0${unidad}` : '—';
  const fecha = record && record.valor > 0 ? etiquetaFecha(record.fecha, { conDiaSemana: false }) : '';
  return (
    <View
      style={[styles.ficha, !apilada && styles.fichaEnFila]}
      accessible
      accessibilityLabel={fecha ? `${titulo}: ${valor.replace(`\u00A0${unidad}`, ` ${unidadLeida}`)}, el ${fecha}` : `${titulo}: sin datos`}
    >
      <Text style={styles.fichaTitulo}>{titulo}</Text>
      <Text style={styles.fichaValor}>{valor}</Text>
      {fecha ? <Text style={styles.fichaFecha}>{fecha}</Text> : null}
    </View>
  );
}

export default function ModalProgresoEjercicio({
  visible,
  nombreEjercicio,
  entrenamientos,
  onCerrar,
  onIrAConfiguracion,
  hoy,
  puedeCompartir = false,
  perfil = null,
  onSugerenciaCambiada,
}) {
  const insets = useSafeInsets();
  const historial = useMemo(
    () => (nombreEjercicio ? historialEjercicio(entrenamientos, nombreEjercicio) : []),
    [entrenamientos, nombreEjercicio]
  );
  const records = useMemo(() => recordsEjercicio(historial), [historial]);
  // Spec 151 (CA-2): null con un solo registro con peso.
  const inicioAhora = useMemo(() => calcularInicioAhora(historial), [historial]);
  // Spec 268 (CA-7): las series de la última sesión viajan a «Explicar mi progreso».
  const ultimaSesion = useMemo(
    () => ultimaSesionEjercicio(entrenamientos, nombreEjercicio),
    [entrenamientos, nombreEjercicio]
  );
  const [compartiendo, setCompartiendo] = useState(false);
  const escalaTexto = useEscalaEfectiva();
  const { width: anchoVentana } = useWindowDimensions();
  const fichasApiladas = escalaTexto > ESCALA_FICHAS_APILADAS || anchoVentana < ANCHO_FICHAS_EN_FILA;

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

  const [rango, setRango] = useState(RANGO_POR_DEFECTO);
  const fechaHoy = hoy || obtenerFechaLocal();
  const puntos = useMemo(
    () => puntosGrafica(historial, { rango, metrica, hoy: fechaHoy }),
    [historial, rango, metrica, fechaHoy]
  );
  const datosMetrica = METRICAS.find((m) => m.clave === metrica);
  const datosRango = RANGOS_EJERCICIO.find((r) => r.clave === rango) ?? RANGOS_EJERCICIO[0];
  const metricaConDatos = tieneDatos(historial, metrica);
  const primero = puntos[0]?.valor;
  const ultimo = puntos[puntos.length - 1]?.valor;
  const formatearMetrica = metrica === 'mejor1RM' ? formatearKg : formatearPesoSerie;
  const unidadLeida = unidadMetrica(metrica).leida;
  const hayReps = (records?.mejoresReps?.valor ?? 0) > 0;
  const hayTiempo = (records?.mejorTiempo?.valor ?? 0) > 0;
  const fichasDePeso = tieneDatos(historial, 'pesoMaximo') || !(hayReps || hayTiempo);
  // Spec 268 (CA-4): sin peso en ningún día, sin las pestañas 1RM, Peso máx y Volumen.
  const metricasVisibles = METRICAS.filter((m) => (m.soloConDatos ? tieneDatos(historial, m.clave) : fichasDePeso));
  const agrupado = textoAgrupado(puntos);
  // Spec 030: el mismo resumen en texto; con otro rango dice cuál y, si se agrupa, cómo.
  const periodo =
    rango === RANGO_POR_DEFECTO
      ? `en las últimas ${puntos.length} sesiones`
      : `${datosRango.frase}${agrupado ? ` (${agrupado.toLowerCase()})` : ''}, ${puntos.length} ${
          puntos[0]?.agrupado === 'semana' ? 'semanas' : puntos[0]?.agrupado === 'mes' ? 'meses' : 'sesiones'
        }`;
  let resumenGrafica = '';
  if (puntos.length === 1) {
    resumenGrafica = `${datosMetrica.nombre}: ${formatearMetrica(primero)} ${unidadLeida} en una sesión`;
  } else if (puntos.length > 1) {
    resumenGrafica = `${datosMetrica.nombre} ${periodo}: ${
      primero === ultimo
        ? `se mantiene en ${formatearMetrica(primero)} ${unidadLeida}`
        : `de ${formatearMetrica(primero)} a ${formatearMetrica(ultimo)} ${unidadLeida}`
    }`;
  }
  const sesionesLista = [...historial].reverse().slice(0, MAX_SESIONES_LISTA);
  // Spec 114 (RF-6): su propia hoja «¿Qué significa?», encima de este modal.
  const [glosarioVisible, setGlosarioVisible] = useState(false);
  // Spec 124 (RF-3): la sesión abierta (su fecha) en una hoja encima de este modal.
  const [sesionAbierta, setSesionAbierta] = useState(null);
  // Si el padre se cierra con una hoja abierta, no debe reaparecer al reabrirlo (ajuste durante el render).
  const [visibleAnterior, setVisibleAnterior] = useState(visible);
  if (visible !== visibleAnterior) {
    setVisibleAnterior(visible);
    if (!visible) {
      setGlosarioVisible(false);
      setSesionAbierta(null);
      setCompartiendo(false);
    }
  }
  const abrirSesion = (fecha) => setSesionAbierta(fecha);

  return (
    <ModalAccesible visible={visible} transparent animationType="fade" onRequestClose={onCerrar}>
      <View style={[styles.backdrop, { paddingTop: insets.top + TOKENS.spacing.md }]}>
        <View style={styles.tarjeta}>
          <View style={styles.cabecera}>
            <View style={styles.cabeceraTextos}>
              <Text style={styles.etiquetaCabecera}>Progreso</Text>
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
            <Tocable
              accessibilityRole="button"
              accessibilityLabel="Cerrar"
              style={styles.botonCerrar}
              onPress={onCerrar}
            >
              <Feather name="x" size={20} color={TOKENS.colors.textSecondary} />
            </Tocable>
          </View>

          <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContenido} showsVerticalScrollIndicator={false}>
            {historial.length === 0 ? (
              <Text style={styles.textoAyuda}>Aún no hay sesiones de este ejercicio.</Text>
            ) : (
              <>
                {/* Spec 126 (RF-3): con «Más grande» o en pantallas estrechas, una ficha por fila, para que nada se parta. */}
                <View style={[styles.filaFichas, fichasApiladas && styles.filaFichasApiladas]}>
                  {fichasDePeso ? (
                    <>
                      <FichaRecord titulo="Peso máximo" record={records?.pesoMaximo} apilada={fichasApiladas} />
                      <FichaRecord titulo="1RM estimado" record={records?.mejor1RM} formatear={formatearKg} apilada={fichasApiladas} />
                      <FichaRecord titulo="Mejor volumen" record={records?.mejorVolumen} apilada={fichasApiladas} />
                    </>
                  ) : null}
                  {hayReps ? (
                    <FichaRecord
                      titulo="Más repeticiones"
                      record={records.mejoresReps}
                      apilada={fichasApiladas}
                      unidad="reps"
                      unidadLeida="repeticiones"
                    />
                  ) : null}
                  {hayTiempo ? (
                    <FichaRecord titulo="Mejor tiempo" record={records.mejorTiempo} apilada={fichasApiladas} unidad="s" unidadLeida="segundos" />
                  ) : null}
                </View>

                <TarjetaInicioAhora
                  nombre={nombreEjercicio}
                  datos={inicioAhora}
                  onCompartir={puedeCompartir ? () => setCompartiendo(true) : undefined}
                />

                {historial.length < 2 ? (
                  <Text style={styles.textoAyuda}>Registra este ejercicio otro día para ver tu progreso.</Text>
                ) : (
                  <View style={styles.bloqueGrafica}>
                    <View style={styles.selector} accessibilityRole="radiogroup" accessibilityLabel="Métrica de la gráfica">
                      {metricasVisibles.map((m) => {
                        const activa = m.clave === metrica;
                        return (
                          <Tocable
                            key={m.clave}
                            accessibilityRole="radio"
                            accessibilityLabel={m.nombre}
                            aria-checked={activa}
                            style={[styles.opcion, activa && styles.opcionActiva]}
                            onPress={() => setMetrica(m.clave)}
                          >
                            <Text style={[styles.textoOpcion, activa && styles.textoOpcionActiva]}>{m.titulo}</Text>
                          </Tocable>
                        );
                      })}
                    </View>

                    <View
                      style={styles.selectorRango}
                      accessibilityRole="radiogroup"
                      accessibilityLabel="Rango de la gráfica"
                    >
                      {RANGOS_EJERCICIO.map((r) => (
                        <Chip
                          key={r.clave}
                          etiqueta={r.titulo}
                          etiquetaAccesible={r.nombre}
                          seleccionado={r.clave === rango}
                          onPress={() => setRango(r.clave)}
                          style={styles.chipRango}
                        />
                      ))}
                    </View>

                    {puntos.length > 0 ? (
                      <>
                        <GraficaEjercicio
                          // M3: con otros puntos (otra cantidad o una sesión nueva) el recorrido empieza de cero.
                          key={`${metrica}-${rango}-${puntos.length}-${puntos[puntos.length - 1].fecha}`}
                          puntos={puntos}
                          metrica={metrica}
                          resumen={resumenGrafica}
                          onAbrirSesion={abrirSesion}
                          hoy={fechaHoy}
                        />
                        {agrupado ? <Text style={styles.nota}>{agrupado}</Text> : null}
                        <ExplicacionProgreso
                          nombre={nombreEjercicio}
                          rango={rango}
                          metrica={metrica}
                          puntos={puntos}
                          ultimaSesion={ultimaSesion}
                          onIrAConfiguracion={onIrAConfiguracion}
                        />
                      </>
                    ) : (
                      <Text style={styles.textoAyuda}>
                        {metricaConDatos ? 'No hay sesiones en este rango.' : 'Sin datos de peso para esta métrica.'}
                      </Text>
                    )}
                  </View>
                )}

                {/* Spec 271 (CA-12): la sugerencia de la regla de la app, sobre «Sesiones». */}
                <TarjetaProximaSesion
                  nombre={nombreEjercicio}
                  entrenamientos={entrenamientos}
                  perfil={perfil}
                  onIrAConfiguracion={onIrAConfiguracion}
                  onSugerenciaCambiada={onSugerenciaCambiada}
                />

                <Text style={styles.etiquetaSeccion}>Sesiones</Text>
                {sesionesLista.map((dia) => {
                  const mejor = dia.mejorSerie;
                  const rm = mejor ? estimar1RM(mejor.peso, mejor.repeticiones) : 0;
                  // Spec 126 (RF-7): un día de plancha muestra su serie más larga («40 s»).
                  const enSegundos = mejor?.segundos === true;
                  // Spec 278 (CA-4): sin peso, «Mi peso × 10», como en el resto de la app.
                  const textoSerie = !mejor
                    ? '—'
                    : enSegundos
                      ? textoDeSerie(mejor).texto
                      : mejor.peso > 0
                        ? `${formatearPesoSerie(mejor.peso)} kg × ${mejor.repeticiones}`
                        : `Mi peso × ${mejor.repeticiones}`;
                  const leidoSerie = !mejor
                    ? 'sin series'
                    : enSegundos
                      ? textoDeSerie(mejor).leido
                      : mejor.peso > 0
                        ? `${formatearPesoSerie(mejor.peso)} kilos por ${mejor.repeticiones}`
                        : `mi peso por ${mejor.repeticiones}`;
                  const leidoRM = fichasDePeso ? `, 1RM ${rm > 0 ? formatearKg(rm) : 'sin estimar'}` : '';
                  const fechaLarga = etiquetaFecha(dia.fecha, { conDiaSemana: false });
                  return (
                    <Pulsable
                      key={dia.fecha}
                      accessibilityRole="button"
                      accessibilityLabel={`${fechaLarga}: ${leidoSerie}${leidoRM}. Abrir sesión`}
                      onPress={() => abrirSesion(dia.fecha)}
                      style={({ pressed }) => [styles.filaSesion, pressed && styles.filaSesionPulsada]}
                    >
                      {/* Spec 312 (CA-8a): la fecha en su propia línea; la serie y el 1RM debajo. */}
                      <View style={styles.cuerpoSesion}>
                        <Text style={styles.fechaSesion}>{fechaLarga}</Text>
                        <View style={styles.datosSesion}>
                          <Text style={styles.serieSesion}>{textoSerie}</Text>
                          {fichasDePeso ? (
                            <Text style={styles.rmSesion}>{rm > 0 ? `1RM ${formatearKg(rm)}` : '1RM —'}</Text>
                          ) : null}
                        </View>
                      </View>
                      <Feather name="chevron-right" size={16} color={TOKENS.colors.textMuted} style={styles.chevron} />
                    </Pulsable>
                  );
                })}

                {historial.length > MAX_SESIONES_LISTA ? (
                  <Text style={styles.nota}>{`Se muestran las ${MAX_SESIONES_LISTA} sesiones más recientes de ${historial.length}.`}</Text>
                ) : null}

                {fichasDePeso ? (
                  <Text style={styles.nota}>
                    1RM: el peso que podrías levantar una sola vez, estimado con tus series (hasta 12 repeticiones).
                  </Text>
                ) : null}
              </>
            )}
            <BotonGlosario onPress={() => setGlosarioVisible(true)} style={styles.botonGlosario} />
          </ScrollView>
        </View>
      </View>
      <HojaGlosario visible={visible && glosarioVisible} enfoque="serie" onCerrar={() => setGlosarioVisible(false)} />
      <HojaSesionEjercicio
        visible={visible && sesionAbierta !== null}
        fecha={sesionAbierta}
        nombreEjercicio={nombreEjercicio}
        entrenamientos={entrenamientos}
        hoy={fechaHoy}
        onCerrar={() => setSesionAbierta(null)}
      />
      {visible && compartiendo && puedeCompartir && inicioAhora ? (
        <ModalCompartirEntreno
          visible
          variante="progreso"
          progreso={{ nombre: nombreEjercicio, datos: inicioAhora }}
          onCerrar={() => setCompartiendo(false)}
        />
      ) : null}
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
  titulo: { ...TOKENS.typography.tituloHoja, color: TOKENS.colors.textPrimary },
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
  filaFichasApiladas: { flexDirection: 'column' },
  // Spec 126 (RF-3): `flex: 1` solo en fila; en columna (flexBasis 0) la ficha se quedaría sin alto.
  fichaEnFila: { flex: 1 },
  // Spec 299: cifras en columnas, sin caja.
  ficha: {
    paddingVertical: TOKENS.spacing.sm,
  },
  fichaTitulo: { ...TOKENS.typography.metricLabel },
  fichaValor: { ...TOKENS.typography.metricValue, fontSize: TOKENS.fontSize.lg, marginTop: TOKENS.spacing.xs },
  fichaFecha: { fontSize: TOKENS.fontSize.xs, color: TOKENS.colors.textMuted, marginTop: 2 },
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
  textoOpcion: { fontSize: TOKENS.fontSize.sm, fontWeight: '600', color: TOKENS.colors.textSecondary },
  textoOpcionActiva: { color: TOKENS.colors.textInverse },
  selectorRango: { flexDirection: 'row', flexWrap: 'wrap', gap: TOKENS.spacing.sm, marginBottom: TOKENS.spacing.md },
  chipRango: { flexGrow: 1 },
  etiquetaSeccion: { ...TOKENS.typography.labelCategory, marginBottom: TOKENS.spacing.sm },
  filaSesion: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: TOKENS.touchTarget.minSize,
    paddingVertical: TOKENS.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: TOKENS.colors.borderSubtle,
  },
  cuerpoSesion: { flex: 1 },
  datosSesion: { flexDirection: 'row', marginTop: TOKENS.spacing.xs },
  fechaSesion: { fontSize: TOKENS.fontSize.sm, color: TOKENS.colors.textSecondary },
  serieSesion: { flex: 1, fontSize: TOKENS.fontSize.sm, fontWeight: '700', color: TOKENS.colors.textPrimary },
  rmSesion: { flex: 1, fontSize: TOKENS.fontSize.sm, color: TOKENS.colors.textSecondary, textAlign: 'right' },
  filaSesionPulsada: { backgroundColor: TOKENS.colors.surfaceElevated },
  chevron: { marginLeft: TOKENS.spacing.xs },
  textoAyuda: { fontSize: TOKENS.fontSize.sm, color: TOKENS.colors.textSecondary, marginBottom: TOKENS.spacing.md },
  nota: { fontSize: TOKENS.fontSize.xs, color: TOKENS.colors.textMuted, marginTop: TOKENS.spacing.md },
});
