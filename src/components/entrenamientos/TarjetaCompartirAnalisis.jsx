/**
 * Imagen del análisis de la sesión que se comparte (Spec 148, CA-2 y CA-3). 270 × 480 fijos (9:16): es lo que se
 * captura (a 1080 × 1920). Sin datos del perfil. La letra no escala (maxFontSizeMultiplier 1) y cada texto tiene un
 * máximo de líneas para que la imagen nunca se desborde.
 */
import React, { forwardRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Text as TextoBase } from '../base/Texto';
import { TOKENS } from '../../theme/tokens';
import {
  LARGO_PUNTO_CORTO_SESION,
  LARGO_VEREDICTO_SESION,
  MAX_PUNTOS_SESION,
  recortarTextoSesion,
} from '../../utils/analisisSesion';
import {
  NOMBRE_APP,
  fechaCompartirAnalisis,
  textoRecordCompartir,
  tituloSesionCompartir,
} from '../../utils/tarjetaCompartir';

export const ANCHO_TARJETA_ANALISIS = 270;
export const ALTO_TARJETA_ANALISIS = 480;

const Text = (props) => <TextoBase maxFontSizeMultiplier={1} {...props} />;

/** Textos que pinta la tarjeta (los usa también la etiqueta accesible). */
export function contenidoTarjetaAnalisis(fecha, analisis, datosSesion) {
  const puntos = Array.isArray(analisis?.puntos) ? analisis.puntos : [];
  return {
    titulo: tituloSesionCompartir(datosSesion?.ejercicios, fecha),
    fecha: fechaCompartirAnalisis(fecha),
    veredicto: recortarTextoSesion(analisis?.resumen, LARGO_VEREDICTO_SESION),
    puntos: puntos
      .slice(0, MAX_PUNTOS_SESION)
      .map((p) => recortarTextoSesion(p, LARGO_PUNTO_CORTO_SESION))
      .filter(Boolean),
    sugerencia: analisis?.sugerencia?.texto ? analisis.sugerencia : null,
    record: textoRecordCompartir(datosSesion?.records),
  };
}

/** Resumen para lectores de pantalla: la tarjeta es un solo elemento. */
export function etiquetaTarjetaAnalisis(contenido) {
  return [
    `Imagen del análisis de la sesión del ${contenido.fecha}`,
    contenido.titulo,
    contenido.record ? contenido.record.replace(' kg', ' kilos') : null,
    contenido.veredicto,
    ...contenido.puntos,
    contenido.sugerencia ? `Próxima vez, ${contenido.sugerencia.ejercicio}: ${contenido.sugerencia.texto}` : null,
  ]
    .filter(Boolean)
    .join('. ');
}

const TarjetaCompartirAnalisis = forwardRef(function TarjetaCompartirAnalisis({ fecha, analisis, datosSesion }, ref) {
  const c = contenidoTarjetaAnalisis(fecha, analisis, datosSesion);
  return (
    <View
      ref={ref}
      collapsable={false}
      style={styles.tarjeta}
      accessible
      accessibilityRole="image"
      accessibilityLabel={etiquetaTarjetaAnalisis(c)}
      testID="tarjeta-compartir-analisis"
    >
      <Text style={styles.etiqueta}>ANÁLISIS DE LA SESIÓN</Text>
      <Text style={styles.titulo} numberOfLines={2}>
        {c.titulo}
      </Text>
      <Text style={styles.fecha} numberOfLines={1}>
        {c.fecha}
      </Text>
      {c.record ? (
        <View style={styles.record} testID="tarjeta-analisis-record">
          <Feather name="award" size={14} color={C.accent} />
          <Text style={styles.textoRecord} numberOfLines={1}>
            {c.record}
          </Text>
        </View>
      ) : null}

      <View style={styles.cuerpo}>
        <Text style={styles.veredicto} numberOfLines={4} testID="tarjeta-analisis-veredicto">
          {c.veredicto}
        </Text>
        {c.puntos.map((p, i) => (
          <View key={`p-${i}`} style={styles.filaPunto}>
            <Text style={styles.vineta}>·</Text>
            <Text style={styles.punto} numberOfLines={2}>
              {p}
            </Text>
          </View>
        ))}
        {c.sugerencia ? (
          <View style={styles.sugerencia} testID="tarjeta-analisis-proxima">
            <Text style={styles.etiquetaSugerencia} numberOfLines={1}>
              {`Próxima vez · ${c.sugerencia.ejercicio}`}
            </Text>
            <Text style={styles.textoSugerencia} numberOfLines={3}>
              {c.sugerencia.texto}
            </Text>
          </View>
        ) : null}
      </View>

      <Text style={styles.marca}>{NOMBRE_APP}</Text>
    </View>
  );
});

export default TarjetaCompartirAnalisis;

const C = TOKENS.colors;
const T = TOKENS.typography;
const S = TOKENS.spacing;

const styles = StyleSheet.create({
  tarjeta: {
    width: ANCHO_TARJETA_ANALISIS,
    height: ALTO_TARJETA_ANALISIS,
    backgroundColor: C.canvas,
    borderRadius: TOKENS.radii.lg,
    borderWidth: 1,
    borderColor: C.borderDefault,
    padding: S.lg,
    overflow: 'hidden',
  },
  etiqueta: { ...T.label, color: C.textMuted },
  titulo: { ...T.headline, color: C.textPrimary, marginTop: S.sm },
  fecha: { ...T.caption, color: C.textSecondary, marginTop: S.xs },
  record: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: S.xs,
    marginTop: S.sm,
    paddingHorizontal: S.sm,
    paddingVertical: S.xs,
    borderRadius: TOKENS.radii.md,
    backgroundColor: C.accentSubtle,
    maxWidth: '100%',
  },
  textoRecord: { ...T.caption, color: C.accent, flexShrink: 1 },
  cuerpo: { flex: 1, justifyContent: 'center' },
  veredicto: { ...T.title2, color: C.textPrimary, marginBottom: S.md },
  filaPunto: { flexDirection: 'row', gap: S.sm, marginBottom: S.xs },
  vineta: { ...T.callout, color: C.textSecondary },
  punto: { ...T.caption, color: C.textSecondary, flexShrink: 1 },
  sugerencia: {
    marginTop: S.md,
    padding: S.sm,
    borderRadius: TOKENS.radii.md,
    backgroundColor: C.accentSubtle,
    borderLeftWidth: 3,
    borderLeftColor: C.accent,
  },
  etiquetaSugerencia: { ...T.caption, color: C.accent, marginBottom: S.xs },
  textoSugerencia: { ...T.callout, color: C.textPrimary },
  marca: { ...T.headline, color: C.accent, letterSpacing: 2, textAlign: 'center' },
});
