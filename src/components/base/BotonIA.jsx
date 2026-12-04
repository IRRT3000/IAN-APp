/**
 * Botón de IA común (Spec 115, RF-2). Siempre visible.
 * - Con clave: el `Boton` de siempre con el destello de IA (Spec 167, CA-3). Con `ocupado` muestra «Analizando…»
 *   y no responde; un candado propio evita el doble toque mientras dura la promesa de `onPress` (CA-4).
 * - Sin clave (Spec 167, CA-1): aspecto de botón secundario con el destello en `accent` y la marca «IA» junto al
 *   título, sin nota debajo. Sigue siendo enfocable y pulsable (B1): al tocarlo explica por qué y ofrece «Ir a
 *   Configuración»; nunca llama a la IA. El nombre accesible dice que no está disponible y por qué.
 *   En la web no lleva `disabled` (RNW lo pasaría a un `<button disabled>` sin foco, INC-035) y el
 *   `aria-disabled` se pone en el nodo a mano, porque el Pressable de RNW lo pisa (Spec 118).
 * - Sin saber aún si hay clave (`cargando`): un hueco de la misma altura, sin texto (Spec 054).
 * - RF-5: con clave y `apartado`, la primera vez sale la nota de privacidad debajo.
 * - Spec 117 (M4/M6): con clave pero sin datos que mandar (`motivoNoDisponible`), el mismo aspecto apagado con
 *   ese motivo como nota y en el nombre accesible; al tocarlo lo explica (`onPressNoDisponible` o un aviso) y
 *   nunca llama a la IA. La falta de clave manda sobre el motivo.
 * - Spec 291 (CA-4): `forma="fila"` pinta cada estado como una fila (destello, título, detalle y chevron) con la
 *   misma lógica; el detalle dice el estado (sin clave, motivo, `textoOcupado` o `detalle`). Sin `forma`, igual.
 * - Spec 312 (CA-3): en la fila, `icono` (Feather) va a la izquierda y el destello pasa junto al chevron.
 */
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Text } from './Texto';
import Pulsable from './Pulsable';
import Boton from './Boton';
import BotonInfo from './BotonInfo';
import DestelloIA from './DestelloIA';
import { TOKENS } from '../../theme/tokens';
import { useClaveIA } from '../../utils/useClaveIA';
import { NOTA_PRIVACIDAD_IA, avisarSinClaveIA, etiquetaSinClave } from '../../utils/textosIA';
import { reclamarAvisoPrivacidadIA } from '../../services/avisoPrivacidadIA';
import { mostrarAlerta } from '../../utils/alertUtils';
import { useEscalaEfectiva } from '../../utils/escalaTexto';

const C = TOKENS.colors;
const T = TOKENS.typography;
const ES_WEB = Platform.OS === 'web';

const ALTURAS = {
  grande: TOKENS.touchTarget.ctaHeight,
  mediano: TOKENS.touchTarget.minSize,
};
// Spec 167 (CA-1): sin clave, mismo padding y texto que el `Boton` del mismo tamaño.
const PADDING_H = { grande: 20, mediano: TOKENS.spacing.md };
const TEXTO_TAMANO = { grande: T.headline, mediano: { ...T.callout, fontWeight: '600' } };
// Spec 291 (CA-4): detalle de la fila sin clave.
export const DETALLE_FILA_SIN_CLAVE = 'Conecta la IA en Configuración';
const ATRIBUTOS_OCULTO = {
  'aria-hidden': true,
  accessibilityElementsHidden: true,
  importantForAccessibility: 'no-hide-descendants',
};

// Spec 152: `conEstado` da también `decidido` (ya se sabe si la nota sale entera), para no enseñar el ícono un instante
// antes de la nota completa. Una vez mostrada, la nota no se quita aunque se vuelva a reclamar.
function useNotaPrivacidad(apartado, activa, { conEstado = false } = {}) {
  const [estado, setEstado] = useState('pendiente');
  useEffect(() => {
    if (!activa || !apartado) return undefined;
    let vigente = true;
    reclamarAvisoPrivacidadIA(apartado).then((si) => {
      if (vigente) setEstado((previo) => (previo === 'si' || si ? 'si' : 'no'));
    });
    return () => {
      vigente = false;
    };
  }, [apartado, activa]);
  const mostrar = estado === 'si' && activa;
  return conEstado ? { mostrar, decidido: estado !== 'pendiente' } : mostrar;
}

/**
 * RF-5 para los botones de IA que conservan su aspecto propio con clave (Físico y Nutrición): la misma nota de
 * privacidad, una sola vez por apartado.
 */
