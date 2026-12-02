/**
 * «Tu semana pasada» de Inicio (Spec 116, RF-3). No es la «Revisión semanal» de Nutrición ni comparte nada con ella.
 * - 1 a 3 datos de la semana anterior y una sugerencia local de una línea.
 * - «Explicar mi semana con IA» (`BotonIA`; sin clave, apagado y sin llamadas). La respuesta se guarda por semana.
 * - «Saltar» (o «Listo» con la explicación ya leída) la oculta hasta la semana siguiente.
 * - Spec 155: mientras se explica, esqueleto del resultado; al llegar, la explicación entra por partes. Se anuncia
 *   «Preparando la explicación de tu semana» y «Explicación lista».
 */
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Boton, BotonIA, EncabezadoSeccion, Esqueleto, ParteEntrada, Tarjeta, Text } from '../base';
import { TOKENS } from '../../theme/tokens';
import { explicarSemana } from '../../services/constancia';
import { GeminiError } from '../../services/gemini';
import { mostrarAlerta } from '../../utils/alertUtils';
import { anunciar } from '../../utils/accesibilidad';
import { vibrarError, vibrarExito } from '../../services/haptics';
import { reproducirSonido } from '../../services/sonidos';

const C = TOKENS.colors;
const T = TOKENS.typography;
export const TITULO_SEMANA_PASADA = 'Tu semana pasada';

export default function TarjetaSemanaPasada({
  datos,
  lineas = [],
  sugerencia = null,
  explicacion = null,
  objetivo = null,
  onSaltar,
  onExplicada,
  onIrAConfiguracion,
}) {
  const [ocupado, setOcupado] = useState(false);
  // Spec 155 (CA-2): solo la explicación recién llegada entra por partes.
  const [recienLlegada, setRecienLlegada] = useState(false);
  const montadoRef = useRef(true);
  useEffect(
    () => () => {
      montadoRef.current = false;
    },
    []
  );
  if (!datos || lineas.length === 0) return null;
  const lunes = datos.lunes;

  const explicar = async () => {
    setOcupado(true);
    anunciar('Preparando la explicación de tu semana');
    try {
      const entrada = await explicarSemana({ lunes, datos, objetivo });
      if (!montadoRef.current || !entrada) return;
      setRecienLlegada(true);
      onExplicada?.(lunes, entrada);
      vibrarExito();
      reproducirSonido('exito');
      anunciar('Explicación lista');
    } catch (error) {
      if (!montadoRef.current) return;
      vibrarError();
      reproducirSonido('error');
      mostrarAlerta(
        'No se pudo explicar tu semana',
        // Un fallo que no es de Gemini (p. ej. al guardar) no muestra su mensaje técnico.
        error instanceof GeminiError
          ? error.message || 'Gemini no respondió. Inténtalo de nuevo.'
          : 'No se pudo guardar la explicación. Inténtalo de nuevo.',
        [{ text: 'Entendido', style: 'cancel' }]
      );
    } finally {
      if (montadoRef.current) setOcupado(false);
    }
  };

  return (
    <Tarjeta>
      <View role="region" aria-label={TITULO_SEMANA_PASADA} testID="tarjeta-semana-pasada">
        <EncabezadoSeccion etiqueta={TITULO_SEMANA_PASADA} style={styles.encabezado} />
        {lineas.map((linea) => (
          <Text key={linea} style={styles.dato}>
            {linea}
          </Text>
        ))}
        {sugerencia ? <Text style={styles.sugerencia}>{sugerencia}</Text> : null}

        {explicacion ? (
          <View style={styles.explicacion} testID="explicacion-semana">
            <ParteEntrada indice={0} animar={recienLlegada}>
              <Text style={styles.textoExplicacion}>{explicacion.explicacion}</Text>
            </ParteEntrada>
            <ParteEntrada indice={1} animar={recienLlegada}>
              <Text style={styles.etiquetaIdea}>Para esta semana</Text>
              <Text style={styles.sugerencia}>{explicacion.sugerencia}</Text>
            </ParteEntrada>
          </View>
        ) : ocupado ? (
          <View style={styles.explicacion} aria-busy testID="explicacion-semana-cargando">
            <Esqueleto forma="semana" />
          </View>
        ) : null}

        <View style={styles.acciones}>
          {explicacion ? null : (
            <BotonIA
              texto="Explicar mi semana"
              etiquetaAccesible="Explicar mi semana con IA"
              variante="secundario"
              apartado="inicio"
              ocupado={ocupado}
              onPress={explicar}
              onIrAConfiguracion={onIrAConfiguracion}
              style={styles.accion}
              testID="boton-explicar-semana"
            />
          )}
          <Boton
            variante="fantasma"
            texto={explicacion ? 'Listo' : 'Saltar'}
            etiqueta={explicacion ? 'Listo, ocultar tu semana pasada' : 'Saltar tu semana pasada'}
            onPress={() => onSaltar?.(lunes)}
            style={styles.accion}
          />
        </View>
      </View>
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  encabezado: { minHeight: 0, marginBottom: TOKENS.spacing.sm },
  dato: { ...T.callout, color: C.textPrimary, marginBottom: TOKENS.spacing.xs },
  sugerencia: { ...T.callout, color: C.textSecondary, marginTop: TOKENS.spacing.xs },
  explicacion: { marginTop: TOKENS.spacing.md },
  textoExplicacion: { ...T.body, color: C.textPrimary },
  etiquetaIdea: { ...T.caption, color: C.textMuted, marginTop: TOKENS.spacing.sm },
  acciones: { flexDirection: 'row', flexWrap: 'wrap', gap: TOKENS.spacing.sm, marginTop: TOKENS.spacing.md, width: '100%' },
  accion: { flexGrow: 1, flexBasis: 140 },
});
