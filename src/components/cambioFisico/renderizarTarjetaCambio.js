/**
 * Render de "renderizarTarjetaCambio". ctx se rellena en el componente antes de renderizar.
 * Extraído sin cambios de CambioFisicoView.jsx (Spec 022). No editar la lógica aquí sin revisar el componente.
 */
import { ActivityIndicator, ScrollView, View } from 'react-native';
import Tocable from '../base/Tocable';
import { Text } from '../base/Texto';
import BotonBorrar from '../base/BotonBorrar';
import BotonIA from '../base/BotonIA';
import { etiquetaFechaConAnioSiOtro } from '../../utils/etiquetasFecha';
import { obtenerFechaLocal } from '../../utils/dateUtilsLocal';
import { Feather } from '@expo/vector-icons';
import FotoPersistida from '../FotoPersistida';
import { TOKENS } from '../../theme/tokens';
import { styles } from './estilos';
import { formatearDecimal } from '../../utils/formatoNumero';
import { horaParaMostrar } from '../../utils/formatoHora';
import { etiquetaObjetivo } from '../../utils/textosObjetivo';
import { etiquetaMomento } from '../../utils/textosMomento';

// Spec 106 (RF-7): una comparativa vieja guardó «2026-11-20 (10:06 AM)»; la hora se muestra en 24 h.
const fechaAnteriorParaMostrar = (texto) =>
  String(texto ?? '').replace(/\(([^()]+)\)/, (todo, hora) => `(${horaParaMostrar(hora)})`);

// Spec 262 (CA-6): «lunes 7 de diciembre · 07:36», como el resto de la app; nunca «AAAA-MM-DD».
export const textoFechaChequeo = (item, fechaHoy = obtenerFechaLocal()) =>
  [etiquetaFechaConAnioSiOtro(item.fecha, fechaHoy), horaParaMostrar(item.hora12h)].filter(Boolean).join(' · ');

