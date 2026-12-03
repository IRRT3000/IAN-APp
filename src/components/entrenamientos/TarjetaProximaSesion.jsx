/**
 * «Mi próxima sesión» en «Ver progreso» (Spec 271, CA-12 y CA-13): la sugerencia de la regla de la app, sin IA.
 * Solo lee las rutinas (para el objetivo); no escribe nada ni llama a Gemini.
 * Spec 272: «Explicar con IA» redacta solo el porqué (CA-8 a CA-11). Al abrir solo se lee la caché; la IA se llama
 * solo al tocar el botón. Si falla, se queda el porqué fijo con una línea de aviso, sin diálogo.
 * Spec 273 (CA-3 y CA-13): «Usar en mi próxima sesión» guarda la sugerencia para Live Mode; solo si la decisión se
 * basó en la misma última sesión que ve Live Mode (`ultimaSesionEjercicio`).
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../base/Texto';
import BotonIA from '../base/BotonIA';
import Boton from '../base/Boton';
import { TOKENS } from '../../theme/tokens';
import { cargarRutinas } from '../../services/rutinas';
import {
  PIE_PROGRESION,
  SESIONES_MINIMAS,
  decidirProgresion,
  limpiarSesiones,
  sesionesDeEjercicio,
  sugerenciaVigente,
  textoPrevias,
  textoProgresion,
  tratarComoMenor,
} from '../../utils/progresionSugerida';
import { ultimaSesionEjercicio } from '../../utils/progresoEjercicio';
import { objetivoDeHoy } from '../../utils/objetivoSerie';
import { explicacionObjetivo, resumenSeriesCorto } from './TarjetaUltimaSesion';
import {
  cargarProgresionesPendientes,
  guardarProgresionPendiente,
  quitarProgresionPendiente,
} from '../../services/progresionPendiente';
import { mostrarAlerta } from '../../utils/alertUtils';
import { claveProgresionIA, construirContextoProgresion, firmaProgresionIA } from '../../utils/progresionIA';
import { leerProgresionIA, redactarProgresion } from '../../services/progresionIA';
import { anunciar } from '../../utils/accesibilidad';
import { vibrarError, vibrarExito } from '../../services/haptics';

const C = TOKENS.colors;
const T = TOKENS.typography;

const TEXTO_FALLO_IA = 'No se pudo redactar con IA. Te dejo la explicación de la app.';
const TEXTO_DATOS_RAROS = 'Tu última sesión tiene datos raros: revísala para poder usar la sugerencia';

export default function TarjetaProximaSesion({
  nombre,
  entrenamientos,
  perfil = null,
  onIrAConfiguracion,
  onSugerenciaCambiada,
}) {
  const [rutinas, setRutinas] = useState([]);
  useEffect(() => {
    let vigente = true;
    (async () => {
      const lista = await cargarRutinas();
      if (vigente) setRutinas(lista);
    })();
    return () => {
      vigente = false;
    };
  }, []);

  const decision = useMemo(
    () => decidirProgresion({ entrenamientos, nombre, rutinas, menor: tratarComoMenor(perfil) }),
    [entrenamientos, nombre, rutinas, perfil]
  );
  // Spec 273 (CA-13): la misma última sesión que verá Live Mode.
  const ultimaSesion = useMemo(() => ultimaSesionEjercicio(entrenamientos, nombre), [entrenamientos, nombre]);
  // Spec 279 (CA-6): con pocas sesiones, el mismo «Objetivo de hoy» que Live Mode (Spec 083).
  const objetivoPocos =
    decision.tipo === 'pocosDatos' && decision.modo !== 'tiempo' ? objetivoDeHoy(ultimaSesion) : null;
  const { titulo, porque } = objetivoPocos
    ? {
        titulo: `Próxima vez: ${resumenSeriesCorto(objetivoPocos.series)}`,
        porque: `${explicacionObjetivo(objetivoPocos)} · Con ${SESIONES_MINIMAS} sesiones te doy una sugerencia completa: llevas ${decision.motivo.sesiones}.`,
      }
    : textoProgresion(decision);
  const conDecision = decision.tipo !== 'pocosDatos';
  const coincide = conDecision && decision.basadaEn !== null && decision.basadaEn === ultimaSesion?.fecha;
  const [pendientes, setPendientes] = useState({});
  useEffect(() => {
    let vigente = true;
    cargarProgresionesPendientes().then((mapa) => {
      if (vigente) setPendientes(mapa);
    });
    return () => {
      vigente = false;
    };
  }, []);
  const guardada = coincide ? sugerenciaVigente(pendientes, nombre, ultimaSesion) : null;
  const cambiandoRef = useRef(false);

  const sesiones = useMemo(() => limpiarSesiones(sesionesDeEjercicio(entrenamientos, nombre)).validas, [entrenamientos, nombre]);
  const contexto = useMemo(
    () => construirContextoProgresion({ nombre, decision, sesiones, perfil }),
    [nombre, decision, sesiones, perfil]
  );
  const fecha = contexto ? contexto.sesiones[contexto.sesiones.length - 1].fecha : null;
  const firma = contexto ? firmaProgresionIA(contexto) : null;
  const base = contexto ? claveProgresionIA(nombre, fecha) : null;
  const llave = base && firma ? `${base}|${firma}` : null;
  const [estado, setEstado] = useState({ llave: null, entrada: null });
  const [pidiendo, setPidiendo] = useState(null);
  const [fallo, setFallo] = useState(null);
  const montadoRef = useRef(true);
  const llaveRef = useRef(llave);
  useEffect(() => {
    llaveRef.current = llave;
  }, [llave]);
  useEffect(() => {
    montadoRef.current = true;
    return () => {
      montadoRef.current = false;
    };
  }, []);

  // CA-7: abrir solo lee la caché.
  useEffect(() => {
    if (!llave) return undefined;
    let vigente = true;
    leerProgresionIA(nombre, fecha, firma).then((entrada) => {
      if (vigente) setEstado({ llave, entrada });
    });
    return () => {
      vigente = false;
    };
  }, [llave, nombre, fecha, firma]);

  const entrada = llave && estado.llave === llave ? estado.entrada : null;

  const pedir = async () => {
    const pedida = llave;
    setPidiendo(pedida);
    setFallo(null);
    try {
      const nueva = await redactarProgresion({ nombre, decision, sesiones, perfil });
      if (!montadoRef.current || !nueva || llaveRef.current !== pedida) return;
      setEstado({ llave: pedida, entrada: nueva });
      vibrarExito();
      anunciar('Explicación lista');
    } catch {
      // CA-9: sin diálogo; se queda el porqué fijo con la línea de aviso.
      if (!montadoRef.current || llaveRef.current !== pedida) return;
      vibrarError();
      setFallo(pedida);
    } finally {
      if (montadoRef.current) setPidiendo((actual) => (actual === pedida ? null : actual));
    }
  };

  // CA-3: guardar o quitar con candado ante el doble toque; un fallo avisa y no cambia el estado.
  const cambiarSugerencia = async (usar) => {
    if (cambiandoRef.current) return;
    cambiandoRef.current = true;
    try {
      const mapa = usar ? await guardarProgresionPendiente(nombre, decision) : await quitarProgresionPendiente(nombre);
      if (mapa && montadoRef.current) setPendientes(mapa);
      onSugerenciaCambiada?.();
    } catch (error) {
      mostrarAlerta('Error al guardar', error?.message || 'No se pudo guardar la sugerencia.', [{ text: 'OK' }]);
    } finally {
      cambiandoRef.current = false;
    }
  };

  return (
    <View style={styles.tarjeta} testID="tarjeta-proxima-sesion">
      <Text style={styles.encabezado} accessibilityRole="header" aria-level={3}>
        Mi próxima sesión
      </Text>
      <Text style={styles.etiqueta}>Sugerencia</Text>
      <Text style={styles.titulo}>{titulo}</Text>
      <Text style={styles.porque}>{entrada ? entrada.porque : porque}</Text>
      {textoPrevias(decision) ? <Text style={styles.porque}>{textoPrevias(decision)}</Text> : null}
      {entrada ? <Text style={styles.marca}>Redactado con IA</Text> : null}
      {!entrada && fallo !== null && fallo === llave ? <Text style={styles.porque}>{TEXTO_FALLO_IA}</Text> : null}
      {decision.motivo.limitadoPorEdad ? <Text style={styles.porque}>Sumamos repeticiones antes que peso.</Text> : null}
      {llave && !entrada && decision.tipo !== 'pocosDatos' ? (
        <BotonIA
          texto="Explicar con IA"
          etiquetaAccesible="Explicar con IA mi próxima sesión"
          variante="secundario"
          apartado="entrenos"
          ocupado={pidiendo === llave}
          onPress={pedir}
          onIrAConfiguracion={onIrAConfiguracion}
          testID="boton-explicar-proxima-sesion"
          style={styles.boton}
        />
      ) : null}
      {conDecision && !coincide ? <Text style={styles.porque}>{TEXTO_DATOS_RAROS}</Text> : null}
      {coincide && !guardada ? (
        <Boton
          variante="secundario"
          icono="play"
          texto="Usar en mi próxima sesión"
          onPress={() => cambiarSugerencia(true)}
          style={styles.boton}
        />
      ) : null}
      {guardada ? (
        <View style={styles.lista}>
          <Text style={styles.porque}>Lista para tu próxima sesión</Text>
          <Boton
            variante="fantasma"
            texto="Quitar"
            etiqueta="Quitar la sugerencia de tu próxima sesión"
            onPress={() => cambiarSugerencia(false)}
          />
        </View>
      ) : null}
      <Text style={styles.pie}>{PIE_PROGRESION}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    marginBottom: TOKENS.spacing.md,
    backgroundColor: C.surfaceElevated,
    borderRadius: TOKENS.radii.md,
    padding: TOKENS.spacing.ms,
  },
  encabezado: { ...T.labelCategory, marginBottom: TOKENS.spacing.xs },
  etiqueta: { ...T.caption, color: C.textMuted },
  titulo: { ...T.title, marginTop: TOKENS.spacing.xs },
  porque: { ...T.callout, color: C.textSecondary, marginTop: TOKENS.spacing.xs },
  pie: { ...T.caption, color: C.textMuted, marginTop: TOKENS.spacing.sm },
  marca: { ...T.caption, color: C.textMuted, marginTop: TOKENS.spacing.xs },
  boton: { marginTop: TOKENS.spacing.sm },
  lista: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' },
});
