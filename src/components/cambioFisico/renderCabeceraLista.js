/**
 * Render de "renderCabeceraLista". ctx se rellena en el componente antes de renderizar.
 * Extraído sin cambios de CambioFisicoView.jsx (Spec 022). No editar la lógica aquí sin revisar el componente.
 */
import { Image, Platform, ScrollView, View } from 'react-native';
import { Text } from '../base/Texto';
import { Feather } from '@expo/vector-icons';
import { MAX_FOTOS_POR_ANALISIS } from './base';
import { OBJETIVOS_PERFIL_VALIDOS, PERFIL_USUARIO_BASE } from '../../services/storage';
import SelectorSemanal from '../SelectorSemanal';
import { BannerHistorial, Boton, Chip, EncabezadoSeccion, EntradaSuave, Esqueleto, FilaMetricas, Tarjeta, Tocable } from '../base';
import { etiquetaFechaConAnioSiOtro } from '../../utils/etiquetasFecha';
import { TOKENS } from '../../theme/tokens';
import { styles } from './estilos';
import GraficaPeso from './GraficaPeso';
import { etiquetaPerfil, textoEdadCorto, textoEntrenoCorto, textoPesoCorto } from '../../utils/textosPerfil';
import { hayPesoRegistrado as hayPesoEnRegistros } from '../../utils/pesoActual';
import { etiquetaObjetivo } from '../../utils/textosObjetivo';

