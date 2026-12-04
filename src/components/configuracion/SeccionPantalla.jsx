/**
 * Sección «Pantalla» de Configuración (Spec 103, RF-1 a RF-3): tamaño de texto y «Quitar animaciones».
 * Los dos valores viven en `utils/estadoPantalla` y se aplican en vivo a toda la app.
 * Spec 145: «Pestañas visibles», un interruptor por pestaña de la barra (Inicio siempre se ve).
 */
import React, { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Chip, InterruptorFila, Text } from '../base';
import { TOKENS } from '../../theme/tokens';
import { useQuitarAnimaciones, useTamanoTexto } from '../../utils/estadoPantalla';
import { usePreferenciaMovimiento } from '../../utils/movimiento';
import { guardarQuitarAnimaciones, guardarTamanoTexto } from '../../services/preferenciasPantalla';
import { guardarPestanasOcultas } from '../../services/preferenciaPestanas';
import { usePestanasOcultas } from '../../utils/usePestanasOcultas';
import { anunciar } from '../../utils/accesibilidad';
import { mostrarAlerta } from '../../utils/alertUtils';
import { reloadAppAsync } from 'expo';
import { guardarTema, leerPreferenciaTema } from '../../services/preferenciaTema';

const C = TOKENS.colors;

export const OPCIONES_TAMANO_TEXTO = [
  { valor: 'normal', etiqueta: 'Normal' },
  { valor: 'grande', etiqueta: 'Grande' },
  { valor: 'muy_grande', etiqueta: 'Más grande' },
];

export const TEXTO_EJEMPLO = 'Así se verá el texto.';
export const DESCRIPCION_QUITAR_ANIMACIONES = 'Sin deslizamientos ni efectos al abrir, guardar o cambiar de pantalla.';
export const textoSistemaReduce = (esWeb = Platform.OS === 'web') =>
  `${esWeb ? 'Tu navegador' : 'Tu teléfono'} ya pide menos movimiento, así que las animaciones están quitadas.`;

// Spec 145: pestañas que se pueden ocultar, en el orden de la barra.
export const PESTANAS_CONFIGURABLES = [
  { id: 'tracker', etiqueta: 'Entrenos', icono: 'activity' },
  { id: 'nutricion', etiqueta: 'Nutrición', icono: 'pie-chart' },
  { id: 'fisico', etiqueta: 'Físico', icono: 'camera' },
  { id: 'estudio', etiqueta: 'Estudio', icono: 'book-open' },
];
export const NOTA_PESTANAS =
  'Ocultar una pestaña no borra nada. Sus datos siguen guardados y puedes volver a mostrarla aquí.';

// Spec 252: «Tema»; por defecto sigue al sistema.
export const OPCIONES_TEMA = [
  { valor: 'sistema', etiqueta: 'Como el sistema' },
  { valor: 'oscuro', etiqueta: 'Oscuro' },
  { valor: 'claro', etiqueta: 'Claro' },
];
export const NOTA_TEMA = 'La app se vuelve a abrir para aplicar el tema.';
// Spec 307 (CA-3): en Expo Go la recarga no siempre ocurre; si a los 2 s sigue aquí, se dice cómo verlo.
export const AVISO_TEMA_SIN_RECARGA = 'Cierra y vuelve a abrir IXN para ver el tema nuevo.';
export const ESPERA_RECARGA_TEMA_MS = 2000;

