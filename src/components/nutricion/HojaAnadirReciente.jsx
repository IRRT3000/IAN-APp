/**
 * Hoja para añadir un plato reciente eligiendo el momento del día (Spec 071, RF-6).
 * Sustituye a la alerta «¿Añadir X como Desayuno?»: la alerta nativa de Android no admite 4 opciones.
 */
import React, { useState } from 'react';
import { TouchableOpacity, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import ModalAccesible from '../ModalAccesible';
import { Text } from '../base/Texto';
import SelectorMomento from './SelectorMomento';
import { TOKENS } from '../../theme/tokens';
import { useSafeInsets } from '../../utils/useSafeInsets';
import { estilosFormulario as styles } from './estilosFormulario';

export default function HojaAnadirReciente({ visible, plato, momentoSugerido, textoDia = '', onCancelar, onAnadir }) {
  const insets = useSafeInsets();
  const [momento, setMomento] = useState(momentoSugerido);
  if (!plato) return null;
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
            <Text style={styles.textoAyuda}>{`${plato.nombre} · ${plato.calorias} kcal${textoDia}`}</Text>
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
              onPress={() => onAnadir?.(momento)}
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