export const crearRenderizarTarjetaCambio = (ctx) => (...args) => {
  const { analizando, borrarRegistro, claveIA, comparandoId, irAConfiguracionIA, listaRegistros, manejarComparacionEnUnToque } = ctx;
  // Sin clave o sin saber aún si la hay: el botón de IA (apagado o su hueco), nunca el «Comparar» activo.
  const sinClave = claveIA?.disponible !== true;
  const claveCargando = claveIA?.cargando !== false;
  const renderizarTarjetaCambio = ({ item }) => {
      // Spec 047: el anterior se busca por id en la lista completa (no por el índice del día) y salta los
      // pesos anotados sin fotos, que no se pueden comparar.
      const posicion = listaRegistros.findIndex((r) => r.id === item.id);
      const registroAnterior =
        posicion >= 0 ? listaRegistros.slice(posicion + 1).find((r) => !r.soloPeso) ?? null : null;
      const estaComparandoEste = comparandoId === item.id;

      if (item.soloPeso) {
        return (
          <View style={styles.tarjetaRegistro}>
            <View style={styles.filaSoloPeso}>
              <View style={styles.columnaFechaHora}>
                <Text style={styles.etiquetaSoloPeso}>Peso anotado</Text>
                {/* Spec 098: un peso de un día pasado no tiene hora; solo el momento. */}
                <Text style={styles.fechaTarjeta}>
                  {/* Spec 205: sin momento (peso del alta), solo la hora. */}
                  {[item.hora12h ? horaParaMostrar(item.hora12h) : '', etiquetaMomento(item.momentoDia)].filter(Boolean).join(' · ')}
                </Text>
              </View>
              <View
                style={styles.bloquePesoSolo}
                accessible
                accessibilityLabel={`Peso: ${formatearDecimal(item.pesoKg)} kilogramos`}
              >
                <Text style={styles.valorPesoSolo}>{formatearDecimal(item.pesoKg)}</Text>
                <Text style={styles.unidadPesoSolo}>kg</Text>
              </View>
              <BotonBorrar
                que={`peso de ${formatearDecimal(item.pesoKg)} kg`}
                onBorrar={() => borrarRegistro(item)}
              />
            </View>
          </View>
        );
      }
  
      return (
        <View style={styles.tarjetaRegistro}>
          <View style={styles.filaEncabezadoTarjeta}>
            <View style={styles.columnaFechaHora}>
              <Text style={styles.fechaTarjeta}>
                {textoFechaChequeo(item)}
              </Text>
              <View style={styles.filaEtiquetasContexto}>
                <View style={styles.chipContexto}>
                  <Text style={styles.textoChipContexto}>{etiquetaMomento(item.momentoDia)}</Text>
                </View>
                <View style={styles.chipContexto}>
                  <Feather
                    name="sliders"
                    size={10}
                    color={TOKENS.colors.textSecondary}
                    style={{ marginRight: 4 }}
                  />
                  <Text style={styles.textoChipContexto}>
                    {formatearDecimal(item.pesoKg)} kg
                  </Text>
                </View>
                <View style={styles.chipContexto}>
                  <Feather
                    name="target"
                    size={10}
                    color={TOKENS.colors.textSecondary}
                    style={{ marginRight: 4 }}
                  />
                  <Text style={styles.textoChipContexto}>
                    {etiquetaObjetivo(item.objetivo || 'Mantenimiento')}
                  </Text>
                </View>
              </View>
            </View>
  
            <View style={styles.circuloVeredicto}>
              <Text style={styles.etiquetaVeredicto}>Veredicto</Text>
              <Text style={styles.valorVeredicto}>
                {formatearDecimal(item.veredicto)}
                <Text style={styles.escalaVeredicto}>/10</Text>
              </Text>
            </View>
          </View>
  
          {Array.isArray(item.urisFotos) && item.urisFotos.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.tiraFotosRegistro}
            >
              {item.urisFotos.map((uri, idxFoto) =>
                uri ? (
                  <FotoPersistida
                    key={`${item.id}-foto-${idxFoto}`}
                    uri={uri}
                    style={styles.miniaturaTarjeta}
                  />
                ) : null
              )}
            </ScrollView>
          ) : null}
  
          <View style={styles.bloqueResumenSimple}>
            <Text style={styles.etiquetaBloque}>Resumen general</Text>
            <Text style={styles.textoResumenSimple}>{item.resumenSimple}</Text>
          </View>
  
          {item.balanceDelDia ? (
            <View style={styles.bloqueBalanceDia}>
              <View style={styles.filaTituloBalance}>
                <Feather
                  name="activity"
                  size={12}
                  color={TOKENS.colors.textSecondary}
                  style={{ marginRight: 6 }}
                />
                <Text style={styles.etiquetaBalanceDia}>
                  Balance del día
                </Text>
              </View>
              <Text style={styles.textoBalanceDia}>{item.balanceDelDia}</Text>
            </View>
          ) : null}
  
          {Array.isArray(item.puntosClave) && item.puntosClave.length > 0 ? (
            <View style={styles.filaPuntosClave}>
              {item.puntosClave.map((punto, idxPunto) => (
                <View
                  key={`${item.id}-pt-${idxPunto}`}
                  style={styles.chipPuntoClave}
                >
                  <Text style={styles.textoPuntoClave}>• {punto}</Text>
                </View>
              ))}
            </View>
          ) : null}
  
          {item.comparacionAnterior ? (
            <View style={styles.bloqueComparacionResultado}>
              <Text style={styles.tituloComparacionResultado}>
                COMPARATIVA VS {fechaAnteriorParaMostrar(item.comparacionAnterior.fechaAnterior)} (
                {formatearDecimal(item.comparacionAnterior.pesoAnteriorKg)} kg)
              </Text>
              <Text style={styles.textoEvolucion}>
                {item.comparacionAnterior.evolucion}
              </Text>
              {Array.isArray(
                item.comparacionAnterior.recomendacionesOptimizacion
              ) &&
                item.comparacionAnterior.recomendacionesOptimizacion.map(
                  (rec, idxRec) => (
                    <Text
                      key={`${item.id}-rec-${idxRec}`}
                      style={styles.itemRecomendacion}
                    >
                      ▸ {rec}
                    </Text>
                  )
                )}
            </View>
          ) : null}
  
          <View style={styles.filaAccionesTarjeta}>
            {registroAnterior && sinClave ? (
              // Spec 115: sin clave, «Comparar» es el botón de IA común (apagado y con «Ir a Configuración»).
              <BotonIA
                texto={item.comparacionAnterior ? 'Re-comparar con anterior' : 'Comparar con registro anterior'}
                variante="secundario"
                disponible={false}
                cargando={claveCargando}
                anchoCompleto={false}
                onIrAConfiguracion={irAConfiguracionIA}
                style={styles.botonIAComparar}
              />
            ) : registroAnterior ? (
              <Tocable
                accessibilityRole="button" accessibilityLabel="Comparar con el registro anterior"
                style={[
                  styles.botonComparar,
                  Boolean(comparandoId) && styles.botonDeshabilitado,
                ]}
                disabled={Boolean(comparandoId) || analizando}
                estiloDesactivado={false}
                onPress={() =>
                  manejarComparacionEnUnToque(item, registroAnterior)
                }
              >
                {estaComparandoEste ? (
                  <View style={styles.filaComparando}>
                    <ActivityIndicator size="small" color={TOKENS.colors.textPrimary} />
                    <Text style={styles.textoBotonComparar}>
                      Comparando...
                    </Text>
                  </View>
                ) : (
                  <View style={styles.filaComparando}>
                    <Feather
                      name="refresh-cw"
                      size={13}
                      color={TOKENS.colors.textPrimary}
                      style={{ marginRight: 6 }}
                    />
                    <Text style={styles.textoBotonComparar}>
                      {item.comparacionAnterior
                        ? 'Re-comparar con anterior'
                        : 'Comparar con registro anterior'}
                    </Text>
                  </View>
                )}
              </Tocable>
            ) : (
              <View style={styles.insigniaPrimerRegistro}>
                <Text style={styles.textoPrimerRegistro}>
                  Primer registro base
                </Text>
              </View>
            )}
  
            {/* Spec 098: se borra en cualquier día (sin la insignia «Historial»). */}
            <BotonBorrar
              que={`chequeo del ${etiquetaFechaConAnioSiOtro(item.fecha, obtenerFechaLocal(), { conDiaSemana: false }) || item.fecha}`}
              onBorrar={() => borrarRegistro(item)}
            />
          </View>
        </View>
      );
    };
  return renderizarTarjetaCambio(...args);
};
