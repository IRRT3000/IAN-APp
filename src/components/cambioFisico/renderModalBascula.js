/**
 * Render de "renderModalBascula". ctx se rellena en el componente antes de renderizar.
 * Extraído sin cambios de CambioFisicoView.jsx (Spec 022). No editar la lógica aquí sin revisar el componente.
 */
import { Feather } from '@expo/vector-icons';
import { MOMENTOS_DIA, PASOS_BASCULA } from './base';
import { etiquetaMomento } from '../../utils/textosMomento';
import { ScrollView, TouchableOpacity, View } from 'react-native';
import ModalAccesible from '../ModalAccesible';
import { Text } from '../base/Texto';
import { TOKENS } from '../../theme/tokens';
import { styles } from './estilos';
import { vibrarSeleccionBascula } from '../../services/haptics';
import { formatearDecimal } from '../../utils/formatoNumero';
import BotonIA, { NotaPrivacidadIA } from '../base/BotonIA';

export const crearRenderModalBascula = (ctx) => (...args) => {
  const { ajustarHora12, ajustarMinutos12, ajustarPesoBascula, analizando, claveIA, confirmarYAnalizarCambioFisico, irAConfiguracionIA, fotosSeleccionadas, hora12, minutos12, modalVisible, momentoDia, pesoAjustado, pesoSeleccionadoKg, setModalVisible, setMomentoDia, textoDiferenciaBase } = ctx;
  const renderModalBascula = () => (
        <ModalAccesible
          visible={modalVisible}
          transparent
          statusBarTranslucent
          animationType="fade"
          onRequestClose={() => setModalVisible(false)}
        >
          <View style={styles.fondoModal}>
            <View style={styles.contenedorModal}>
              <ScrollView style={{ maxHeight: '85%' }} contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false} bounces={false}>
              <Text accessibilityRole="header" aria-level={2} style={styles.tituloModal}>
                Contexto del Chequeo ({fotosSeleccionadas.length} foto
                {fotosSeleccionadas.length === 1 ? '' : 's'})
              </Text>
              <Text style={styles.subtituloModal}>
                Ajusta tu peso en la báscula circular y la hora de la toma
              </Text>
  
              {/* Báscula Moderna Circular Monocroma */}
              <View style={styles.contenedorBasculaExterior}>
                <View style={styles.anilloBasculaExterno}>
                  <View style={styles.circuloCentralBascula}>
                    <Text style={styles.etiquetaInteriorBascula}>
                      BÁSCULA DIGITAL
                    </Text>
                    <View style={styles.filaValorPesoCircular}>
                      <Text style={styles.valorPesoCircular}>
                        {/* Spec 106 (M8): siempre un decimal, con coma, para que no salte al ajustar con ±0,1. */}
                        {pesoSeleccionadoKg.toFixed(1).replace('.', ',')}
                      </Text>
                      <Text style={styles.unidadPesoCircular}>kg</Text>
                    </View>
                    <Text style={styles.textoDiferenciaBascula}>
                      {pesoAjustado ? textoDiferenciaBase : 'Ajusta tu peso con los botones antes de analizar.'}
                    </Text>
                  </View>
                </View>
  
                <View style={styles.filaBotonesPeso}>
                  {PASOS_BASCULA.map((paso) => {
                    const etiqueta = paso > 0 ? `+${formatearDecimal(paso)}` : formatearDecimal(paso);
                    return (
                      <TouchableOpacity
                        accessibilityRole="button" accessibilityLabel={`Ajustar peso ${etiqueta} kilogramos`}
                        key={etiqueta}
                        style={styles.botonPasoPeso}
                        hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                        activeOpacity={0.8}
                        onPress={() => ajustarPesoBascula(paso)}
                      >
                        <Text style={styles.textoBotonPasoPeso}>{etiqueta}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
  
              {/* Selector de hora de 24 h (Spec 106, D2: sin AM/PM) */}
              <View style={styles.bloqueSelectorHora}>
                <Text style={styles.etiquetaSeccionModal}>
                  HORA DE LA TOMA
                </Text>
  
                <View style={styles.filaReloj12h}>
                  <View style={styles.columnaControlTiempo}>
                    <TouchableOpacity
                      accessibilityRole="button" accessibilityLabel="Aumentar hora"
                      style={styles.botonFlechaTiempo} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      onPress={() => ajustarHora12(1)}
                    >
                      <Feather name="chevron-up" size={16} color={TOKENS.colors.textPrimary} />
                    </TouchableOpacity>
                    <Text style={styles.valorTiempoDigital} accessibilityLabel={`Hora: ${hora12}`}>
                      {String(hora12).padStart(2, '0')}
                    </Text>
                    <TouchableOpacity
                      accessibilityRole="button" accessibilityLabel="Disminuir hora"
                      style={styles.botonFlechaTiempo} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      onPress={() => ajustarHora12(-1)}
                    >
                      <Feather name="chevron-down" size={16} color={TOKENS.colors.textPrimary} />
                    </TouchableOpacity>
                  </View>
  
                  <Text style={styles.dosPuntosReloj}>:</Text>
  
                  <View style={styles.columnaControlTiempo}>
                    <TouchableOpacity
                      accessibilityRole="button" accessibilityLabel="Sumar 5 minutos"
                      style={styles.botonFlechaTiempo} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      onPress={() => ajustarMinutos12(5)}
                    >
                      <Text style={styles.textoFlechaTiempo}>+5m</Text>
                    </TouchableOpacity>
                    <Text style={styles.valorTiempoDigital}>
                      {String(minutos12).padStart(2, '0')}
                    </Text>
                    <TouchableOpacity
                      accessibilityRole="button" accessibilityLabel="Restar 5 minutos"
                      style={styles.botonFlechaTiempo} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      onPress={() => ajustarMinutos12(-5)}
                    >
                      <Text style={styles.textoFlechaTiempo}>-5m</Text>
                    </TouchableOpacity>
                  </View>
                </View>
  
                <View style={styles.filaMomentosDia} accessibilityRole="radiogroup" accessibilityLabel="Momento del día">
                  {MOMENTOS_DIA.map((m) => {
                    const activo = momentoDia === m;
                    return (
                      <TouchableOpacity
                        accessibilityRole="radio" accessibilityLabel={`Momento del día: ${etiquetaMomento(m)}`} aria-checked={activo}
                        key={m}
                        style={[
                          styles.chipMomentoModal,
                          activo
                            ? styles.chipMomentoActivo
                            : styles.chipMomentoInactivo,
                        ]}
                        onPress={() => {
                          vibrarSeleccionBascula();
                          setMomentoDia(m);
                        }}
                      >
                        <Text
                          style={[
                            styles.textoChipMomento,
                            activo
                              ? styles.textoChipMomentoActivo
                              : styles.textoChipMomentoInactivo,
                          ]}
                        >
                          {etiquetaMomento(m)}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
  
              <View style={styles.filaBotonesModal}>
                <TouchableOpacity
                  accessibilityRole="button" accessibilityLabel="Cancelar"
                  style={styles.botonCancelarModal}
                  onPress={() => setModalVisible(false)}
                >
                  <Text style={styles.textoCancelarModal}>Cancelar</Text>
                </TouchableOpacity>
  
                {/* Spec 115: sin clave, el botón de IA común (apagado, explica y ofrece Configuración). */}
                {/* Mientras no se sabe si hay clave, un hueco de la misma altura (nunca el botón activo). */}
                {claveIA?.disponible !== true ? (
                  <BotonIA
                    texto="Analizar con Gemini"
                    disponible={false}
                    cargando={claveIA?.cargando !== false}
                    tamano="grande"
                    onIrAConfiguracion={irAConfiguracionIA}
                    style={styles.botonIAModal}
                  />
                ) : (
                  <TouchableOpacity
                    accessibilityRole="button" accessibilityLabel="Analizar con Gemini" aria-busy={analizando || undefined}
                    aria-disabled={analizando || !pesoAjustado}
                    style={[
                      styles.botonConfirmarModal,
                      (analizando || !pesoAjustado) && styles.botonDeshabilitado,
                    ]}
                    disabled={analizando || !pesoAjustado}
                    onPress={confirmarYAnalizarCambioFisico}
                  >
                    <Text style={[styles.textoConfirmarModal, (analizando || !pesoAjustado) && styles.textoDeshabilitado]}>
                      Analizar con Gemini
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
              <NotaPrivacidadIA apartado="fisico" activa={Boolean(claveIA?.disponible && modalVisible)} />
              </ScrollView>
            </View>
          </View>
        </ModalAccesible>
    );
  return renderModalBascula(...args);
};
