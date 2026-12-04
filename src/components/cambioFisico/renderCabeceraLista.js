/**
 * Render de "renderCabeceraLista". ctx se rellena en el componente antes de renderizar.
 * Extraído sin cambios de CambioFisicoView.jsx (Spec 022). No editar la lógica aquí sin revisar el componente.
 */
import { Image, Platform, ScrollView, View } from 'react-native';
import { Text } from '../base/Texto';
import { Feather } from '@expo/vector-icons';
import { MAX_FOTOS_POR_ANALISIS } from './base';
import { Boton, Esqueleto, Pulsable, Seccion, Tocable } from '../base';
import FotoPersistida from '../FotoPersistida';
import { TOKENS } from '../../theme/tokens';
import { styles } from './estilos';
import GraficaPeso from './GraficaPeso';
import { mostrarAlerta } from '../../utils/alertUtils';
import { conNumero } from '../../utils/plural';
import { etiquetaFechaConAnioSiOtro } from '../../utils/etiquetasFecha';
import { fechaCortaConAnio } from '../../utils/tendenciaPeso';

// Spec 290 (CA-6): como mucho 8 miniaturas de chequeos en la tira.
const MAX_MINIATURAS = 8;

// «16 nov»; de otro año, «16 nov 2025».
const fechaCortaFoto = (fecha, fechaHoy) => {
  const texto = fechaCortaConAnio(fecha);
  return String(fecha).slice(0, 4) === String(fechaHoy).slice(0, 4) ? texto.slice(0, texto.lastIndexOf(' ')) : texto;
};