export function NotaPrivacidadIA({ apartado, activa = true, style }) {
  const { mostrar, decidido } = useNotaPrivacidad(apartado, activa, { conEstado: true });
  if (mostrar) return <Text style={[styles.notaPrivacidad, style]}>{NOTA_PRIVACIDAD_IA}</Text>;
  // Spec 152 (CA-4): la primera vez la nota sale entera (Spec 115); después queda tras un ícono de información,
  // así el texto sigue a mano sin ocupar la pantalla.
  return activa && decidido ? (
    <BotonInfo
      etiqueta="Más información sobre la privacidad de la IA"
      titulo="Privacidad de la IA"
      texto={NOTA_PRIVACIDAD_IA}
      style={styles.infoPrivacidad}
    />
  ) : null;
}

// `nota` solo llega en el caso «con clave pero sin datos» (Spec 117): ese conserva el aspecto apagado, el candado y
// el motivo debajo. Sin nota es el botón sin clave (Spec 167): secundario, destello y marca «IA».
function BotonSinClave({ texto, etiqueta, tamano, anchoCompleto, onPress, testID, nota, etiquetaCompleta }) {
  const ref = useRef(null);
  const dosLineas = useEscalaEfectiva() > 1.2;
  const conNota = Boolean(nota);
  // En la web, `aria-disabled` va directo al nodo: el Pressable de RNW 0.21 lo quitaría (INC-035, Spec 118).
  useLayoutEffect(() => {
    if (!ES_WEB) return;
    const nodo = ref.current;
    if (nodo && typeof nodo.setAttribute === 'function') {
      nodo.setAttribute('aria-disabled', 'true');
      if (typeof nodo.removeAttribute === 'function' && nodo.hasAttribute?.('disabled')) nodo.removeAttribute('disabled');
    }
  });
  return (
    <Pulsable
      ref={ref}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={etiquetaCompleta ?? etiquetaSinClave(etiqueta ?? texto)}
      aria-disabled
      onPress={onPress}
      contenedorStyle={anchoCompleto && styles.anchoCompleto}
      style={({ pressed }) =>
        conNota
          ? [styles.sinClave, { minHeight: ALTURAS[tamano] ?? ALTURAS.mediano }, pressed && styles.sinClavePulsado]
          : [
              styles.premium,
              { minHeight: ALTURAS[tamano] ?? ALTURAS.mediano, paddingHorizontal: PADDING_H[tamano] ?? PADDING_H.mediano },
              pressed && styles.premiumPulsado,
            ]
      }
    >
      {conNota ? (
        <>
          <View style={styles.fila}>
            <Feather name="lock" size={14} color={C.textMuted} />
            <Text style={styles.textoSinClave}>{texto}</Text>
          </View>
          <Text style={styles.notaSinClave}>{nota}</Text>
        </>
      ) : (
        <View style={styles.fila}>
          <DestelloIA tamano={16} color={C.accent} />
          <Text
            numberOfLines={dosLineas ? 2 : 1}
            style={[TEXTO_TAMANO[tamano] ?? TEXTO_TAMANO.mediano, styles.textoPremium, dosLineas && styles.textoCentrado]}
          >
            {texto}
          </Text>
          <Text testID="marca-ia" style={styles.marcaIA} {...ATRIBUTOS_OCULTO}>
            IA
          </Text>
        </View>
      )}
    </Pulsable>
  );
}

