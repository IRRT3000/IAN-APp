/**
 * Hoja para añadir un plato reciente eligiendo el momento del día (Spec 071, RF-6).
 * Sustituye a la alerta «¿Añadir X como Desayuno?»: la alerta nativa de Android no admite 4 opciones.
 * Spec 122 (RF-3, M9): con `conPorcion`, un selector de porción (½, 1, 1½, 2) que escala las kcal mostradas y
 * llega a `onAnadir(momento, factor)`. El factor vuelve a 1 en cada apertura (la `key` del padre la remonta).
 */
import React, { useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import ModalAccesible from '../ModalAccesible';
import { Text } from '../base/Texto';
import SelectorMomento from './SelectorMomento';
import { TOKENS } from '../../theme/tokens';
import { useSafeInsets } from '../../utils/useSafeInsets';
import { estilosFormulario as styles } from './estilosFormulario';
import { Chip } from '../base';
import { vibrarSeleccionBascula } from '../../services/haptics';
import { FACTORES_PORCION, escalarPlato, textoFactor } from '../../utils/buscarPlatos';

const etiquetaPorcion = (factor) => `${textoFactor(factor)} ${factor === 1 || factor === 0.5 ? 'porción' : 'porciones'}`;

export default function HojaAnadirReciente({
  visible,
  plato,
  momentoSugerido,
  textoDia = '',
  conPorcion = false,
  factorInicial = 1,
  onCancelar,
  onAnadir,
}) {
  const insets = useSafeInsets();
  const [momento, setMomento] = useState(momentoSugerido);
  // Spec 159 (CA-4): la búsqueda puede traer la porción escrita («2 huevos»).
  const [factor, setFactor] = useState(() => (FACTORES_PORCION.includes(factorInicial) ? factorInicial : 1));
  if (!plato) return null;
  const aproximado = conPorcion && plato.origen === 'comun';
  const kcal = conPorcion ? escalarPlato(plato, factor).calorias : plato.calorias;
  const resumen = `${plato.nombre} · ${aproximado ? '≈ ' : ''}${kcal} kcal${textoDia}`;
  return (
    <ModalAccesible visible={visible} transparent animationType="fade" onRequestClose={onCancelar}>
      <View style={[styles.backdrop, { paddingTop: insets.top + TOKENS.spacing.md }]}>
        <View style={styles.tarjetaModal}>
          <View style={styles.cabecera}>
            <Text style={styles.tituloCabecera} accessibilityRole="header" aria-level={2}>
              Añadir comida
            </Text>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Cerrar sin añadir" style={styles.botonCerrar} onPress={onCancelar}>
              <Feather name="x" size={20} color={TOKENS.colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <View style={styles.scrollContent}>
            <Text style={styles.textoAyuda}>{resumen}</Text>
            {conPorcion ? (
              <>
                {aproximado ? <Text style={propios.nota}>{`Valor aproximado · ${plato.porcion}`}</Text> : null}
                <Text style={styles.etiquetaCampo}>PORCIÓN</Text>
                <View style={propios.fila} accessibilityRole="radiogroup" accessibilityLabel="Porción">
                  {FACTORES_PORCION.map((f) => (
                    <Chip
                      key={f}
                      etiqueta={textoFactor(f)}
                      etiquetaAccesible={etiquetaPorcion(f)}
                      seleccionado={factor === f}
                      onPress={() => {
                        vibrarSeleccionBascula();
                        setFactor(f);
                      }}
                    />
                  ))}
                </View>
              </>
            ) : null}
            <Text style={styles.etiquetaCampo}>MOMENTO DEL DÍA</Text>
            <SelectorMomento valor={momento} onCambiar={setMomento} />
          </View>
          <View style={styles.footerAcciones}>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Cancelar" style={styles.botonSecundario} onPress={onCancelar}>
              <Text style={styles.textoBotonSecundario}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`Añadir como ${momento}`}
              style={styles.botonPrimario}
              onPress={() => (conPorcion ? onAnadir?.(momento, factor) : onAnadir?.(momento))}
            >
              <Feather name="plus" size={16} color={TOKENS.colors.textInverse} style={{ marginRight: 6 }} />
              <Text style={styles.textoBotonPrimario}>Añadir</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </ModalAccesible>
  );
}

const propios = StyleSheet.create({
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: TOKENS.spacing.sm, marginBottom: TOKENS.spacing.md },
  nota: { ...TOKENS.typography.caption, color: TOKENS.colors.textMuted, marginBottom: TOKENS.spacing.sm },
});
