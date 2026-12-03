/**
 * «Plan de repaso» de Estudio (Spec 117, RF-4, I5, M6). Tarjeta propia, separada del análisis del día.
 * - Mira las sesiones de los últimos 14 días (todas las de `cargarSesionesEstudio`), sin apuntes.
 * - `BotonIA` siempre visible (apartado `estudio`): sin clave, apagado y con «Ir a Configuración»; sin sesiones
 *   en 14 días, apagado con su motivo y 0 llamadas.
 * - El plan se guarda por día: reabrir Estudio no vuelve a llamar a Gemini.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BotonIA, EncabezadoSeccion, Tarjeta, Text } from '../base';
import { TOKENS } from '../../theme/tokens';
import { contextoRepaso } from '../../utils/planRepaso';
import { leerUltimoPlanRepaso, pedirPlanRepaso } from '../../services/planRepaso';
import { etiquetaFechaConAnioSiOtro } from '../../utils/etiquetasFecha';
import { mostrarAlerta } from '../../utils/alertUtils';
import { anunciar } from '../../utils/accesibilidad';
import { vibrarError, vibrarExito } from '../../services/haptics';
import { reproducirSonido } from '../../services/sonidos';

const C = TOKENS.colors;
const T = TOKENS.typography;
export const MOTIVO_SIN_SESIONES_REPASO = 'Registra una sesión de estudio para tener un plan';
const ETIQUETA_CUANDO = { hoy: 'Hoy', mañana: 'Mañana', 'esta semana': 'Esta semana' };

export default function TarjetaPlanRepaso({ fechaHoy, sesiones = [], materias = [], onIrAConfiguracion }) {
  const [estado, setEstado] = useState({ fecha: null, entrada: null });
  const montadoRef = useRef(true);
  useEffect(
    () => () => {
      montadoRef.current = false;
    },
    []
  );

  useEffect(() => {
    let vigente = true;
    // Spec 269 (CA-4): sin plan de hoy, el más reciente guardado (sin llamar a Gemini).
    leerUltimoPlanRepaso(fechaHoy).then((entrada) => {
      if (vigente) setEstado({ fecha: fechaHoy, entrada });
    });
    return () => {
      vigente = false;
    };
  }, [fechaHoy]);

  const contexto = useMemo(() => contextoRepaso(sesiones, fechaHoy, materias), [sesiones, fechaHoy, materias]);
  const entrada = estado.fecha === fechaHoy ? estado.entrada : null;
  const sinSesiones = contexto.temas.length === 0;
  const esDeOtroDia = Boolean(entrada && entrada.fecha !== fechaHoy);
  // Spec 269 (CA-5): en un plan de otro día la fecha ya lo dice.
  const desactualizado = Boolean(
    entrada && !esDeOtroDia && typeof entrada.firma === 'string' && entrada.firma !== contexto.firma
  );

  const pedir = async () => {
    const dia = fechaHoy;
    try {
      const nueva = await pedirPlanRepaso({ fecha: dia, contexto });
      if (!montadoRef.current || !nueva) return;
      setEstado({ fecha: dia, entrada: nueva });
      vibrarExito();
      reproducirSonido('exito');
      anunciar('Plan de repaso listo');
    } catch (error) {
      const mensaje = error?.message || 'Gemini no respondió. Inténtalo de nuevo.';
      // Si ya se salió de Estudio, un diálogo saldría de la nada: solo se anuncia.
      if (!montadoRef.current) {
        anunciar(`No se pudo armar el plan. ${mensaje}`);
        return;
      }
      vibrarError();
      reproducirSonido('error');
      mostrarAlerta('No se pudo armar el plan', mensaje, [{ text: 'Entendido', style: 'cancel' }]);
    }
  };

  return (
    <Tarjeta style={styles.tarjeta}>
      <View testID="tarjeta-plan-repaso">
        <EncabezadoSeccion etiqueta="Plan de repaso" style={styles.encabezado} />
        <Text style={styles.ayuda}>Qué repasar, según tus últimos 14 días.</Text>
        {entrada ? (
          <View style={styles.lista} testID="plan-repaso-items">
            {esDeOtroDia ? (
              <Text style={styles.fechaPlan}>
                {`Plan del ${etiquetaFechaConAnioSiOtro(entrada.fecha, fechaHoy, { conDiaSemana: false })}`}
              </Text>
            ) : null}
            {entrada.plan.items.map((item, i) => (
              <View key={`r-${i}`} style={styles.item}>
                <Text style={styles.cuando}>
                  {`${ETIQUETA_CUANDO[item.cuando] ?? item.cuando}${item.minutos ? ` · ${item.minutos} min` : ''}`}
                </Text>
                <Text style={styles.tema}>{`${item.materia}: ${item.tema}`}</Text>
                <Text style={styles.motivo}>{item.motivo}</Text>
              </View>
            ))}
            {desactualizado ? <Text style={styles.nota}>Registraste sesiones después de este plan.</Text> : null}
          </View>
        ) : null}
      </View>
      <BotonIA
        texto={entrada ? 'Volver a armar el plan' : 'Plan de repaso'}
        etiquetaAccesible={entrada ? 'Volver a armar el plan de repaso con IA' : 'Plan de repaso con IA'}
        variante="secundario"
        apartado="estudio"
        motivoNoDisponible={sinSesiones ? MOTIVO_SIN_SESIONES_REPASO : undefined}
        onPress={pedir}
        onIrAConfiguracion={onIrAConfiguracion}
        textoOcupado="Armando el plan…"
        style={styles.accion}
        testID="boton-plan-repaso"
      />
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  tarjeta: { marginTop: TOKENS.spacing.md },
  encabezado: { minHeight: 0, marginBottom: TOKENS.spacing.xs },
  ayuda: { ...T.callout, color: C.textSecondary },
  lista: { marginTop: TOKENS.spacing.sm },
  fechaPlan: { ...T.caption, color: C.textSecondary },
  item: { marginTop: TOKENS.spacing.sm },
  cuando: { ...T.caption, color: C.textSecondary },
  tema: { ...T.body, color: C.textPrimary },
  motivo: { ...T.callout, color: C.textSecondary },
  nota: { ...T.caption, color: C.textMuted, marginTop: TOKENS.spacing.sm },
  accion: { marginTop: TOKENS.spacing.md },
});
