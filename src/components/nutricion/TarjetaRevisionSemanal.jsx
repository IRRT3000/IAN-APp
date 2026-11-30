/**
 * Sección «Revisión semanal» de la meta diaria de Nutrición (Spec 089): gasto real estimado con las comidas y el
 * peso, y una meta propuesta que se guarda como meta propia. Lee los pesos al montar (Nutrición no los tiene);
 * Nutrición se vuelve a montar al entrar en la pestaña, así que un peso nuevo se ve al volver.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../base/Texto';
import Boton from '../base/Boton';
import { TOKENS } from '../../theme/tokens';
import { cargarCambiosFisicos, cargarMetaNutricion, guardarMetaNutricion } from '../../services/storage';
import {
  estimarGasto,
  metaPropuesta,
  textoDetalleGasto,
  textoFalta,
  textoGasto,
  textoMotivoPropuesta,
} from '../../utils/gastoAdaptativo';
import { mostrarAlerta } from '../../utils/alertUtils';
import { suscribirCambioHabitos } from '../../utils/avisoHabitos';

const C = TOKENS.colors;
const T = TOKENS.typography;

export default function TarjetaRevisionSemanal({ comidas, perfil, metaActiva, fechaHoy, onMetaGuardada }) {
  const [pesos, setPesos] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const guardandoRef = useRef(false);
  const montadoRef = useRef(true);

  useEffect(() => {
    montadoRef.current = true;
    let vigente = true;
    let lectura = 0;
    const leer = () => {
      lectura += 1;
      const esta = lectura;
      cargarCambiosFisicos().then((lista) => {
        if (vigente && esta === lectura) setPesos(Array.isArray(lista) ? lista : []);
      });
    };
    leer();
    // Spec 131: tras restaurar un respaldo (o guardar un peso desde otra pantalla) se avisa y se releen los pesos.
    const quitar = suscribirCambioHabitos(leer);
    return () => {
      vigente = false;
      montadoRef.current = false;
      quitar();
    };
  }, []);

  const metaKcal = Number(metaActiva?.calorias) || 0;
  const estimacion = useMemo(
    () => (pesos ? estimarGasto({ comidas, registrosPeso: pesos, hoy: fechaHoy, metaKcal }) : null),
    [pesos, comidas, fechaHoy, metaKcal]
  );
  const propuesta = useMemo(
    () => (estimacion?.gasto ? metaPropuesta({ estimacion, perfil, metaActiva }) : null),
    [estimacion, perfil, metaActiva]
  );

  // Mientras cargan los pesos no se pinta nada, para no mostrar un instante «falta peso».
  if (!estimacion) return null;

  const usarPropuesta = async () => {
    if (guardandoRef.current || !propuesta) return;
    guardandoRef.current = true;
    setGuardando(true);
    try {
      // Spec 102: la meta guardada de antes (no la activa de la prop: la automática se calcula y no se guarda),
      // para que «Deshacer» la vuelva a dejar tal cual.
      const previa = await cargarMetaNutricion();
      // `topado` solo explica la cifra; no se guarda.
      const { topado: _topado, ...meta } = propuesta;
      const guardada = await guardarMetaNutricion({ modo: 'manual', ...meta });
      // Siempre: la meta ya está guardada y Nutrición debe reflejarla aunque esta sección se haya ocultado.
      onMetaGuardada?.(guardada, previa);
    } catch {
      if (montadoRef.current) mostrarAlerta('No se pudo guardar la meta', 'Inténtalo de nuevo en un momento.');
    } finally {
      guardandoRef.current = false;
      if (montadoRef.current) setGuardando(false);
    }
  };

  return (
    <View style={styles.seccion}>
      <Text style={styles.titulo}>Revisión semanal</Text>
      {estimacion.gasto ? (
        <>
          <Text style={styles.cifra}>{textoGasto(estimacion)}</Text>
          <Text style={styles.detalle}>{textoDetalleGasto(estimacion)}</Text>
          {propuesta ? (
            <>
              <Boton
                variante="secundario"
                texto={`Usar ${propuesta.calorias} kcal como meta`}
                onPress={usarPropuesta}
                deshabilitado={guardando}
                style={styles.boton}
              />
              {textoMotivoPropuesta({ propuesta, metaActual: metaKcal }).map((frase) => (
                <Text key={frase} style={styles.nota}>
                  {frase}
                </Text>
              ))}
              <Text style={styles.nota}>
                Pasará a ser tu meta propia; puedes volver a la automática en Editar meta.
              </Text>
            </>
          ) : metaPropuestaPosible(perfil, estimacion, metaActiva) ? (
            <Text style={styles.detalle}>Tu meta ya encaja con tu gasto real.</Text>
          ) : null}
        </>
      ) : (
        <Text style={styles.detalle}>{textoFalta(estimacion)}</Text>
      )}
      <Text style={styles.nota}>Funciona mejor si registras todo lo que comes.</Text>
    </View>
  );
}

/**
 * «Ya está cerca» solo tiene sentido si habría propuesta con más diferencia: perfil completo de adulto. Se comprueba
 * pidiendo la propuesta sin meta activa (sin tope ni umbral).
 */
function metaPropuestaPosible(perfil, estimacion, metaActiva) {
  if (!(Number(metaActiva?.calorias) > 0)) return false;
  return metaPropuesta({ estimacion, perfil, metaActiva: null }) !== null;
}

const styles = StyleSheet.create({
  // Dentro de la meta diaria: separada por un borde fino, como el agua.
  seccion: {
    marginTop: TOKENS.spacing.md,
    paddingTop: TOKENS.spacing.md,
    borderTopWidth: TOKENS.borders.width,
    borderTopColor: C.borderSubtle,
    gap: TOKENS.spacing.xs,
  },
  titulo: { ...T.label, color: C.textMuted },
  cifra: { ...T.callout, color: C.textPrimary, fontVariant: ['tabular-nums'] },
  detalle: { ...T.caption, color: C.textSecondary },
  boton: { alignSelf: 'flex-start', marginTop: TOKENS.spacing.sm },
  nota: { ...T.caption, color: C.textMuted },
});