export const crearRenderCabeceraLista = (ctx) => (...args) => {
  const { alMedirBandeja, alMedirCabeceraFotos, alMedirSeccionFotos, abrirCamara, abrirGaleria, abrirMenuInteractivoPreAnalisis, analizando, avisoLimiteFotos, claveIA, fechaHoy, fotosSeleccionadas, limpiarFotosSeleccionadas, listaRegistros, manejarComparacionEnUnToque, mensajeError, pesoObjetivo, quitarFotoSeleccionada, textoProgreso, totalChequeos } = ctx;
  const limiteAlcanzado = analizando || fotosSeleccionadas.length >= MAX_FOTOS_POR_ANALISIS;
  // Spec 107 (RF-6, D3): en la web no hay cámara; «Nuevas» abre la galería.
  const conCamara = Platform.OS !== 'web';
  const abrirNuevas = () => {
    if (!conCamara) {
      abrirGaleria();
      return;
    }
    mostrarAlerta('Nuevas fotos', '', [
      { text: 'Cámara', onPress: abrirCamara },
      { text: 'Galería', onPress: abrirGaleria },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  };
  // Spec 290 (CA-6): chequeos con fotos, del más nuevo al más viejo (la lista ya viene así).
  const chequeos = listaRegistros.filter((r) => !r.soloPeso);
  const conFoto = chequeos.filter((r) => Array.isArray(r.urisFotos) && r.urisFotos.some(Boolean)).slice(0, MAX_MINIATURAS);
  // «Comparar» = el de la fila del chequeo más reciente con su anterior (renderizarTarjetaCambio), solo con clave.
  const accionComparar =
    chequeos.length >= 2 && claveIA?.disponible === true && !analizando
      ? {
          texto: 'Comparar',
          etiqueta: 'Comparar las fotos más recientes con las anteriores',
          onPress: () => manejarComparacionEnUnToque(chequeos[0], chequeos[1]),
        }
      : undefined;
  const renderCabeceraLista = () => (
            <View onLayout={alMedirCabeceraFotos}>
              {/* Spec 032: evolución del peso con todos los registros, no solo los del día elegido. */}
              <GraficaPeso registros={listaRegistros} pesoObjetivo={pesoObjetivo} />

              <Seccion titulo="Fotos" accion={accionComparar} onLayout={alMedirSeccionFotos}>
                {/* Spec 316 (CA-1): sin fotos, un botón claro en lugar de la tira vacía. */}
                {conFoto.length === 0 ? (
                  <View>
                    <Boton
                      variante="secundario"
                      icono="camera"
                      texto="Añadir tu primera foto"
                      etiqueta="Nuevas fotos de progreso"
                      deshabilitado={limiteAlcanzado}
                      onPress={abrirNuevas}
                      anchoCompleto
                    />
                    <Text style={styles.textoAyudaFotos}>Compárala con la de cada mes</Text>
                  </View>
                ) : (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tiraFotos}>
                  <Pulsable
                    accessibilityRole="button"
                    accessibilityLabel="Nuevas fotos de progreso"
                    aria-disabled={limiteAlcanzado || undefined}
                    disabled={limiteAlcanzado}
                    onPress={abrirNuevas}
                    style={styles.casillaNuevas}
                  >
                    <Feather name="camera" size={22} color={limiteAlcanzado ? TOKENS.colors.textMuted : TOKENS.colors.textPrimary} />
                    <Text style={[styles.textoCasillaNuevas, limiteAlcanzado && styles.textoDeshabilitado]}>Nuevas</Text>
                  </Pulsable>
                  {conFoto.map((registro) => (
                    <View
                      key={`miniatura-${registro.id}`}
                      accessible
                      accessibilityLabel={`Fotos del ${etiquetaFechaConAnioSiOtro(registro.fecha, fechaHoy, { conDiaSemana: false })}`}
                      style={styles.celdaMiniatura}
                    >
                      <FotoPersistida uri={registro.urisFotos.find(Boolean)} style={styles.miniaturaTira} />
                      <Text style={styles.fechaMiniatura} numberOfLines={1}>
                        {fechaCortaFoto(registro.fecha, fechaHoy)}
                      </Text>
                    </View>
                  ))}
                </ScrollView>
                )}

                {avisoLimiteFotos ? (
                  <Text style={styles.textoAvisoLimite}>{avisoLimiteFotos}</Text>
                ) : null}
  
                {fotosSeleccionadas.length > 0 ? (
                  <View style={styles.contenedorPreviaFotos} onLayout={alMedirBandeja}>
                    <Text style={styles.textoContadorFotos} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
                      {fotosSeleccionadas.length}/{MAX_FOTOS_POR_ANALISIS} fotos
                    </Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      style={styles.scrollMiniaturas}
                    >
                      {fotosSeleccionadas.map((foto, index) => (
                        <View
                          key={foto.idTemp}
                          style={styles.contenedorMiniaturaPrevia}
                        >
                          <Image
                            source={{ uri: foto.uri }}
                            style={styles.imagenMiniaturaPrevia}
                          />
                          <View style={styles.badgeIndiceFoto}>
                            <Text style={styles.textoBadgeIndice}>
                              #{index + 1}
                            </Text>
                          </View>
                          <Tocable
                            accessibilityRole="button" accessibilityLabel="Quitar esta foto"
                            style={styles.botonQuitarFoto}
                            hitSlop={TOKENS.hitSlop.textoCompacto}
                            onPress={() => quitarFotoSeleccionada(foto.idTemp)}
                          >
                            <Feather name="x" size={12} color={TOKENS.colors.textPrimary} />
                          </Tocable>
                        </View>
                      ))}
                    </ScrollView>
  
                    <View style={styles.filaAccionesPreAnalisis}>
                      <Tocable
                        accessibilityRole="button" accessibilityLabel="Continuar a báscula y hora" aria-busy={analizando || undefined}
                        style={[
                          styles.botonContinuarBascula,
                          analizando && styles.botonDeshabilitado,
                        ]}
                        disabled={analizando}
                        estiloDesactivado={false}
                        onPress={abrirMenuInteractivoPreAnalisis}
                      >
                        <Feather
                          name="sliders"
                          size={16}
                          color={analizando ? TOKENS.colors.textMuted : TOKENS.colors.textInverse}
                          style={styles.iconoContinuarBascula}
                        />
                        <Text style={[styles.textoBotonContinuarBascula, analizando && styles.textoDeshabilitado]}>
                          Continuar a báscula y hora ({fotosSeleccionadas.length})
                        </Text>
                      </Tocable>
  
                      <Tocable
                        accessibilityRole="button" accessibilityLabel="Quitar todas las fotos seleccionadas"
                        style={styles.botonLimpiarSeleccion}
                        disabled={analizando}
                        onPress={limpiarFotosSeleccionadas}
                      >
                        <Text style={styles.textoLimpiarSeleccion}>Limpiar</Text>
                      </Tocable>
                    </View>
                  </View>
                ) : null}
  
                {analizando ? (
                  <View style={styles.contenedorCarga}>
                    <Text style={styles.textoCarga}>
                      Analizando cambio físico y balance del día...
                    </Text>
                    <Text style={styles.subtextoCarga}>
                      {textoProgreso ||
                        'Procesando fotografías, perfil biológico y actividad de hoy'}
                    </Text>
                    {/* Spec 162 (CA-3): la forma del análisis en lugar del spinner grande. */}
                    <View style={styles.esqueletoCarga}>
                      <Esqueleto forma="analisis" testID="esqueleto-fisico" />
                    </View>
                  </View>
                ) : null}
  
                {mensajeError ? (
                  <Text style={styles.textoError} accessibilityRole="alert" accessibilityLiveRegion="polite">
                    {mensajeError}
                  </Text>
                ) : null}
              </Seccion>

              {/* Spec 290 (CA-7): el historial en filas; la cuenta va en el nombre del encabezado. */}
              <Seccion titulo="Historial" etiquetaAccesible={`Historial, ${conNumero(totalChequeos, 'registro', 'registros')}`} />
            </View>
    );
  return renderCabeceraLista(...args);
};