export const crearRenderCabeceraLista = (ctx) => (...args) => {
  const { abrirCamara, abrirGaleria, abrirModalPeso, abrirMenuInteractivoPreAnalisis, alturaCmPerfil, analizando, avisoLimiteFotos, cambiarObjetivo, diasConFoto, edadInfo, esHoy, fechaHoy, fechaSeleccionada, fotosSeleccionadas, limpiarFotosSeleccionadas, listaRegistros, mensajeError, onCompletarPerfil, perfilActivo, perfilReal, quitarFotoSeleccionada, registrosDelDia, setFechaSeleccionada, sexoPerfil, textoProgreso, tiempoEntrenoInfo, ultimoPesoConocido } = ctx;
  const limiteAlcanzado = analizando || fotosSeleccionadas.length >= MAX_FOTOS_POR_ANALISIS;
  // Spec 105 (RF-d4): sin perfil real ningún objetivo aparece elegido (nunca «Mantenimiento» por defecto).
  // Spec 107 (RF-5): sin perfil completo, solo se marca el objetivo que el usuario eligió aquí.
  const objetivoActivo =
    (perfilReal || perfilActivo?.objetivoElegido === true) ? (perfilActivo?.objetivo || PERFIL_USUARIO_BASE.objetivo) : null;
  // Spec 107 (RF-6, D3): en la web no hay cámara; «Galería» ocupa la fila.
  const conCamara = Platform.OS !== 'web';
  const n = registrosDelDia.length;
  const textoChequeos = n === 1 ? '1 chequeo' : `${n} chequeos`;
  const hayPesoRegistrado = hayPesoEnRegistros(listaRegistros, { hoy: fechaHoy });
  // Spec 093 (RF-4): sin alta completa las celdas muestran «—» (nunca el perfil por defecto).
  const SIN_DATO = { valor: '—', unidad: '' };
  const celdasPerfil = [
    edadInfo
      ? { clave: 'edad', etiqueta: 'Edad', dato: textoEdadCorto(edadInfo.anios), pie: `Nac. ${edadInfo.fechaNacimiento}`, pieLeido: `fecha de nacimiento ${edadInfo.fechaNacimiento}` }
      : { clave: 'edad', etiqueta: 'Edad', dato: SIN_DATO, pie: '', pieLeido: '' },
    tiempoEntrenoInfo
      ? { clave: 'entreno', etiqueta: 'Experiencia', dato: textoEntrenoCorto(tiempoEntrenoInfo), pie: `Desde ${tiempoEntrenoInfo.fechaInicio}`, pieLeido: `desde el ${tiempoEntrenoInfo.fechaInicio}` }
      : { clave: 'entreno', etiqueta: 'Experiencia', dato: SIN_DATO, pie: '', pieLeido: '' },
    alturaCmPerfil !== null && alturaCmPerfil !== undefined
      ? { clave: 'estatura', etiqueta: 'Estatura', dato: { valor: String(alturaCmPerfil), unidad: 'cm' }, pie: sexoPerfil, pieLeido: sexoPerfil }
      : { clave: 'estatura', etiqueta: 'Estatura', dato: SIN_DATO, pie: '', pieLeido: '' },
    {
      clave: 'peso',
      etiqueta: 'Peso',
      dato: ultimoPesoConocido === null ? SIN_DATO : { valor: textoPesoCorto(ultimoPesoConocido), unidad: 'kg' },
      pie: ultimoPesoConocido === null ? '' : hayPesoRegistrado ? 'Último registro' : perfilReal ? 'Del perfil' : '',
      pieLeido: ultimoPesoConocido === null ? '' : hayPesoRegistrado ? 'último registro' : perfilReal ? 'del perfil' : '',
    },
  ];
  const mostrarCompletarPerfil = !perfilReal && typeof onCompletarPerfil === 'function';
  const renderCabeceraLista = () => (
            <View>
              {/* Selector Semanal Superior (Spec 007; tira v2 en la Spec 038) */}
              <SelectorSemanal
                fechaSeleccionada={fechaSeleccionada}
                onSeleccionarFecha={setFechaSeleccionada}
                diasConActividad={diasConFoto}
                navegable
              />

              {/* Spec 098: en un día pasado se puede anotar o borrar el peso; las fotos siguen siendo de hoy. */}
              {!esHoy ? (
                <View>
                  <BannerHistorial
                    fecha={fechaSeleccionada}
                    onVolverHoy={() => setFechaSeleccionada(fechaHoy)}
                    detalle="Puedes anotar o borrar el peso de este día. Las fotos son solo de hoy."
                    style={styles.bloqueV2}
                  />
                  <Boton
                    variante="secundario"
                    tamano="mediano"
                    icono="edit-3"
                    texto="Anotar peso"
                    etiqueta={`Anotar peso del ${etiquetaFechaConAnioSiOtro(fechaSeleccionada, fechaHoy)}`}
                    deshabilitado={analizando}
                    onPress={abrirModalPeso}
                    style={styles.bloqueV2}
                  />
                </View>
              ) : null}

              {/* Spec 042: «Tu perfil» sin cajas internas; la edición está en el encabezado de la pantalla. */}
              <EntradaSuave clave="fisico-perfil" indice={0} style={styles.bloqueV2}>
                <Tarjeta>
                  <EncabezadoSeccion etiqueta="Tu perfil" style={styles.encabezadoEnTarjetaV2} />
                  {/* Spec 068: rejilla 2×2 con valores cortos; el pie se lee dentro de la etiqueta de la celda. */}
                  <FilaMetricas
                    conDivisores={false}
                    columnas={2}
                    items={celdasPerfil.map((celda) => ({
                      clave: celda.clave,
                      etiqueta: celda.etiqueta,
                      valor: celda.dato.valor,
                      unidad: celda.dato.unidad,
                      etiquetaAccesible: etiquetaPerfil(celda.etiqueta, celda.dato, celda.pieLeido),
                      pie: (
                        <Text
                          style={styles.subvalorBio}
                          numberOfLines={2}
                          accessibilityElementsHidden
                          importantForAccessibility="no-hide-descendants"
                        >
                          {celda.pie}
                        </Text>
                      ),
                    }))}
                    tamano="M"
                    style={styles.filaPerfilV2}
                  />

                  {mostrarCompletarPerfil ? (
                    <Boton
                      variante="secundario"
                      tamano="mediano"
                      icono="user-plus"
                      texto="Completar perfil"
                      onPress={onCompletarPerfil}
                    />
                  ) : null}

                  <Text style={styles.etiquetaObjetivo}>Objetivo</Text>
                  <View style={styles.filaObjetivos} accessibilityRole="radiogroup" accessibilityLabel="Objetivo">
                    {OBJETIVOS_PERFIL_VALIDOS.map((obj) => (
                      <Chip
                        key={obj}
                        etiqueta={etiquetaObjetivo(obj)}
                        etiquetaAccesible={`Objetivo ${etiquetaObjetivo(obj)}`}
                        seleccionado={objetivoActivo === obj}
                        onPress={() => cambiarObjetivo(obj)}
                        // Spec 126 (RF-2): el envoltorio animado del chip no pasa del ancho de la fila; el texto baja de línea.
                        style={styles.chipObjetivo}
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
                    <Text style={styles.tituloNuevoChequeo} accessibilityRole="header" aria-level={2}>Nuevas fotos de progreso</Text>
                    <Text style={styles.subtituloNuevoChequeo}>Elige de 1 a 10 fotos</Text>
                  </View>
                  <View style={styles.insigniaContadorFotos}>
                    <Text style={styles.textoContadorFotos} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
                      {fotosSeleccionadas.length}/{MAX_FOTOS_POR_ANALISIS} fotos
                    </Text>
                  </View>
                </View>

                <View style={styles.filaBotonesCaptura}>
                  {conCamara ? (
                    <Boton
                      variante="primario"
                      tamano="mediano"
                      icono="camera"
                      texto="Cámara"
                      etiqueta="Cámara: tomar foto"
                      deshabilitado={limiteAlcanzado}
                      onPress={abrirCamara}
                      style={styles.botonCapturaV2}
                    />
                  ) : null}
                  <Boton
                    variante={conCamara ? 'secundario' : 'primario'}
                    tamano="mediano"
                    icono="image"
                    texto="Galería"
                    etiqueta="Galería: elegir fotos, hasta 10"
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
                          <Tocable
                            accessibilityRole="button" accessibilityLabel="Quitar esta foto"
                            style={styles.botonQuitarFoto}
                            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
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
                          style={{ marginRight: 6 }}
                        />
                        <Text style={[styles.textoBotonContinuarBascula, analizando && styles.textoDeshabilitado]}>
                          Continuar a Báscula y Hora ({fotosSeleccionadas.length})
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
              </Tarjeta>
              ) : null}

              <EncabezadoSeccion
                etiqueta={`${esHoy ? 'Hoy' : etiquetaFechaConAnioSiOtro(fechaSeleccionada, fechaHoy)} · ${textoChequeos}`}
                style={styles.encabezadoListaV2}
              />
            </View>
    );
  return renderCabeceraLista(...args);
};
