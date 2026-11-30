/**
 * «Qué cuenta en tu día» de Configuración (Spec 123, RF-1 y RF-4).
 * - Una casilla por área (rol `checkbox` + `aria-checked`). Hay que dejar al menos una: la última marcada
 *   no se desmarca, sigue enfocable (sin `disabled`) y muestra la nota en una región viva.
 * - Atajos «Solo cuidar mi salud» (comida, agua, ánimo y sueño) y «Todas las áreas».
 * - «La meta cuenta días con»: Entreno (si está marcado), Estudio (si está marcado) o Cualquier área.
 *   Si el área elegida se desmarca, la meta cuenta cualquier área mientras tanto (se avisa aquí) y vuelve sola
 *   al marcarla otra vez: la cuenta efectiva se deriva y no se guarda.
 * Desmarcar un área no borra nada: sus datos siguen en su pestaña.
 */
import React, { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Boton, Chip, Pulsable, Text } from '../base';
import { TOKENS } from '../../theme/tokens';
import { AREAS_SALUD, TODAS_LAS_AREAS, guardarAreas } from '../../services/preferenciaAreas';
import {
  cargarMetaCuenta,
  guardarMetaSemanalCuenta,
  suscribirMetaCuenta,
} from '../../services/preferenciaMetaSemanal';
import { useAreasActivas } from '../../utils/useAreasActivas';
import { metaCuentaEfectiva } from '../../utils/motivacionEntrenos';
import { ETIQUETAS_CUENTA_META, avisoCuentaDesmarcada } from '../../utils/textosMetaSemanal';
import { mostrarAlerta } from '../../utils/alertUtils';

const C = TOKENS.colors;
const ES_WEB = Platform.OS === 'web';

export const NOTA_MINIMO_AREAS = 'Deja al menos un área.';
export const AREAS_CONFIGURACION = Object.freeze([
  { clave: 'entreno', etiqueta: 'Entreno o descanso', icono: 'activity' },
  { clave: 'comida', etiqueta: 'Comida', icono: 'pie-chart' },
  { clave: 'agua', etiqueta: 'Agua', icono: 'droplet' },
  { clave: 'estudio', etiqueta: 'Estudio', icono: 'book-open' },
  { clave: 'animo', etiqueta: 'Ánimo', icono: 'smile' },
  { clave: 'sueno', etiqueta: 'Sueño', icono: 'moon' },
]);

// Nativo: `accessibilityRole` (Android solo admite su lista); web: `role` como prop (INC-035/039/040).
const ROL_CASILLA = ES_WEB ? { role: 'checkbox' } : { accessibilityRole: 'checkbox' };

const iguales = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

function useCuentaGuardada() {
  const [cuenta, setCuenta] = useState(null);
  useEffect(() => {
    let vigente = true;
    let avisada = false;
    const baja = suscribirMetaCuenta((nueva) => {
      avisada = true;
      if (vigente) setCuenta(nueva);
    });
    cargarMetaCuenta().then((valor) => {
      if (vigente && !avisada) setCuenta(valor);
    });
    return () => {
      vigente = false;
      baja();
    };
  }, []);
  return cuenta;
}

const avisarError = () =>
  mostrarAlerta('Error', 'No se pudo guardar este ajuste. Se usará solo en esta sesión.');

