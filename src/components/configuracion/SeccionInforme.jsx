/**
 * Sección «Informe y hoja de cálculo» de Configuración (Spec 119): elegir un mes de los últimos 12 y
 * crear el informe en PDF (una página, letra grande) o el CSV para una hoja de cálculo.
 */
import React, { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Boton, Chip, Text } from '../base';
import { TOKENS } from '../../theme/tokens';
import { mostrarAlerta } from '../../utils/alertUtils';
import { anunciar } from '../../utils/accesibilidad';
import { mesesDisponibles } from '../../utils/informeMes';
import { obtenerFechaLocal } from '../../utils/dateUtilsLocal';
import { vibrarError, vibrarExito } from '../../services/haptics';
import { reproducirSonido } from '../../services/sonidos';
import { compartirCsv, compartirInforme, esErrorMesVacio } from '../../services/informe';

const C = TOKENS.colors;

export const TEXTO_MES_VACIO = 'Este mes no tiene registros';
export const TEXTO_ERROR_INFORME = 'No se pudo crear el informe. Inténtalo otra vez.';
export const TEXTO_ERROR_CSV = 'No se pudo crear la hoja de cálculo. Inténtalo otra vez.';

export default function SeccionInforme() {
  // Si el panel sigue abierto al cambiar de mes, la lista avanza y un mes que ya no está vuelve al actual.
  const mesActual = obtenerFechaLocal().slice(0, 7);
  const meses = useMemo(() => mesesDisponibles(`${mesActual}-01`), [mesActual]);
  const [elegido, setMes] = useState(() => meses[0].clave);
  const mes = meses.some((m) => m.clave === elegido) ? elegido : meses[0].clave;
  const [ocupado, setOcupado] = useState(null); // 'pdf' | 'csv' | null
  const enCursoRef = useRef(false);

  const ejecutar = async (tipo) => {
    if (enCursoRef.current) return;
    enCursoRef.current = true;
    setOcupado(tipo);
    try {
      if (tipo === 'pdf') await compartirInforme(mes);
      else await compartirCsv(mes);
      vibrarExito();
      reproducirSonido('exito');
      anunciar(tipo === 'pdf' ? 'Informe del mes listo' : 'Hoja de cálculo lista');
    } catch (error) {
      vibrarError();
      reproducirSonido('error');
      if (esErrorMesVacio(error)) mostrarAlerta(TEXTO_MES_VACIO, 'Elige otro mes de la lista.');
      else mostrarAlerta('Informe', tipo === 'pdf' ? TEXTO_ERROR_INFORME : TEXTO_ERROR_CSV);
    } finally {
      enCursoRef.current = false;
      setOcupado(null);
    }
  };

  return (
    <View style={styles.tarjeta}>
      <View style={styles.encabezado}>
        <Feather name="file-text" size={16} color={C.textSecondary} />
        <View style={styles.textos}>
          <Text style={styles.titulo}>Informe del mes</Text>
          <Text style={styles.descripcion}>
            Una hoja con letra grande para llevar a tu médico, o tus registros en una hoja de cálculo. Sin fotos
            ni apuntes.
          </Text>
        </View>
      </View>

      <Text style={styles.etiquetaMes}>Mes</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scrollMeses}>
        <View accessibilityRole="radiogroup" accessibilityLabel="Mes del informe" style={styles.filaMeses}>
          {meses.map((m) => (
            <Chip key={m.clave} etiqueta={m.etiqueta} seleccionado={mes === m.clave} onPress={() => setMes(m.clave)} />
          ))}
        </View>
      </ScrollView>

      <View style={styles.botones}>
        <Boton
          variante="secundario"
          icono="printer"
          texto="Informe del mes (PDF)"
          onPress={() => ejecutar('pdf')}
          deshabilitado={ocupado !== null}
          anchoCompleto
        />
        <Boton
          variante="secundario"
          icono="grid"
          texto="Exportar a CSV"
          onPress={() => ejecutar('csv')}
          deshabilitado={ocupado !== null}
          anchoCompleto
        />
      </View>
      {ocupado ? (
        <View style={styles.preparando} aria-live="polite">
          <ActivityIndicator size="small" color={C.textSecondary} />
          <Text style={styles.textoPreparando}>Preparando el archivo…</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    backgroundColor: C.surfaceElevated,
    borderWidth: 1,
    borderColor: C.borderDefault,
    borderRadius: TOKENS.radii.md,
    padding: TOKENS.spacing.md,
    marginBottom: 20,
    gap: TOKENS.spacing.ms,
  },
  encabezado: { flexDirection: 'row', gap: TOKENS.spacing.sm, alignItems: 'flex-start' },
  textos: { flex: 1, minWidth: 0, gap: 4 },
  titulo: { color: C.textPrimary, fontSize: TOKENS.fontSize.md, fontWeight: '600' },
  descripcion: { color: C.textSecondary, fontSize: TOKENS.fontSize.sm, lineHeight: 18 },
  etiquetaMes: { color: C.textSecondary, fontSize: TOKENS.fontSize.sm, fontWeight: '600' },
  scrollMeses: { flexGrow: 0 },
  filaMeses: { flexDirection: 'row', gap: TOKENS.spacing.sm },
  botones: { gap: TOKENS.spacing.sm },
  preparando: { flexDirection: 'row', alignItems: 'center', gap: TOKENS.spacing.sm },
  textoPreparando: { color: C.textSecondary, fontSize: TOKENS.fontSize.sm, flexShrink: 1 },
});
