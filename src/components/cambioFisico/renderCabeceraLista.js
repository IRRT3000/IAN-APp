/**
 * Render de "renderCabeceraLista". ctx se rellena en el componente antes de renderizar.
 * Extraído sin cambios de CambioFisicoView.jsx (Spec 022). No editar la lógica aquí sin revisar el componente.
 */
import { ActivityIndicator, Image, ScrollView, TouchableOpacity, View } from 'react-native';
import { Text } from '../base/Texto';
import { Feather } from '@expo/vector-icons';
import { MAX_FOTOS_POR_ANALISIS } from './base';
import { OBJETIVOS_PERFIL_VALIDOS, PERFIL_USUARIO_BASE } from '../../services/storage';
import SelectorSemanal from '../SelectorSemanal';
import { BannerHistorial, Boton, Chip, EncabezadoSeccion, EntradaSuave, FilaMetricas, Tarjeta } from '../base';
import { etiquetaFecha } from '../../utils/etiquetasFecha';
import { TOKENS } from '../../theme/tokens';
import { styles } from './estilos';
import GraficaPeso from './GraficaPeso';

export const crearRenderCabeceraLista = (ctx) => (...args) => {
  const { abrirCamara, abrirGaleria, abrirModalPeso, abrirMenuInteractivoPreAnalisis, alturaCmPerfil, alturaMetrosPerfil, analizando, avisoLimiteFotos, cambiarObjetivo, diasConFoto, edadInfo, esHoy, fechaHoy, fechaSeleccionada, fotosSeleccionadas, limpiarFotosSeleccionadas, listaRegistros, mensajeError, perfilActivo, quitarFotoSeleccionada, registrosDelDia, setFechaSeleccionada, sexoPerfil, textoProgreso, tiempoEntrenoInfo, ultimoPesoConocido } = ctx;
  const limiteAlcanzado = analizando || fotosSeleccionadas.length >= MAX_FOTOS_POR_ANALISIS;
  const objetivoActivo = perfilActivo?.objetivo || PERFIL_USUARIO_BASE.objetivo;
  const n = registrosDelDia.length;
  const textoChequeos = n === 1 ? '1 chequeo' : `${n} chequeos`;
  const renderCabeceraLista = () => (
            <View>
              {/* Selector Semanal Superior (Spec 007; tira v2 en la Spec 038) */}
              <SelectorSemanal
                fechaSeleccionada={fechaSeleccionada}
                onSeleccionarFecha={setFechaSeleccionada}
                diasConActividad={diasConFoto}
              />

              {!esHoy ? (
                <BannerHistorial
                  fecha={fechaSeleccionada}
                  onVolverHoy={() => setFechaSeleccionada(fechaHoy)}
                  style={styles.bloqueV2}
                />
              ) : null}

              {/* Spec 042: «Tu perfil» sin cajas internas; la edición está en el encabezado de la pantalla. */}
              <EntradaSuave clave="fisico-perfil" indice={0} style={styles.bloqueV2}>
                <Tarjeta>
                  <EncabezadoSeccion etiqueta="Tu perfil" style={styles.encabezadoEnTarjetaV2} />
                  <FilaMetricas
                    conDivisores={false}
                    items={[
                      {
                        clave: 'edad',
                        etiqueta: 'Edad',
                        valor: edadInfo.texto,
                        pie: <Text style={styles.subvalorBio}>{`Nac: ${edadInfo.fechaNacimiento}`}</Text>,
                      },
                      {
                        clave: 'entreno',
                        etiqueta: 'Entrenando',
                        valor: tiempoEntrenoInfo.texto,
                        pie: <Text style={styles.subvalorBio}>{`Desde ${tiempoEntrenoInfo.fechaInicio}`}</Text>,
                      },
                      {
                        clave: 'cuerpo',
                        etiqueta: 'Cuerpo',
                        valor: `${alturaCmPerfil} cm · ${ultimoPesoConocido.toFixed(1).replace('.', ',')} kg`,
                        pie: (
                          <Text style={styles.subvalorBio}>{`${sexoPerfil} (${alturaMetrosPerfil.toFixed(2).replace('.', ',')} m)`}</Text>
                        ),
                      },
                    ]}
                    tamano="M"
                    style={styles.filaPerfilV2}
                  />

                  <Text style={styles.etiquetaObjetivo}>Objetivo</Text>
                  <View style={styles.filaObjetivos} accessibilityRole="radiogroup" accessibilityLabel="Objetivo">
                    {OBJETIVOS_PERFIL_VALIDOS.map((obj) => (
                      <Chip
                        key={obj}
                        etiqueta={obj}
                        etiquetaAccesible={`Objetivo ${obj}`}
                        seleccionado={objetivoActivo === obj}
                        onPress={() => cambiarObjetivo(obj)}
                      />
                    ))}
                  </View>
                </Tarjeta>
              </EntradaSuave>

              {/* Spec 032: evolución del peso con todos los registros, no solo los del día elegido. */}
              <GraficaPeso registros={listaRegistros} />

              {esHoy ? (
              <Tarjeta style={styles.bloqueV2}>
                <View style={styles.filaTituloCaptura}>
                  <View style={styles.columnaTituloCaptura}>
                    <Text style={styles.tituloNuevoChequeo} accessibilityRole="header">Nuevo chequeo</Text>
                    <Text style={styles.subtituloNuevoChequeo}>Elige de 1 a 10 fotos</Text>
                  </View>
                  <View style={styles.insigniaContadorFotos}>
                    <Text style={styles.textoContadorFotos} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
                      {fotosSeleccionadas.length}/{MAX_FOTOS_POR_ANALISIS} fotos
                    </Text>
                  </View>
                </View>

                <View style={styles.filaBotonesCaptura}>
                  <Boton
                    variante="primario"
                    tamano="mediano"
                    icono="camera"
                    texto="Cámara"
                    etiqueta="Tomar foto con la cámara"
                    deshabilitado={limiteAlcanzado}
                    onPress={abrirCamara}
                    style={styles.botonCapturaV2}
                  />
                  <Boton
                    variante="secundario"
                    tamano="mediano"
                    icono="image"
                    texto="Galería"
                    etiqueta="Elegir fotos de la galería, hasta 10"
                    deshabilitado={limiteAlcanzado}
                    onPress={abrirGaleria}
                    style={styles.botonCapturaV2}
                  />
                </View>

                {/* Spec 047: el peso también se puede anotar sin fotos ni IA. */}
                <Boton
                  variante="fantasma"
                  tamano="mediano"
                  icono="edit-3"
                  texto="Anotar peso"
                  etiqueta="Anotar peso sin fotos"
                  deshabilitado={analizando}
                  onPress={abrirModalPeso}
                  anchoCompleto
                  style={styles.botonPesoRapido}
                />
                {avisoLimiteFotos ? (
                  <Text style={styles.textoAvisoLimite}>{avisoLimiteFotos}</Text>
                ) : null}
  
                {fotosSeleccionadas.length > 0 ? (
                  <View style={styles.contenedorPreviaFotos}>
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
                          <TouchableOpacity
                            accessibilityRole="button" accessibilityLabel="Quitar esta foto"
                            style={styles.botonQuitarFoto}
                            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                            onPress={() => quitarFotoSeleccionada(foto.idTemp)}
                          >
                            <Feather name="x" size={12} color={TOKENS.colors.textPrimary} />
                          </TouchableOpacity>
                        </View>
                      ))}
                    </ScrollView>
  
                    <View style={styles.filaAccionesPreAnalisis}>
                      <TouchableOpacity
                        accessibilityRole="button" accessibilityLabel="Continuar a báscula y hora" aria-busy={analizando || undefined}
                        style={[
                          styles.botonContinuarBascula,
                          analizando && styles.botonDeshabilitado,
                        ]}
                        activeOpacity={0.85}
                        disabled={analizando}
                        onPress={abrirMenuInteractivoPreAnalisis}
                      >
                        <Feather
                          name="sliders"
                          size={16}
                          color={analizando ? TOKENS.colors.textMuted : TOKENS.colors.textInverse}
                          style={{ marginRight: 6 }}
                        />
                        <Text style={[styles.textoBotonContinuarBascula, analizando && styles.textoDeshabilitado]}>
                          Continuar a Báscula y Hora ({fotosSeleccionadas.length})
                        </Text>
                      </TouchableOpacity>
  
                      <TouchableOpacity
                        accessibilityRole="button" accessibilityLabel="Quitar todas las fotos seleccionadas"
                        style={styles.botonLimpiarSeleccion}
                        disabled={analizando}
                        onPress={limpiarFotosSeleccionadas}
                      >
                        <Text style={styles.textoLimpiarSeleccion}>Limpiar</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : null}
  
                {analizando ? (
                  <View style={styles.contenedorCarga}>
                    <ActivityIndicator size="large" color={TOKENS.colors.accentWhite} />
                    <Text style={styles.textoCarga}>
                      Analizando cambio físico y balance del día...
                    </Text>
                    <Text style={styles.subtextoCarga}>
                      {textoProgreso ||
                        'Procesando fotografías, perfil biológico y actividad de hoy'}
                    </Text>
                  </View>
                ) : null}
  
                {mensajeError ? (
                  <Text style={styles.textoError} accessibilityRole="alert" accessibilityLiveRegion="polite">
                    {mensajeError}
                  </Text>
                ) : null}
              </Tarjeta>
              ) : null}

              <EncabezadoSeccion
                etiqueta={`${esHoy ? 'Hoy' : etiquetaFecha(fechaSeleccionada, { conAnio: false })} · ${textoChequeos}`}
                style={styles.encabezadoListaV2}
              />
            </View>
    );
  return renderCabeceraLista(...args);
};