export default function SeccionAreasDia() {
  // Hasta que carguen las guardadas, `areas` son las seis por defecto: no se guarda nada sobre ellas.
  const { areas, cargado } = useAreasActivas();
  const cuentaGuardada = useCuentaGuardada();
  const [notaMinimo, setNotaMinimo] = useState(0);

  const aplicar = (lista) => {
    if (!cargado) return;
    setNotaMinimo(0);
    guardarAreas(lista).catch(avisarError);
  };

  const alternar = (clave) => {
    if (!cargado) return;
    if (areas.includes(clave)) {
      if (areas.length === 1) {
        // La casilla no cambia; la nota se repite con cada intento (la `key` cambia).
        setNotaMinimo((n) => n + 1);
        return;
      }
      aplicar(areas.filter((a) => a !== clave));
      return;
    }
    aplicar([...areas, clave]);
  };

  const alPulsarTecla = (e, clave) => {
    if (e?.key !== ' ' && e?.key !== 'Spacebar') return;
    e.preventDefault?.();
    // Mantener Espacio pulsado no alterna la casilla una y otra vez.
    if (e?.repeat) return;
    alternar(clave);
  };

  const elegirCuenta = (cuenta) => {
    guardarMetaSemanalCuenta(cuenta).catch(avisarError);
  };

  const cuentaEfectiva = cuentaGuardada === null ? null : metaCuentaEfectiva(cuentaGuardada, areas);
  const opcionesCuenta = ['entreno', 'estudio', 'cualquiera'].filter((c) => c === 'cualquiera' || areas.includes(c));
  const desmarcada = cuentaGuardada !== null && cuentaEfectiva !== cuentaGuardada;

  return (
    <View style={styles.tarjeta} testID="seccion-areas-dia">
      <Text style={styles.descripcion}>
        Elige qué áreas cuentan en Inicio, en el mapa y en la meta. Tus datos no se borran: siguen en su pestaña.
      </Text>

      <View style={styles.lista}>
        {AREAS_CONFIGURACION.map((a) => {
          const marcada = areas.includes(a.clave);
          return (
            <Pulsable
              key={a.clave}
              {...ROL_CASILLA}
              aria-checked={marcada}
              accessibilityLabel={a.etiqueta}
              onPress={() => alternar(a.clave)}
              // En RNW el Pressable solo responde a Enter con rol checkbox: Espacio (la tecla de una casilla) va aquí.
              onKeyDown={ES_WEB ? (e) => alPulsarTecla(e, a.clave) : undefined}
              style={styles.fila}
              testID={`casilla-area-${a.clave}`}
            >
              <View style={[styles.casilla, marcada && styles.casillaMarcada]}>
                {marcada ? <Feather name="check" size={14} color={C.canvas} /> : null}
              </View>
              <Feather name={a.icono} size={16} color={C.textSecondary} />
              <Text style={styles.textoFila}>{a.etiqueta}</Text>
            </Pulsable>
          );
        })}
      </View>

      <View aria-live="polite" style={styles.regionNota}>
        {notaMinimo > 0 ? (
          <Text key={`nota-${notaMinimo}`} style={styles.nota} testID="nota-minimo-areas">
            {NOTA_MINIMO_AREAS}
          </Text>
        ) : null}
      </View>

      <View style={styles.atajos}>
        <Boton
          variante="secundario"
          icono="heart"
          texto="Solo cuidar mi salud"
          etiqueta="Solo cuidar mi salud: comida, agua, ánimo y sueño"
          onPress={() => {
            if (!iguales(areas, AREAS_SALUD)) aplicar([...AREAS_SALUD]);
          }}
          anchoCompleto
        />
        <Boton
          variante="secundario"
          icono="grid"
          texto="Todas las áreas"
          onPress={() => {
            if (!iguales(areas, TODAS_LAS_AREAS)) aplicar([...TODAS_LAS_AREAS]);
          }}
          anchoCompleto
        />
      </View>

      <Text style={styles.subtitulo}>La meta cuenta días con</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel="La meta cuenta días con" style={styles.chips}>
        {opcionesCuenta.map((c) => (
          <Chip
            key={c}
            etiqueta={ETIQUETAS_CUENTA_META[c]}
            seleccionado={cuentaEfectiva === c}
            onPress={() => elegirCuenta(c)}
          />
        ))}
      </View>
      <View aria-live="polite">
        {desmarcada ? (
          <Text style={styles.nota} testID="aviso-cuenta-meta">
            {avisoCuentaDesmarcada(cuentaGuardada)}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    backgroundColor: C.surfaceElevated,
    borderWidth: 1,
    borderColor: C.borderDefault,
    borderRadius: TOKENS.radii.md,
    padding: TOKENS.spacing.md,
    marginBottom: 20,
  },
  descripcion: { ...TOKENS.typography.caption, color: C.textSecondary },
  lista: { marginTop: TOKENS.spacing.sm },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.ms,
    minHeight: TOKENS.touchTarget.minSize,
    paddingVertical: TOKENS.spacing.xs,
  },
  casilla: {
    width: 22,
    height: 22,
    borderRadius: TOKENS.radii.sm,
    borderWidth: 2,
    borderColor: C.borderControl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  casillaMarcada: { backgroundColor: C.accentWhite, borderColor: C.accentWhite },
  textoFila: { ...TOKENS.typography.body, color: C.textPrimary, flexShrink: 1 },
  regionNota: { minHeight: 0 },
  nota: { ...TOKENS.typography.caption, color: C.textSecondary, marginTop: TOKENS.spacing.xs },
  atajos: { gap: TOKENS.spacing.sm, marginTop: TOKENS.spacing.md },
  subtitulo: { color: C.textPrimary, fontSize: 14, fontWeight: '600', marginTop: TOKENS.spacing.lg },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: TOKENS.spacing.sm, marginTop: TOKENS.spacing.sm },
});
