/**
 * «Analizar mi sesión» bajo la lista del día de Entrenos (Spec 115, RF-4).
 * - Día con fuerza y sin análisis: el `BotonIA` (sin clave, apagado y con «Ir a Configuración»).
 * - Con análisis guardado: la tarjeta con el veredicto en grande, las viñetas y la «Próxima vez» destacada (Spec 149),
 *   «Cerrar» y «Volver a analizar». Los análisis largos guardados antes se recortan con «…» al mostrarlos.
 *   Se lee de lo guardado: reabrir Entrenos no vuelve a llamar a Gemini (CA-3).
 * - Un fallo (también una respuesta que no cumple el esquema) muestra el error y no guarda nada.
 * - Spec 148: con análisis y menú de compartir del sistema (`puedeCompartir`, nunca en la web), «Compartir» abre la
 *   imagen 9:16 del análisis, con la insignia de récord si la sesión lo tiene.
 * - Spec 262 (CA-5): `conCerrar={false}` quita su «Cerrar» cuando la envuelve una tarjeta que ya tiene el suyo.
 * - Spec 155: mientras se analiza por primera vez, la tarjeta muestra el esqueleto del resultado; al llegar, el
 *   veredicto, las viñetas y la «Próxima vez» entran por partes. Se anuncia «Analizando tu sesión» y «Análisis listo».
 */
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Boton, BotonIA, EncabezadoSeccion, Esqueleto, ParteEntrada, Text } from '../base';
import DestelloIA from '../base/DestelloIA';
import { TOKENS } from '../../theme/tokens';
import { analizarSesionDelDia, leerAnalisisSesion } from '../../services/analisisSesion';
import { firmaSeriesSesion, firmaSesion } from '../../utils/analisisSesion';
import { soloFuerza } from '../../utils/cardio';
import { datosSesionParaCompartir } from '../../utils/tarjetaCompartir';
import ModalCompartirEntreno from './ModalCompartirEntreno';
import { mostrarAlerta } from '../../utils/alertUtils';
import { anunciar } from '../../utils/accesibilidad';
import { vibrarError, vibrarExito } from '../../services/haptics';
import { reproducirSonido } from '../../services/sonidos';
import { useEscalaEfectiva } from '../../utils/escalaTexto';

const C = TOKENS.colors;
const T = TOKENS.typography;

