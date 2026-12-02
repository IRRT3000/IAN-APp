/**
 * Gráfica de línea del progreso de un ejercicio (Spec 124, RF-1, RF-3 y RF-4).
 * - SVG (`react-native-svg`) con 3 marcas en el eje Y (`escalaEje`), la línea, los puntos, el valor del último
 *   y el récord del periodo (punto relleno y «Récord»). El SVG y las etiquetas van ocultos al lector: el
 *   contenedor es una imagen con el resumen en texto (Spec 030).
 * - Fechas del eje X con el mismo reparto que la gráfica de peso (`cadaCuantasFechas`, columnas sin hueco).
 * - Capa táctil: una zona por punto, exactamente su porción del ancho (nunca se pisan) y todo el alto de la
 *   gráfica. Con muchos puntos la zona es estrecha: para eso están «Recorrer puntos» y la lista de sesiones.
 * - «Recorrer puntos»: Anterior / Siguiente / Abrir sesión; cada paso se anuncia y resalta el punto.
 *   En la web, con el foco en la gráfica, las flechas hacen lo mismo y Enter abre la sesión del punto.
 */
import React, { useLayoutEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';
import { Boton, Pulsable, Text } from '../base';
import { TOKENS } from '../../theme/tokens';
import { anunciar } from '../../utils/accesibilidad';
import { anchoTextoEstimado, escalaCompacta } from '../../utils/anchoTexto';
import { useEscalaEfectiva } from '../../utils/escalaTexto';
import { anchoFechaEje, barraLlevaFecha, cadaCuantasFechas, fechaCortaEje } from '../../utils/ejeFechas';
import {
  escalaEje,
  etiquetaAbrirSesion,
  fechaPunto,
  formatearMetrica,
  unidadMetrica,
  textoMarca,
  textoPunto,
} from '../../utils/graficaEjercicio';

const C = TOKENS.colors;

export const ALTO_GRAFICA_EJERCICIO = 160;
/** Ancho de la gráfica hasta el primer `onLayout` (como `GraficaPeso`). */
export const ANCHO_GRAFICA_EJERCICIO_INICIAL = 300;
const ANCHO_MIN_EJE_Y = 36;
const TAM_ETIQUETA = 11;
const ALTO_LINEA = 14;
// Hueco arriba para el valor del último punto y «Récord»; abajo, para el radio del punto.
const MARGEN_ARRIBA = 24;
const MARGEN_ABAJO = 12;
const MARGEN_LADO = 12;
// Fechas con año («06/12/23» a 11 px mide hasta 51 px con fuentes anchas): 52 px solo en esta gráfica (M5).
const ANCHO_FECHA_CON_ANIO = 52;

export const AYUDA_TECLADO =
  'Usa las flechas izquierda y derecha para recorrer los puntos y Enter para abrir la sesión.';

const recortar = (v, min, max) => Math.min(Math.max(v, min), Math.max(min, max));

export default function GraficaEjercicio({ puntos = [], metrica = 'mejor1RM', resumen = '', onAbrirSesion, hoy }) {
  // Se lee al pintar (no al cargar el módulo) para poder probar la web en Jest.
  const esWeb = Platform.OS === 'web';
  const [ancho, setAncho] = useState(ANCHO_GRAFICA_EJERCICIO_INICIAL);
  const [activo, setActivo] = useState(null);
  // M4: en la web, la imagen explica el teclado con `aria-description`. RNW 0.21 no pasa esa prop al DOM (no está en
  // su lista de props ARIA), así que se pone en el nodo a mano, como el `aria-disabled` de `BotonIA` (INC-040).
  const imagenRef = useRef(null);
  useLayoutEffect(() => {
    if (!esWeb) return;
    const nodo = imagenRef.current;
    if (nodo && typeof nodo.setAttribute === 'function') nodo.setAttribute('aria-description', AYUDA_TECLADO);
  });
  const escalaTexto = Math.min(useEscalaEfectiva(), TOKENS.escalaTexto.compacta);
  const n = puntos.length;
  const formatear = formatearMetrica(metrica);
  const escala = escalaEje(
    puntos.map((p) => p.valor),
    { rangoMinimo: metrica === 'volumen' ? 0 : 10 }
  );
  const etiquetasY = escala.marcas.map(textoMarca);
  const anchoEjeY = Math.max(
    ANCHO_MIN_EJE_Y,
    Math.ceil(Math.max(...etiquetasY.map((t) => anchoTextoEstimado(t, { fontSize: TAM_ETIQUETA, escala: escalaTexto })))) + 6
  );
  const anchoUtil = Math.max(0, ancho - anchoEjeY);
  // Margen a los lados para que el punto del extremo (y su anillo) no se recorte.
  const anchoPuntos = Math.max(0, anchoUtil - MARGEN_LADO * 2);
  const columna = n > 0 ? anchoPuntos / n : 0;
  const altoLinea = Math.ceil(ALTO_LINEA * escalaTexto);
  const altoDibujo = ALTO_GRAFICA_EJERCICIO - MARGEN_ARRIBA - MARGEN_ABAJO;
  const rango = escala.max - escala.min || 1;
  const xDe = (i) => MARGEN_LADO + columna * (i + 0.5);
  const yDe = (v) => MARGEN_ARRIBA + (1 - (v - escala.min) / rango) * altoDibujo;

  const cruzaAnio = n > 0 && puntos[0].fecha.slice(0, 4) !== puntos[n - 1].fecha.slice(0, 4);
  const anchoFecha = cruzaAnio ? ANCHO_FECHA_CON_ANIO * escalaCompacta(escalaTexto) : anchoFechaEje(false, escalaTexto);
  const paso = cadaCuantasFechas({ puntos: n, anchoGrafica: anchoPuntos, escala: escalaTexto, cruzaAnio, hueco: 0, anchoEtiqueta: anchoFecha });
  const posicionFecha = (i) =>
    i === 0 ? styles.fechaInicial : i === n - 1 ? styles.fechaFinal : { left: MARGEN_LADO + i * columna + (columna - anchoFecha) / 2 };

  const indiceRecord = puntos.findIndex((p) => p.esRecord);
  const ultimo = n > 0 ? puntos[n - 1] : null;
  const unidad = unidadMetrica(metrica);
  const textoUltimo = ultimo ? `${formatear(ultimo.valor)} ${unidad.corta}${indiceRecord === n - 1 ? ' · Récord' : ''}` : '';
  const anchoTextoUltimo = anchoTextoEstimado(textoUltimo, { fontSize: TAM_ETIQUETA, escala: escalaTexto }) + 4;
  const anchoRecord = anchoTextoEstimado('Récord', { fontSize: TAM_ETIQUETA, escala: escalaTexto }) + 4;
  const topEtiqueta = (y) => recortar(y - altoLinea - 6, 0, ALTO_GRAFICA_EJERCICIO - altoLinea);
  const mostrarRecordAparte = indiceRecord >= 0 && indiceRecord !== n - 1;
  const leftRecord = mostrarRecordAparte ? recortar(xDe(indiceRecord) - anchoRecord / 2, 0, anchoUtil - anchoRecord) : 0;
  // Si «Récord» pisaría el valor del último punto, va debajo de su punto.
  const recordDebajo = mostrarRecordAparte && leftRecord + anchoRecord > anchoUtil - anchoTextoUltimo;

  const alMedir = (e) => {
    const w = e?.nativeEvent?.layout?.width;
    if (!Number.isFinite(w) || w <= 0) return;
    setAncho((previo) => (Math.abs(previo - w) < 0.5 ? previo : w));
  };

  const ir = (indice, prefijo = '') => {
    if (n === 0) return;
    const i = recortar(indice, 0, n - 1);
    setActivo(i);
    anunciar(`${prefijo}${textoPunto(puntos[i], metrica, { hoy })}`);
  };
  const siguiente = () => {
    if (activo === null) return ir(0);
    if (activo >= n - 1) return ir(n - 1, 'Último punto. ');
    return ir(activo + 1);
  };
  const anterior = () => {
    if (activo === null) return ir(n - 1);
    if (activo <= 0) return ir(0, 'Primer punto. ');
    return ir(activo - 1);
  };
  const abrirActivo = () => {
    if (activo !== null && puntos[activo]) onAbrirSesion?.(puntos[activo].fecha);
  };

  const alTeclear = (e) => {
    const tecla = e?.nativeEvent?.key ?? e?.key;
    if (tecla !== 'ArrowRight' && tecla !== 'ArrowLeft' && tecla !== 'Enter') return;
    if (tecla === 'Enter' && activo === null) return;
    e.preventDefault?.();
    e.stopPropagation?.();
    if (tecla === 'ArrowRight') siguiente();
    else if (tecla === 'ArrowLeft') anterior();
    else abrirActivo();
  };

  if (n === 0) return null;

  const propsImagen = esWeb
    ? {
        role: 'img',
        tabIndex: 0,
        onKeyDown: alTeclear,
      }
    : { accessibilityRole: 'image' };
  const oculto = { 'aria-hidden': true, accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' };

  return (
    <View onLayout={alMedir} testID="grafica-ejercicio-bloque">
      <View style={styles.marco}>
        <View
          testID="grafica-ejercicio"
          ref={imagenRef}
          accessible
          accessibilityLabel={resumen}
          style={styles.imagen}
          {...propsImagen}
        >
          <View style={styles.fila} {...oculto}>
            <View style={[styles.ejeY, { width: anchoEjeY }]}>
              {escala.marcas.map((m, i) => (
                <Text
                  key={`m-${m}`}
                  style={[styles.textoEje, styles.marcaY, { top: yDe(m) - altoLinea / 2, lineHeight: altoLinea }]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}
                >
                  {etiquetasY[i]}
                </Text>
              ))}
            </View>
            <View style={{ width: anchoUtil, height: ALTO_GRAFICA_EJERCICIO }}>
              <Svg width={anchoUtil} height={ALTO_GRAFICA_EJERCICIO} aria-hidden>
                {escala.marcas.map((m) => (
                  <Line
                    key={`g-${m}`}
                    x1={0}
                    x2={anchoUtil}
                    y1={yDe(m)}
                    y2={yDe(m)}
                    stroke={C.borderSubtle}
                    strokeWidth={1}
                  />
                ))}
                {n > 1 ? (
                  <Polyline
                    points={puntos.map((p, i) => `${xDe(i)},${yDe(p.valor)}`).join(' ')}
                    fill="none"
                    stroke={C.accent}
                    strokeWidth={2}
                    strokeLinejoin="round"
                  />
                ) : null}
                {puntos.map((p, i) => (
                  <Circle
                    key={p.fecha}
                    testID={`punto-${p.fecha}`}
                    cx={xDe(i)}
                    cy={yDe(p.valor)}
                    r={p.esRecord ? 6 : 4}
                    fill={p.esRecord ? C.accentWhite : C.surface}
                    stroke={p.esRecord ? C.accentWhite : C.accent}
                    strokeWidth={2}
                  />
                ))}
                {activo !== null && puntos[activo] ? (
                  <Circle
                    testID="punto-activo"
                    cx={xDe(activo)}
                    cy={yDe(puntos[activo].valor)}
                    r={9}
                    fill="none"
                    stroke={C.accentWhite}
                    strokeWidth={2}
                  />
                ) : null}
              </Svg>
              <Text
                style={[styles.textoValor, { right: 0, top: topEtiqueta(yDe(ultimo.valor)), lineHeight: altoLinea }]}
                numberOfLines={1}
                maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}
              >
                {textoUltimo}
              </Text>
              {mostrarRecordAparte ? (
                <Text
                  style={[
                    styles.textoValor,
                    {
                      left: leftRecord,
                      width: anchoRecord,
                      maxWidth: anchoRecord,
                      textAlign: 'center',
                      lineHeight: altoLinea,
                      top: recordDebajo
                        ? recortar(yDe(puntos[indiceRecord].valor) + 8, 0, ALTO_GRAFICA_EJERCICIO - altoLinea)
                        : topEtiqueta(yDe(puntos[indiceRecord].valor)),
                    },
                  ]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}
                >
                  Récord
                </Text>
              ) : null}
            </View>
          </View>
          {/* Fechas absolutas con ancho fijo y `maxWidth` (en la web `numberOfLines` pone `max-width: 100%`, INC-036). */}
          <View style={[styles.filaFechas, { marginLeft: anchoEjeY, width: anchoUtil, height: altoLinea + 2 }]} {...oculto}>
            {puntos.map((p, i) =>
              barraLlevaFecha(i, n, paso) ? (
                <Text
                  key={`f-${p.fecha}`}
                  testID={`fecha-eje-${p.fecha}`}
                  style={[styles.textoEje, styles.fecha, { width: anchoFecha, maxWidth: anchoFecha, lineHeight: altoLinea }, posicionFecha(i)]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}
                >
                  {fechaCortaEje(p.fecha, cruzaAnio)}
                </Text>
              ) : null
            )}
          </View>
        </View>

        {/* RF-3: capa táctil fuera de la imagen (un `accessible` agruparía y escondería a sus hijos en nativo). */}
        <View style={[styles.capaTactil, { left: anchoEjeY, width: anchoUtil }]} pointerEvents="box-none">
          {puntos.map((p, i) => (
            <Pulsable
              key={`t-${p.fecha}`}
              accessibilityRole="button"
              accessibilityLabel={etiquetaAbrirSesion(p.fecha, hoy)}
              // En la web no son paradas de Tab: con el teclado se usan las flechas sobre la gráfica.
              {...(esWeb ? { tabIndex: -1 } : null)}
              onPress={() => {
                setActivo(i);
                onAbrirSesion?.(p.fecha);
              }}
              // La primera y la última zona cubren también el margen del lado (M1).
              contenedorStyle={[
                styles.zona,
                {
                  left: i === 0 ? 0 : MARGEN_LADO + i * columna,
                  width: columna + (i === 0 ? MARGEN_LADO : 0) + (i === n - 1 ? MARGEN_LADO : 0),
                },
              ]}
              style={styles.zonaInterior}
            />
          ))}
        </View>
      </View>

      <View style={styles.acciones}>
        <Boton
          variante="secundario"
          tamano="mediano"
          icono={activo === null ? 'chevrons-right' : 'x'}
          texto={activo === null ? 'Recorrer puntos' : 'Terminar recorrido'}
          onPress={() => (activo === null ? ir(0) : setActivo(null))}
          style={styles.accion}
        />
      </View>
      {activo !== null && puntos[activo] ? (
        <View style={styles.recorrido} testID="barra-recorrido">
          <Text style={styles.textoActivo}>
            {textoPunto(puntos[activo], metrica, { hoy }).replace(` ${unidad.leida}`, ` ${unidad.corta}`)}
          </Text>
          <View style={styles.acciones}>
            <Boton variante="secundario" icono="chevron-left" texto="Anterior" onPress={anterior} style={styles.accion} />
            <Boton variante="secundario" icono="chevron-right" texto="Siguiente" onPress={siguiente} style={styles.accion} />
            <Boton
              variante="secundario"
              texto="Abrir sesión"
              etiqueta={`Abrir sesión, ${fechaPunto(puntos[activo].fecha, hoy)}`}
              onPress={abrirActivo}
              style={styles.accion}
            />
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  marco: { position: 'relative' },
  imagen: { borderRadius: TOKENS.radii.sm },
  fila: { flexDirection: 'row' },
  ejeY: { height: ALTO_GRAFICA_EJERCICIO },
  textoEje: { fontSize: TAM_ETIQUETA, color: C.textMuted, fontVariant: ['tabular-nums'] },
  marcaY: { position: 'absolute', right: 6, left: 0, textAlign: 'right' },
  textoValor: {
    position: 'absolute',
    fontSize: TAM_ETIQUETA,
    fontWeight: '700',
    color: C.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  filaFechas: { marginTop: TOKENS.spacing.xs },
  fecha: { position: 'absolute', top: 0, textAlign: 'center' },
  // Las fechas de los extremos crecen hacia dentro para que no se recorten.
  fechaInicial: { left: 0, textAlign: 'left' },
  fechaFinal: { right: 0, textAlign: 'right' },
  capaTactil: { position: 'absolute', top: 0, height: ALTO_GRAFICA_EJERCICIO },
  zona: { position: 'absolute', top: 0, height: ALTO_GRAFICA_EJERCICIO },
  zonaInterior: { flex: 1 },
  acciones: { flexDirection: 'row', flexWrap: 'wrap', gap: TOKENS.spacing.sm, marginTop: TOKENS.spacing.sm },
  accion: { flexGrow: 1 },
  recorrido: { marginTop: TOKENS.spacing.sm },
  textoActivo: { ...TOKENS.typography.callout, color: C.textPrimary },
});
