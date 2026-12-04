/**
 * «Rutina terminada» (Spec 139): resumen arriba de Entrenos al guardar el último ejercicio de una rutina.
 * Nombre, tiempo (si no pasa de 5 horas), ejercicios, series, kilos movidos (si hay) y los récords del día.
 * Spec 176: es el único resumen al terminar una rutina (la hoja de la 176 se retiró por decisión de diseño).
 * Lleva dentro «Analizar mi sesión» (Spec 115) con los mismos props que el pie de la lista. «Cerrar» la quita.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Boton, EncabezadoSeccion, FilaMetricas, Text } from '../base';
import TarjetaAnalisisSesion from './TarjetaAnalisisSesion';
import { TOKENS } from '../../theme/tokens';
import { formatearPesoSerie } from '../../utils/formatoNumero';
import { conNumero } from '../../utils/plural';
import { cifrasResumenRutina, recordsResumenRutina } from '../../utils/rutinas';

const C = TOKENS.colors;
const T = TOKENS.typography;

/**
 * Spec 139: línea de récords («Récords: Press banca, Remo» o «Sin récords hoy»).
 * Spec 182: en la primera sesión no hay con qué comparar: «Primera sesión hecha».
 * Spec 278 (CA-6): si ninguno de los ejercicios tenía historial, «Primera vez con estos ejercicios».
 */
export const textoRecordsRutina = (records, primera = false, primeraRutina = false) => {
  if (Array.isArray(records) && records.length > 0) return `Récords: ${records.join(', ')}`;
  if (primera) return 'Primera sesión hecha';
  return primeraRutina ? 'Primera vez con estos ejercicios' : 'Sin récords hoy';
};

/** Spec 139 (CA-11): texto del lector de pantalla con todo el resumen. */
export function textoResumenRutina(resumen) {
  if (!resumen) return '';
  const partes = [`Rutina terminada: ${resumen.nombre}`];
  if (Number.isInteger(resumen.minutos)) partes.push(conNumero(resumen.minutos, 'minuto', 'minutos'));
  partes.push(conNumero(resumen.ejercicios, 'ejercicio', 'ejercicios'));
  partes.push(conNumero(resumen.series, 'serie', 'series'));
  if (resumen.volumen > 0) partes.push(`kilos movidos ${formatearPesoSerie(resumen.volumen)} kg`);
  partes.push(textoRecordsRutina(resumen.records, resumen.primera === true, resumen.primeraRutina === true));
  return partes.join('. ');
}

export default function TarjetaResumenRutina({
  resumen: guardado,
  onCerrar,
  fecha,
  registrosDelDia,
  entrenamientos,
  onIrAConfiguracion,
  style,
}) {
  if (!guardado) return null;
  // Spec 261 (CA-4): series y kilos con los registros de la rutina que siguen existiendo (sin `ids`, lo guardado).
  // Spec 268 (CA-5): los récords también.
  const resumen = {
    ...guardado,
    ...cifrasResumenRutina(guardado, entrenamientos),
    records: recordsResumenRutina(guardado, entrenamientos),
  };
  const metricas = [
    ...(Number.isInteger(resumen.minutos)
      ? [{ etiqueta: 'Tiempo', valor: String(resumen.minutos), unidad: 'min' }]
      : []),
    // Spec 178: los ejercicios ya salen en el resumen del día (justo encima) y en el anuncio; con 4 cifras «Ejercicios» se partía a 360 px.
    { etiqueta: 'Series', valor: String(resumen.series) },
    // Spec 176: mismo nombre que en la hoja de la sesión; sin pesas (0 kg) no se muestra.
    ...(resumen.volumen > 0
      ? [{ etiqueta: 'Kilos movidos', valor: formatearPesoSerie(resumen.volumen), unidad: 'kg' }]
      : []),
  ];
  return (
    // Spec 295 (CA-6): sin `Tarjeta`; raya izquierda.
    <View style={[styles.contenedor, style]}>
      <View testID="resumen-rutina" accessible accessibilityLabel={textoResumenRutina(resumen)}>
        <EncabezadoSeccion etiqueta="Rutina terminada" style={styles.encabezado} />
        <Text style={styles.nombre}>{resumen.nombre}</Text>
        <FilaMetricas items={metricas} />
        <Text style={styles.records}>{textoRecordsRutina(resumen.records, resumen.primera === true, resumen.primeraRutina === true)}</Text>
      </View>
      <TarjetaAnalisisSesion
        fecha={fecha}
        registrosDelDia={registrosDelDia}
        entrenamientos={entrenamientos}
        onIrAConfiguracion={onIrAConfiguracion}
        conCerrar={false}
      />
      <Boton
        variante="fantasma"
        texto="Cerrar"
        etiqueta="Cerrar el resumen de la rutina"
        onPress={onCerrar}
        anchoCompleto
        style={styles.cerrar}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { borderLeftWidth: TOKENS.borders.widthFocus, borderLeftColor: C.borderStrong, paddingLeft: TOKENS.spacing.md },
  encabezado: { minHeight: 0, marginBottom: TOKENS.spacing.xs },
  nombre: { ...T.body, color: C.textPrimary, marginBottom: TOKENS.spacing.md },
  records: { ...T.callout, color: C.textSecondary, marginTop: TOKENS.spacing.md },
  cerrar: { marginTop: TOKENS.spacing.md },
});