export default function TarjetaAnalisisSesion({
  fecha,
  registrosDelDia = [],
  entrenamientos = [],
  onIrAConfiguracion,
  puedeCompartir = false,
  conCerrar = true,
}) {
  // Spec 148: datos de la imagen (se calculan al pulsar «Compartir», no en cada render).
  const [compartiendo, setCompartiendo] = useState(null);
  // Spec 308 (CA-4): a menos de 400 px o con letra grande, las acciones se apilan para verse completas.
  const { width } = useWindowDimensions();
  const escala = useEscalaEfectiva();
  const apilarAcciones = width < 400 || escala > 1;
  const [estado, setEstado] = useState({ fecha: null, entrada: null });
  // «Cerrar» vale para el día en que se pulsó (al cambiar de día, la tarjeta vuelve a verse).
  const [cerradaEn, setCerradaEn] = useState(null);
  // El día que se está analizando (otro día de la tira no queda «Analizando…»).
  const [analizandoFecha, setAnalizandoFecha] = useState(null);
  // Spec 155 (CA-2): el resultado recién llegado entra por partes; `n` remonta las partes en cada llegada.
  const [llegada, setLlegada] = useState({ fecha: null, n: 0 });
  const montadoRef = useRef(true);
  const fechaRef = useRef(fecha);
  useEffect(() => {
    fechaRef.current = fecha;
  }, [fecha]);
  useEffect(
    () => () => {
      montadoRef.current = false;
    },
    []
  );

  useEffect(() => {
    let vigente = true;
    leerAnalisisSesion(fecha).then((entrada) => {
      if (vigente) setEstado({ fecha, entrada });
    });
    return () => {
      vigente = false;
    };
  }, [fecha]);

  const fuerza = soloFuerza(registrosDelDia);
  const entrada = estado.fecha === fecha ? estado.entrada : null;
  const leido = estado.fecha === fecha;

  const analizar = async () => {
    const dia = fecha;
    setAnalizandoFecha(dia);
    anunciar('Analizando tu sesión');
    try {
      const nueva = await analizarSesionDelDia({ fecha: dia, registrosDelDia, entrenamientos });
      if (!montadoRef.current || !nueva || fechaRef.current !== dia) return;
      setEstado({ fecha: dia, entrada: nueva });
      setCerradaEn(null);
      setLlegada((l) => ({ fecha: dia, n: l.n + 1 }));
      vibrarExito();
      reproducirSonido('exito');
      anunciar('Análisis listo');
    } catch (error) {
      // Si el usuario ya cambió de día, el error de otro día no se muestra aquí.
      if (!montadoRef.current || fechaRef.current !== dia) return;
      vibrarError();
      reproducirSonido('error');
      mostrarAlerta(
        'No se pudo analizar la sesión',
        error?.message || 'Gemini no respondió. Inténtalo de nuevo.',
        [{ text: 'Entendido', style: 'cancel' }]
      );
    } finally {
      if (montadoRef.current) setAnalizandoFecha((actual) => (actual === dia ? null : actual));
    }
  };

  if (!leido) return null;
  if (!entrada && fuerza.length === 0) return null;

  if (!entrada) {
    const cargando = analizandoFecha === fecha;
    return (
      <View style={styles.bloque}>
        {cargando ? (
          <View aria-busy testID="analisis-sesion-cargando" style={styles.carga}>
            <EncabezadoSeccion etiqueta="Análisis de la sesión" style={styles.encabezado} />
            <Esqueleto forma="analisis" />
          </View>
        ) : null}
        <BotonIA
          texto="Analizar mi sesión"
          etiquetaAccesible="Analizar mi sesión con IA"
          forma="fila"
          detalle="La IA revisa tus series y te dice qué subir"
          apartado="entrenos"
          key={fecha}
          ocupado={analizandoFecha === fecha}
          onPress={analizar}
          onIrAConfiguracion={onIrAConfiguracion}
          testID="boton-analizar-sesion"
        />
      </View>
    );
  }

  if (cerradaEn === fecha) {
    return (
      <View style={styles.bloque}>
        <Boton
          variante="fantasma"
          iconoNodo={<DestelloIA />}
          texto="Ver análisis de la sesión"
          onPress={() => setCerradaEn(null)}
          anchoCompleto
        />
      </View>
    );
  }

  const { resumen, puntos, sugerencia } = entrada.analisis;
  // Spec 268 (CA-6): también si cambiaron las series (solo en análisis guardados con `firmaSeries`).
  const desactualizado =
    fuerza.length > 0 &&
    ((typeof entrada.firma === 'string' && entrada.firma !== firmaSesion(fuerza)) ||
      (typeof entrada.firmaSeries === 'string' && entrada.firmaSeries !== firmaSeriesSesion(fuerza)));
  const animar = llegada.fecha === fecha;

  return (
    <View style={styles.bloque}>
      <View testID="analisis-sesion" aria-busy={analizandoFecha === fecha || undefined}>
        <EncabezadoSeccion etiqueta="Análisis de la sesión" style={styles.encabezado} />
        <ParteEntrada key={`v-${llegada.n}`} indice={0} animar={animar}>
          <Text style={styles.resumen} testID="analisis-sesion-veredicto">
            {resumen}
          </Text>
        </ParteEntrada>
        {puntos.map((p, i) => (
          <ParteEntrada key={`p-${i}-${llegada.n}`} indice={i + 1} animar={animar} style={styles.filaPunto}>
            <Text style={styles.vineta} aria-hidden>
              ·
            </Text>
            <Text style={styles.punto}>{p}</Text>
          </ParteEntrada>
        ))}
        {sugerencia ? (
          <ParteEntrada
            key={`s-${llegada.n}`}
            indice={puntos.length + 1}
            animar={animar}
            style={styles.sugerencia}
            testID="analisis-sesion-proxima"
          >
            <Text style={styles.etiquetaSugerencia}>{`Próxima vez · ${sugerencia.ejercicio}`}</Text>
            <Text style={styles.textoSugerencia}>{sugerencia.texto}</Text>
          </ParteEntrada>
        ) : null}
        {desactualizado ? (
          <Text style={styles.nota}>Cambiaste los ejercicios o las series de este día después del análisis.</Text>
        ) : null}
      </View>
      <View style={[styles.acciones, apilarAcciones && styles.accionesApiladas]}>
        {conCerrar ? (
          <Boton
            variante="fantasma"
            texto="Cerrar"
            etiqueta="Cerrar el análisis de la sesión"
            onPress={() => {
              setCerradaEn(fecha);
              // Al reabrir «Ver análisis» no se repite la entrada por partes.
              setLlegada((l) => ({ ...l, fecha: null }));
            }}
            style={apilarAcciones ? null : styles.accion}
          />
        ) : null}
        {puedeCompartir ? (
          <Boton
            variante="secundario"
            icono="share"
            texto="Compartir"
            etiqueta="Compartir el análisis de la sesión como imagen"
            onPress={() =>
              setCompartiendo({ fecha, datosSesion: datosSesionParaCompartir({ registros: registrosDelDia, entrenamientos }) })
            }
            style={apilarAcciones ? null : styles.accion}
          />
        ) : null}
        {fuerza.length > 0 ? (
          <BotonIA
            texto="Volver a analizar"
            etiquetaAccesible="Volver a analizar mi sesión con IA"
            variante="secundario"
            key={fecha}
            ocupado={analizandoFecha === fecha}
            onPress={analizar}
            onIrAConfiguracion={onIrAConfiguracion}
            style={apilarAcciones ? null : styles.accion}
          />
        ) : null}
      </View>
      {compartiendo && compartiendo.fecha === fecha ? (
        <ModalCompartirEntreno
          visible
          variante="analisis"
          fecha={fecha}
          analisis={entrada.analisis}
          datosSesion={compartiendo.datosSesion}
          onCerrar={() => setCompartiendo(null)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bloque: { marginTop: TOKENS.spacing.md },
  carga: { marginBottom: TOKENS.spacing.sm },
  encabezado: { minHeight: 0, marginBottom: TOKENS.spacing.sm },
  // Spec 149: el veredicto se lee en 1 segundo (tipografía de título).
  resumen: { ...T.title2, color: C.textPrimary, marginBottom: TOKENS.spacing.md },
  filaPunto: { flexDirection: 'row', gap: TOKENS.spacing.sm, marginBottom: TOKENS.spacing.xs },
  vineta: { ...T.body, color: C.textSecondary },
  punto: { ...T.callout, color: C.textSecondary, flexShrink: 1 },
  sugerencia: {
    marginTop: TOKENS.spacing.md,
    paddingLeft: TOKENS.spacing.md,
    borderLeftWidth: TOKENS.borders.widthFocus,
    borderLeftColor: C.accent,
  },
  etiquetaSugerencia: { ...T.caption, color: C.accent, marginBottom: TOKENS.spacing.xs },
  textoSugerencia: { ...T.callout, color: C.textPrimary },
  nota: { ...T.caption, color: C.textMuted, marginTop: TOKENS.spacing.sm },
  acciones: { flexDirection: 'row', flexWrap: 'wrap', gap: TOKENS.spacing.sm, marginTop: TOKENS.spacing.md },
  accion: { flexGrow: 1, flexBasis: 140 },
  accionesApiladas: { flexDirection: 'column' },
});
