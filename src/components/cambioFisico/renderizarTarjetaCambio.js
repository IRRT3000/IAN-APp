/**
 * Render de "renderizarTarjetaCambio". ctx se rellena en el componente antes de renderizar.
 * Extraído sin cambios de CambioFisicoView.jsx (Spec 022). No editar la lógica aquí sin revisar el componente.
 */
import { ActivityIndicator, ScrollView, View } from 'react-native';
import Tocable from '../base/Tocable';
import Pulsable from '../base/Pulsable';
import { Text } from '../base/Texto';
import BotonBorrar from '../base/BotonBorrar';
import BotonIA from '../base/BotonIA';
import { etiquetaFechaConAnioSiOtro } from '../../utils/etiquetasFecha';
import { NOMBRES_MESES, obtenerFechaLocal } from '../../utils/dateUtilsLocal';
import { Feather } from '@expo/vector-icons';
import FotoPersistida from '../FotoPersistida';
import { TOKENS } from '../../theme/tokens';
import { styles } from './estilos';
import { formatearDecimal } from '../../utils/formatoNumero';
import { horaParaMostrar } from '../../utils/formatoHora';
import { etiquetaMomento } from '../../utils/textosMomento';
import { conNumero } from '../../utils/plural';

// Spec 106 (RF-7): una comparativa vieja guardó «2026-11-20 (10:06 AM)»; la hora se muestra en 24 h.
const fechaAnteriorParaMostrar = (texto) =>
  String(texto ?? '').replace(/\(([^()]+)\)/, (todo, hora) => `(${horaParaMostrar(hora)})`);

// Spec 262 (CA-6): «lunes 7 de diciembre · 07:36», como el resto de la app; nunca «AAAA-MM-DD».
export const textoFechaChequeo = (item, fechaHoy = obtenerFechaLocal()) =>
  [etiquetaFechaConAnioSiOtro(item.fecha, fechaHoy), horaParaMostrar(item.hora12h)].filter(Boolean).join(' · ');

// Spec 290 (CA-7): columna de la fecha, «16» y «nov».
const partesDia = (fecha) => {
  const [, mes, dia] = String(fecha).split('-').map(Number);
  return { dia: String(dia || ''), mes: String(NOMBRES_MESES[mes - 1] || '').toLowerCase() };
};

export const crearRenderizarTarjetaCambio = (ctx) => (...args) => {
  const { alternarExpandido, analizando, borrarRegistro, claveIA, comparandoId, expandidos, fechaHoy, irAConfiguracionIA, listaRegistros, manejarComparacionEnUnToque } = ctx;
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
      // El ítem de la lista lleva `primeroDelDia`; las acciones reciben el registro tal como se guardó.
      const registro = posicion >= 0 ? listaRegistros[posicion] : item;
      const { dia, mes } = partesDia(item.fecha);
      const columnaFecha = (
        <View
          style={styles.columnaDiaHistorial}
          accessible={Boolean(item.primeroDelDia)}
          accessibilityLabel={item.primeroDelDia ? etiquetaFechaConAnioSiOtro(item.fecha, fechaHoy) : undefined}
        >
          {item.primeroDelDia ? (
            <>
              <Text style={styles.diaHistorial}>{dia}</Text>
              <Text style={styles.mesHistorial}>{mes}</Text>
            </>
          ) : null}
        </View>
      );

      if (item.soloPeso) {
        return (
          <View style={styles.filaHistorial}>
            {columnaFecha}
            <View
              style={styles.centroHistorial}
              accessible
              accessibilityLabel={`Peso: ${formatearDecimal(item.pesoKg)} kilogramos`}
            >
              <Text style={styles.tituloHistorial}>{formatearDecimal(item.pesoKg)} kg</Text>
              {/* Spec 098: un peso de un día pasado no tiene hora; Spec 205: sin momento, solo la hora. */}
              <Text style={styles.detalleHistorial}>
                {['Peso', item.hora12h ? horaParaMostrar(item.hora12h) : '', etiquetaMomento(item.momentoDia)].filter(Boolean).join(' · ')}
              </Text>
            </View>
            <BotonBorrar
              que={`peso de ${formatearDecimal(item.pesoKg)} kg`}
              onBorrar={() => borrarRegistro(registro)}
              soloIcono
            />
          </View>
        );
      }

      const numFotos = Array.isArray(item.urisFotos) && item.urisFotos.some(Boolean)
        ? item.urisFotos.filter(Boolean).length
        : Number(item.cantidadFotos) || 0;
      const expandido = expandidos?.has(item.id) === true;
      return (
        <View style={styles.filaHistorial}>
          {columnaFecha}
          <View style={styles.cuerpoHistorial}>
          <Pulsable
            accessibilityRole="button"
            accessibilityLabel={`${textoFechaChequeo(item, fechaHoy)}, ${formatearDecimal(item.pesoKg)} kg, ${conNumero(numFotos, 'foto', 'fotos')}, nota ${formatearDecimal(item.veredicto)} de 10`}
            aria-expanded={expandido}
            onPress={() => alternarExpandido(item.id)}
            style={styles.filaChequeo}
          >
            <View style={styles.centroHistorial}>
              <Text style={styles.tituloHistorial}>
                {formatearDecimal(item.pesoKg)} kg · {conNumero(numFotos, 'foto', 'fotos')}
              </Text>
              {item.resumenSimple ? (
                <Text style={styles.detalleHistorial} numberOfLines={2}>
                  {item.resumenSimple}
                </Text>
              ) : null}
            </View>
            <Text style={styles.notaHistorial}>
              {formatearDecimal(item.veredicto)}
              <Text style={styles.escalaNotaHistorial}>/10</Text>
            </Text>
          </Pulsable>
          {expandido ? (
          <View style={styles.detalleChequeo}>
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
                  style={styles.iconoDetalle}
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
                  manejarComparacionEnUnToque(registro, registroAnterior)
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
                      style={styles.iconoDetalle}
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
              onBorrar={() => borrarRegistro(registro)}
            />
          </View>
          </View>
          ) : null}
          </View>
        </View>
      );
    };
  return renderizarTarjetaCambio(...args);
};