export default function SeccionPantalla() {
  // Spec 303 (CA-7): sin preferencia guardada, «Como el sistema» se ve marcada desde el principio.
  const [tema, setTema] = useState('sistema');
  const cargado = useRef(false);
  useEffect(() => {
    let activo = true;
    leerPreferenciaTema().then((valor) => {
      cargado.current = true;
      if (activo) setTema(valor);
    });
    return () => {
      activo = false;
    };
  }, []);
  // Spec 252 (CA-5): guarda y reabre la app, porque los estilos se crean al cargar cada pantalla.
  const cambiando = useRef(false);
  const [sinRecarga, setSinRecarga] = useState(false);
  const temporizadorRecarga = useRef(null);
  useEffect(() => () => clearTimeout(temporizadorRecarga.current), []);
  const cambiarTema = async (valor) => {
    if ((cargado.current && valor === tema) || cambiando.current) return;
    cambiando.current = true;
    try {
      await guardarTema(valor);
    } catch {
      cambiando.current = false;
      mostrarAlerta('Error', 'No se pudo cambiar el tema. Inténtalo de nuevo.');
      return;
    }
    setTema(valor);
    // Spec 307 (CA-3): si la app no se recarga en 2 s, aviso visible (se limpia al desmontar).
    clearTimeout(temporizadorRecarga.current);
    temporizadorRecarga.current = setTimeout(() => {
      cambiando.current = false;
      setSinRecarga(true);
    }, ESPERA_RECARGA_TEMA_MS);
    try {
      await reloadAppAsync('Tema cambiado');
    } catch {
      clearTimeout(temporizadorRecarga.current);
      cambiando.current = false;
      mostrarAlerta('Tema guardado', 'Se verá la próxima vez que abras IXN.');
    }
  };

  const tamano = useTamanoTexto();
  const quitarAnimaciones = useQuitarAnimaciones();
  const { reducirSistema } = usePreferenciaMovimiento();
  const pestanasOcultas = usePestanasOcultas();

  // Spec 145: guarda la lista nueva (inmutable) y anuncia el cambio; si falla, queda en esta sesión y se avisa.
  const cambiarPestana = async (pestana, visible) => {
    const nuevas = visible
      ? pestanasOcultas.filter((id) => id !== pestana.id)
      : [...pestanasOcultas, pestana.id];
    try {
      await guardarPestanasOcultas(nuevas);
      anunciar(`${pestana.etiqueta} ${visible ? 'visible' : 'oculta'}`);
    } catch {
      mostrarAlerta('Error', 'No se pudo guardar este ajuste. Se usará solo en esta sesión.');
    }
  };

  return (
    <View style={styles.tarjeta}>
      <Text style={styles.titulo}>Tema</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel="Tema" style={styles.chips}>
        {OPCIONES_TEMA.map((o) => (
          <Chip key={o.valor} etiqueta={o.etiqueta} seleccionado={tema === o.valor} onPress={() => cambiarTema(o.valor)} />
        ))}
      </View>
      <Text style={styles.nota}>{NOTA_TEMA}</Text>
      {sinRecarga ? (
        <Text style={styles.avisoTema} role="alert" accessibilityLiveRegion="polite">
          {AVISO_TEMA_SIN_RECARGA}
        </Text>
      ) : null}

      <Text style={[styles.titulo, styles.tituloTamano]}>Tamaño de texto</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel="Tamaño de texto" style={styles.chips}>
        {OPCIONES_TAMANO_TEXTO.map((o) => (
          <Chip
            key={o.valor}
            etiqueta={o.etiqueta}
            seleccionado={tamano === o.valor}
            onPress={() => guardarTamanoTexto(o.valor)}
          />
        ))}
      </View>
      <Text style={styles.ejemplo}>{TEXTO_EJEMPLO}</Text>

      {/* Spec 105c: toda la fila es el interruptor (una sola parada de Tab en la web). */}
      <InterruptorFila
        icono="wind"
        titulo="Quitar animaciones"
        descripcion={DESCRIPCION_QUITAR_ANIMACIONES}
        valor={quitarAnimaciones}
        onCambiar={(valor) => guardarQuitarAnimaciones(valor)}
        style={styles.filaAnimaciones}
      />
      {reducirSistema ? <Text style={styles.nota}>{textoSistemaReduce()}</Text> : null}

      {/* Spec 145: «Pestañas visibles». */}
      <View style={styles.bloquePestanas}>
        <Text style={styles.titulo} accessibilityRole="header" aria-level={3}>
          Pestañas visibles
        </Text>
        {PESTANAS_CONFIGURABLES.map((p) => (
          <InterruptorFila
            key={p.id}
            icono={p.icono}
            titulo={p.etiqueta}
            valor={!pestanasOcultas.includes(p.id)}
            onCambiar={(visible) => cambiarPestana(p, visible)}
            style={styles.filaPestana}
          />
        ))}
        <Text style={styles.nota}>{NOTA_PESTANAS}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    paddingBottom: TOKENS.spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.borderSubtle,
    marginBottom: 20,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: TOKENS.spacing.sm, marginTop: TOKENS.spacing.sm },
  ejemplo: { ...TOKENS.typography.body, color: C.textSecondary, marginTop: TOKENS.spacing.ms },
  filaAnimaciones: {
    marginTop: TOKENS.spacing.md,
    paddingTop: TOKENS.spacing.md,
    borderTopWidth: TOKENS.borders.width,
    borderTopColor: C.borderSubtle,
  },
  bloquePestanas: {
    marginTop: TOKENS.spacing.md,
    paddingTop: TOKENS.spacing.md,
    borderTopWidth: TOKENS.borders.width,
    borderTopColor: C.borderSubtle,
  },
  filaPestana: { marginTop: TOKENS.spacing.sm },
  tituloTamano: { marginTop: TOKENS.spacing.md },
  titulo: { color: C.textPrimary, fontSize: TOKENS.fontSize.md, fontWeight: '600' },
  nota: { color: C.textMuted, fontSize: TOKENS.fontSize.xs, marginTop: TOKENS.spacing.sm },
  avisoTema: { color: C.textPrimary, fontSize: TOKENS.fontSize.xs, fontWeight: '600', marginTop: TOKENS.spacing.sm },
});