// Spec 291 (CA-4): la fila de IA. `apagada` (sin clave o sin datos) lleva `aria-disabled` sin quitar el foco, como
// `BotonSinClave` (INC-035, Spec 118); `ocupada` no responde y anuncia `aria-busy`.
function FilaIA({ titulo, detalle, etiqueta, icono, onPress, apagada = false, ocupada = false, deshabilitada = false, testID }) {
  const ref = useRef(null);
  const sinRespuesta = ocupada || deshabilitada;
  useLayoutEffect(() => {
    if (!ES_WEB) return;
    const nodo = ref.current;
    if (apagada && nodo && typeof nodo.setAttribute === 'function') {
      nodo.setAttribute('aria-disabled', 'true');
      if (typeof nodo.removeAttribute === 'function' && nodo.hasAttribute?.('disabled')) nodo.removeAttribute('disabled');
    } else if (!apagada && !sinRespuesta && typeof nodo?.removeAttribute === 'function') {
      // Mismo nodo al pasar de apagada a lista: React no sabe del atributo puesto a mano y no lo quitaría.
      nodo.removeAttribute('aria-disabled');
    }
  });
  return (
    <Pulsable
      ref={ref}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      aria-busy={ocupada}
      aria-disabled={apagada || sinRespuesta}
      // Sin `disabled={false}`: el Pressable pisaría el `aria-disabled` de la fila apagada.
      disabled={sinRespuesta || undefined}
      onPress={sinRespuesta ? undefined : onPress}
      style={({ pressed }) => [styles.filaIA, pressed && styles.filaIAPulsada]}
    >
      {icono ? (
        <Feather name={icono} size={20} color={apagada ? C.textMuted : C.textSecondary} />
      ) : (
        <DestelloIA tamano={16} color={apagada ? C.textMuted : C.accent} />
      )}
      <View style={styles.centroFilaIA}>
        <Text style={styles.tituloFilaIA} numberOfLines={2}>
          {titulo}
        </Text>
        {detalle ? <Text style={styles.detalleFilaIA}>{detalle}</Text> : null}
      </View>
      {icono ? <DestelloIA tamano={16} color={apagada ? C.textMuted : C.accent} /> : null}
      <Feather name="chevron-right" size={18} color={C.textMuted} />
    </Pulsable>
  );
}

export default function BotonIA({
  texto,
  onPress,
  // Si no se pasa, decide `useClaveIA`.
  disponible,
  // Sin saber aún si hay clave; si no se pasa, decide `useClaveIA`.
  cargando,
  ocupado = false,
  textoOcupado = 'Analizando…',
  deshabilitado = false,
  onIrAConfiguracion,
  // Nutrición (Spec 102) conserva su propio aviso con «Registrar a mano».
  onPressSinClave,
  // Spec 117: con clave, pero sin datos que mandar («Registra algo hoy…»).
  motivoNoDisponible,
  onPressNoDisponible,
  etiquetaAccesible,
  apartado,
  variante = 'primario',
  tamano = 'mediano',
  anchoCompleto = true,
  style,
  testID,
  // Spec 291 (CA-4): `'fila'` pinta una fila; `detalle` es su segunda línea cuando está lista.
  forma = 'boton',
  detalle,
  // Spec 302 (CA-9): segunda línea de la fila sin clave.
  detalleSinClave = DETALLE_FILA_SIN_CLAVE,
  // Spec 312 (CA-3): icono propio de la fila.
  icono,
}) {
  const esFila = forma === 'fila';
  const clave = useClaveIA();
  const hayClave = typeof disponible === 'boolean' ? disponible : clave.disponible;
  const esperando = typeof cargando === 'boolean' ? cargando : typeof disponible === 'boolean' ? false : clave.cargando;
  const enCursoRef = useRef(false);
  const [enCurso, setEnCurso] = useState(false);
  const montadoRef = useRef(true);
  useEffect(
    () => () => {
      montadoRef.current = false;
    },
    []
  );
  // Spec 117: con `motivoNoDisponible` la nota no se muestra, así que tampoco se gasta.
  const notaPrivacidad = useNotaPrivacidad(apartado, hayClave && !esperando && !motivoNoDisponible);

  if (esperando) {
    return (
      <View
        testID={testID ? `${testID}-reserva` : 'boton-ia-reserva'}
        style={[style, { minHeight: esFila ? TOKENS.touchTarget.minHeight : ALTURAS[tamano] ?? ALTURAS.mediano }]}
        aria-hidden
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      />
    );
  }

  if (!hayClave) {
    const alPulsarSinClave = () => {
      if (typeof onPressSinClave === 'function') onPressSinClave();
      else avisarSinClaveIA({ onIrAConfiguracion });
    };
    if (esFila) {
      return (
        <View style={style}>
          <FilaIA
            icono={icono}
            titulo={texto}
            detalle={detalleSinClave}
            etiqueta={etiquetaSinClave(etiquetaAccesible ?? texto)}
            apagada
            onPress={alPulsarSinClave}
            testID={testID}
          />
        </View>
      );
    }
    return (
      <View style={style}>
        <BotonSinClave
          texto={texto}
          etiqueta={etiquetaAccesible}
          tamano={tamano}
          anchoCompleto={anchoCompleto}
          onPress={alPulsarSinClave}
          testID={testID}
        />
      </View>
    );
  }

  if (motivoNoDisponible) {
    const motivo = String(motivoNoDisponible).trim().replace(/[.]+$/, '');
    const base = String(etiquetaAccesible ?? texto ?? '').trim().replace(/[.:]+$/, '');
    const alPulsarNoDisponible = () => {
      if (typeof onPressNoDisponible === 'function') onPressNoDisponible();
      else mostrarAlerta(texto, `${motivo}.`, [{ text: 'Entendido', style: 'cancel' }]);
    };
    if (esFila) {
      return (
        <View style={style}>
          <FilaIA
            icono={icono}
            titulo={texto}
            detalle={motivo}
            etiqueta={`${base}. No disponible: ${motivo}.`}
            apagada
            onPress={alPulsarNoDisponible}
            testID={testID}
          />
        </View>
      );
    }
    return (
      <View style={style}>
        <BotonSinClave
          texto={texto}
          nota={motivo}
          etiquetaCompleta={`${base}. No disponible: ${motivo}.`}
          tamano={tamano}
          anchoCompleto={anchoCompleto}
          onPress={alPulsarNoDisponible}
          testID={testID}
        />
      </View>
    );
  }

  const trabajando = ocupado || enCurso;
  const alPulsar = async () => {
    if (enCursoRef.current || ocupado || deshabilitado) return;
    enCursoRef.current = true;
    setEnCurso(true);
    try {
      await onPress?.();
    } finally {
      enCursoRef.current = false;
      if (montadoRef.current) setEnCurso(false);
    }
  };

  if (esFila) {
    return (
      <View style={style}>
        <FilaIA
          icono={icono}
          titulo={texto}
          detalle={trabajando ? textoOcupado : detalle}
          etiqueta={trabajando ? textoOcupado : etiquetaAccesible ?? texto}
          ocupada={trabajando}
          deshabilitada={deshabilitado}
          onPress={alPulsar}
          testID={testID}
        />
        {notaPrivacidad ? <Text style={styles.notaPrivacidad}>{NOTA_PRIVACIDAD_IA}</Text> : null}
      </View>
    );
  }

  return (
    <View style={style}>
      <Boton
        variante={variante}
        tamano={tamano}
        anchoCompleto={anchoCompleto}
        iconoNodo={<DestelloIA />}
        texto={trabajando ? textoOcupado : texto}
        etiqueta={trabajando ? textoOcupado : etiquetaAccesible ?? texto}
        deshabilitado={trabajando || deshabilitado}
        onPress={alPulsar}
      />
      {notaPrivacidad ? <Text style={styles.notaPrivacidad}>{NOTA_PRIVACIDAD_IA}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  anchoCompleto: { alignSelf: 'stretch' },
  sinClave: {
    borderRadius: TOKENS.radii.md,
    borderWidth: TOKENS.borders.width,
    borderColor: C.borderStrong,
    borderStyle: 'dashed',
    backgroundColor: C.accentDisabled,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: TOKENS.spacing.md,
    paddingVertical: TOKENS.spacing.xs,
  },
  sinClavePulsado: { backgroundColor: C.surfaceInteractive },
  // Spec 167 (CA-1): sin clave, la variante secundaria de `Boton` (mismo fondo, borde, radio y alto).
  premium: {
    borderRadius: TOKENS.radii.md,
    borderWidth: TOKENS.borders.width,
    // Spec 286: como el Boton secundario, sin borde visible.
    borderColor: C.surfaceInteractive,
    backgroundColor: C.surfaceInteractive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  premiumPulsado: { backgroundColor: C.borderDefault, borderColor: C.borderDefault },
  textoPremium: { color: C.textPrimary, flexShrink: 1 },
  textoCentrado: { textAlign: 'center' },
  marcaIA: { ...T.caption, color: C.accent },
  fila: { flexDirection: 'row', alignItems: 'center', gap: TOKENS.spacing.sm, maxWidth: '100%' },
  textoSinClave: { ...T.callout, fontWeight: '600', color: C.textMuted, flexShrink: 1, textAlign: 'center' },
  notaSinClave: { ...T.caption, color: C.textMuted, textAlign: 'center' },
  notaPrivacidad: { ...T.caption, color: C.textMuted, marginTop: TOKENS.spacing.xs },
  infoPrivacidad: { alignSelf: 'flex-end' },
  filaIA: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.sm,
    minHeight: TOKENS.touchTarget.minHeight,
    paddingVertical: TOKENS.spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.borderDefault,
  },
  filaIAPulsada: { backgroundColor: C.surfaceInteractive },
  centroFilaIA: { flex: 1, minWidth: 0 },
  tituloFilaIA: { ...T.body, color: C.textPrimary },
  detalleFilaIA: { ...T.callout, color: C.textSecondary },
});
