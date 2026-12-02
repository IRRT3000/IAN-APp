/**
 * Recordatorios por hábito en Configuración (Spec 118). Debajo del recordatorio diario.
 * - Nativo: una fila por hábito (toda la fila es el interruptor, Spec 105c) y, encendido, la hora (pasos de 15 min,
 *   6:00–23:45; el agua admite hasta 3) y los días de la semana.
 * - Web (RF-6): la sección se ve con la nota y filas con `aria-disabled` que se pueden enfocar (rol `switch` en un
 *   `View`, que RNW no pinta como `<button>`, así no recibe el atributo `disabled`; INC-035). No se llama a
 *   expo-notifications.
 * - Spec 143: en la web con avisos del navegador, la misma interfaz que el teléfono y la nota de que solo avisa con
 *   la pestaña abierta; sin ellos, la vista de la 118.
 */
import React, { useEffect, useRef, useState } from 'react';
import { AppState, Linking, Platform, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Chip, InterruptorFila, Pulsable, Text } from '../base';
import { TOKENS } from '../../theme/tokens';
import { mostrarAlerta } from '../../utils/alertUtils';
import { anunciar } from '../../utils/accesibilidad';
import { alPulsarEspacio } from '../../utils/teclaEspacio';
import { DIAS_SEMANA_CORTO } from '../../utils/dateUtilsLocal';
import {
  cargarConfigHabitos,
  guardarConfigHabito,
  pedirPermisoNotificaciones,
  permisoConcedido,
} from '../../services/recordatorios';
import {
  HABITOS,
  HORA_HABITO_MAX,
  HORA_HABITO_MIN,
  textoHoraHabito,
} from '../../utils/recordatoriosHabito';
import { TEXTO_SIN_PERMISO } from './SeccionRecordatorios';
import { NOTA_AVISOS_WEB, avisosWebDisponibles } from '../../services/notificacionesWeb';

export const NOTA_WEB = 'Los recordatorios funcionan en la app del teléfono.';

const C = TOKENS.colors;
// Orden de la pantalla (lunes primero) en la convención de `getDay()` (0 = domingo).
const ORDEN_DIAS = [1, 2, 3, 4, 5, 6, 0];
const NOMBRES_DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MIN_TOTAL = HORA_HABITO_MIN * 60;
const MAX_TOTAL = HORA_HABITO_MAX * 60 + 45;

const lista = (partes) => (partes.length < 2 ? partes.join('') : `${partes.slice(0, -1).join(', ')} y ${partes[partes.length - 1]}`);
const mayuscula = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t);

export function textoDias(dias) {
  const orden = ORDEN_DIAS.filter((d) => dias.includes(d));
  if (orden.length === 7) return 'Todos los días';
  if (orden.length === 5 && [1, 2, 3, 4, 5].every((d) => orden.includes(d))) return 'De lunes a viernes';
  return mayuscula(lista(orden.map((d) => NOMBRES_DIAS[d])));
}

const textoHoras = (horas) => lista(horas.map(textoHoraHabito));
const aMinutos = ({ h, m }) => h * 60 + m;
const deMinutos = (t) => ({ h: Math.floor(t / 60), m: t % 60 });
const moverHora = (hora, delta) => deMinutos(Math.min(MAX_TOTAL, Math.max(MIN_TOTAL, aMinutos(hora) + delta)));

/** Una hora libre para «Añadir hora»: 3 h después de la última, o la primera libre. */
const horaNueva = (horas) => {
  const ocupadas = new Set(horas.map(aMinutos));
  const ultima = Math.max(...horas.map(aMinutos));
  for (const t of [ultima + 180, ultima + 60, ultima + 15]) if (t <= MAX_TOTAL && !ocupadas.has(t)) return deMinutos(t);
  for (let t = MIN_TOTAL; t <= MAX_TOTAL; t += 15) if (!ocupadas.has(t)) return deMinutos(t);
  return null;
};

function BotonPaso({ texto, etiqueta, deshabilitado, onPress }) {
  return (
    <Pulsable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      aria-disabled={deshabilitado || undefined}
      disabled={deshabilitado}
      haptico="ligero"
      onPress={onPress}
      style={[styles.botonPaso, deshabilitado && styles.apagado]}
    >
      <Text style={styles.textoPaso}>{texto}</Text>
    </Pulsable>
  );
}

function FilaHora({ habito, hora, puedeQuitar, onCambiar, onQuitar }) {
  const t = textoHoraHabito(hora);
  const minimo = aMinutos(hora) <= MIN_TOTAL;
  const maximo = aMinutos(hora) >= MAX_TOTAL;
  return (
    <View style={styles.bloqueHora}>
      <View style={styles.filaTitulo}>
        <Text style={styles.hora} accessibilityLabel={`Hora de ${habito.etiqueta}: ${t}`}>
          {t}
        </Text>
        {puedeQuitar ? (
          <Pulsable accessibilityRole="button" accessibilityLabel={`Quitar la hora ${t}`} onPress={onQuitar} style={styles.botonTexto}>
            <Text style={styles.textoBoton}>Quitar</Text>
          </Pulsable>
        ) : null}
      </View>
      <View style={styles.filaPasos}>
        <BotonPaso texto="−1 h" etiqueta={`Una hora antes, ${t}`} deshabilitado={minimo} onPress={() => onCambiar(-60)} />
        <BotonPaso texto="+1 h" etiqueta={`Una hora después, ${t}`} deshabilitado={maximo} onPress={() => onCambiar(60)} />
        <BotonPaso texto="−15 min" etiqueta={`15 minutos antes, ${t}`} deshabilitado={minimo} onPress={() => onCambiar(-15)} />
        <BotonPaso texto="+15 min" etiqueta={`15 minutos después, ${t}`} deshabilitado={maximo} onPress={() => onCambiar(15)} />
      </View>
    </View>
  );
}

// Los cambios se calculan dentro de la cola del servicio sobre lo último guardado (no sobre el `conf` de este
// render): dos toques rápidos en «+15 min» o en un día cuentan los dos.
function DetalleHabito({ habito, conf, onGuardar }) {
  const cambiarHora = (i, delta) => {
    let mensaje = null;
    onGuardar(
      (actual) => {
        const previa = actual.horas[i];
        if (!previa) return {};
        const nueva = moverHora(previa, delta);
        if (actual.horas.some((x, j) => j !== i && aMinutos(x) === aMinutos(nueva))) {
          mensaje = `Ya hay un aviso a las ${textoHoraHabito(nueva)}`;
          return {};
        }
        mensaje = `${habito.etiqueta} a las ${textoHoraHabito(nueva)}`;
        return { horas: actual.horas.map((x, j) => (j === i ? nueva : x)) };
      },
      () => mensaje
    );
  };
  const alternarDia = (d) => {
    let mensaje = null;
    onGuardar(
      (actual) => {
        const marcado = actual.dias.includes(d);
        if (marcado && actual.dias.length === 1) {
          mensaje = 'Deja al menos un día';
          return {};
        }
        mensaje = `${mayuscula(NOMBRES_DIAS[d])} ${marcado ? 'quitado' : 'añadido'}`;
        return { dias: marcado ? actual.dias.filter((x) => x !== d) : [...actual.dias, d] };
      },
      () => mensaje
    );
  };
  const nueva = conf.horas.length < habito.horasMax ? horaNueva(conf.horas) : null;
  return (
    <View style={styles.detalle}>
      {conf.horas.map((hora, i) => (
        <FilaHora
          key={`${hora.h}-${hora.m}-${i}`}
          habito={habito}
          hora={hora}
          puedeQuitar={conf.horas.length > 1}
          onCambiar={(delta) => cambiarHora(i, delta)}
          onQuitar={() =>
            onGuardar(
              (actual) =>
                actual.horas.length > 1 ? { horas: actual.horas.filter((x) => aMinutos(x) !== aMinutos(hora)) } : {},
              `Hora ${textoHoraHabito(hora)} quitada`
            )
          }
        />
      ))}
      {nueva ? (
        <Pulsable
          accessibilityRole="button"
          accessibilityLabel={`Añadir hora, hasta ${habito.horasMax}`}
          onPress={() => {
            let anadida = null;
            onGuardar(
              (actual) => {
                anadida = actual.horas.length < habito.horasMax ? horaNueva(actual.horas) : null;
                return anadida ? { horas: [...actual.horas, anadida] } : {};
              },
              () => (anadida ? `Hora ${textoHoraHabito(anadida)} añadida` : null)
            );
          }}
          style={styles.botonAnadir}
        >
          <Feather name="plus" size={16} color={C.textPrimary} />
          <Text style={styles.textoBoton}>Añadir hora</Text>
        </Pulsable>
      ) : null}
      <View role="group" aria-label={`Días de ${habito.etiqueta}`} style={styles.filaDias}>
        {ORDEN_DIAS.map((d, i) => (
          <Chip
            key={d}
            rol="checkbox"
            etiqueta={DIAS_SEMANA_CORTO[i]}
            etiquetaAccesible={mayuscula(NOMBRES_DIAS[d])}
            seleccionado={conf.dias.includes(d)}
            onPress={() => alternarDia(d)}
            onKeyDown={alPulsarEspacio(() => alternarDia(d))}
            style={styles.chipDia}
          />
        ))}
      </View>
    </View>
  );
}

function FilaWeb({ habito }) {
  // Un `View` y no `Pulsable`: el Pressable de RNW pisa `aria-disabled` con su prop `disabled`, y con `disabled`
  // dejaría de responder. Así la fila se enfoca (Tab), se anuncia desactivada y Enter, Espacio o un clic dan la nota.
  const mostrarNota = () => mostrarAlerta('Recordatorios', NOTA_WEB);
  return (
    <View
      role="switch"
      aria-checked={false}
      aria-disabled
      accessibilityLabel={`${habito.etiqueta}. Apagado`}
      focusable
      tabIndex={0}
      onClick={mostrarNota}
      onKeyDown={(e) => {
        if (e?.key === 'Enter' || e?.key === ' ') {
          e.preventDefault?.();
          mostrarNota();
        }
      }}
      style={styles.filaWeb}
    >
      <Feather name={habito.icono} size={16} color={C.textMuted} />
      <Text style={[styles.titulo, styles.textoApagado]}>{habito.etiqueta}</Text>
      <Text style={styles.descripcion}>Apagado</Text>
    </View>
  );
}

export default function SeccionRecordatoriosHabito({ onCambio, version = 0 }) {
  const [config, setConfig] = useState(null);
  const [permiso, setPermiso] = useState(false);
  const [abierto, setAbierto] = useState(null);
  const ocupadoRef = useRef(false);
  // Spec 143: la vista desactivada solo en la web sin avisos del navegador.
  const esWeb = Platform.OS === 'web' && !avisosWebDisponibles();
  const webConAvisos = Platform.OS === 'web' && !esWeb;

  useEffect(() => {
    if (esWeb) return undefined;
    let vigente = true;
    const leer = () =>
      Promise.all([cargarConfigHabitos(), permisoConcedido()]).then(([c, ok]) => {
        if (!vigente) return;
        setConfig(c);
        setPermiso(ok);
      });
    leer();
    const sub = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') leer();
    });
    return () => {
      vigente = false;
      sub?.remove?.();
    };
  }, [version, esWeb]);

  if (esWeb) {
    return (
      <View style={styles.tarjeta}>
        <Text style={styles.titulo}>Por hábito</Text>
        <Text style={styles.nota}>{NOTA_WEB}</Text>
        {HABITOS.map((h) => (
          <FilaWeb key={h.id} habito={h} />
        ))}
      </View>
    );
  }
  if (!config) return null;

  const guardar = async (id, cambios, mensaje) => {
    try {
      const nueva = await guardarConfigHabito(id, cambios);
      setConfig(nueva);
      const texto = typeof mensaje === 'function' ? mensaje(nueva) : mensaje;
      if (texto) anunciar(texto);
      onCambio?.();
      return nueva;
    } catch {
      mostrarAlerta('No se pudo guardar', 'Vuelve a intentarlo.');
      return null;
    }
  };

  const pedirYEncender = async (habito) => {
    if (ocupadoRef.current) return;
    ocupadoRef.current = true;
    try {
      const ok = await pedirPermisoNotificaciones();
      if (!ok) {
        setPermiso(false);
        if (webConAvisos) {
          mostrarAlerta('Sin permiso para avisos', 'Puedes permitir los avisos de IXN en los ajustes del navegador.');
          return;
        }
        mostrarAlerta('Sin permiso para avisos', 'Puedes activar las notificaciones de IXN en los ajustes del teléfono.', [
          { text: 'Ahora no', style: 'cancel' },
          { text: 'Abrir ajustes', onPress: () => Linking.openSettings().catch(() => {}) },
        ]);
        return;
      }
      setPermiso(true);
      const nueva = await guardar(habito.id, { activo: true }, null);
      if (nueva) {
        setAbierto(habito.id);
        anunciar(`${habito.etiqueta} activado a las ${textoHoras(nueva[habito.id].horas)}`);
      }
    } finally {
      ocupadoRef.current = false;
    }
  };

  const alternar = async (habito, valor) => {
    if (!valor) {
      await guardar(habito.id, { activo: false }, `${habito.etiqueta} desactivado`);
      if (abierto === habito.id) setAbierto(null);
      return;
    }
    // Permiso retirado con el hábito guardado como activo: la fila se ve apagada y tocarla lo deja apagado de
    // verdad (no vuelve a pedir el permiso).
    if (config[habito.id]?.activo && !permiso) {
      await guardar(habito.id, { activo: false }, `${habito.etiqueta} desactivado`);
      return;
    }
    if (permiso) {
      await pedirYEncender(habito);
      return;
    }
    // RF-5: explicación previa antes del diálogo del sistema.
    mostrarAlerta(
      'Avisos de tus hábitos',
      'Para recordarte tus hábitos, IXN necesita permiso para enviarte avisos. Solo avisa a la hora que elijas y nunca si ya lo registraste.',
      [
        { text: 'Ahora no', style: 'cancel' },
        { text: 'Continuar', onPress: () => pedirYEncender(habito) },
      ]
    );
  };

  return (
    <View style={styles.tarjeta}>
      <Text style={styles.titulo}>Por hábito</Text>
      <Text style={styles.nota}>Un aviso a la hora que elijas, solo si ese día aún no lo registraste.</Text>
      {webConAvisos ? <Text style={styles.nota}>{NOTA_AVISOS_WEB}</Text> : null}
      {HABITOS.map((habito) => {
        const conf = config[habito.id];
        const encendido = conf.activo && permiso;
        const descripcion = conf.activo && !permiso
          ? TEXTO_SIN_PERMISO
          : conf.activo
            ? `${textoHoras(conf.horas)} · ${textoDias(conf.dias)}`
            : 'Apagado';
        const desplegado = encendido && abierto === habito.id;
        return (
          <View key={habito.id} style={styles.habito}>
            <InterruptorFila
              icono={habito.icono}
              titulo={habito.etiqueta}
              etiqueta={`${habito.etiqueta}: recordatorio`}
              descripcion={descripcion}
              valor={encendido}
              onCambiar={(v) => alternar(habito, v)}
            />
            {encendido ? (
              <Pulsable
                accessibilityRole="button"
                accessibilityLabel={`Hora y días de ${habito.etiqueta}`}
                aria-expanded={desplegado}
                onPress={() => setAbierto(desplegado ? null : habito.id)}
                style={styles.botonDesplegar}
              >
                <Text style={styles.textoBoton}>{desplegado ? 'Ocultar hora y días' : 'Cambiar hora y días'}</Text>
                <Feather name={desplegado ? 'chevron-up' : 'chevron-down'} size={16} color={C.textSecondary} />
              </Pulsable>
            ) : null}
            {desplegado ? (
              <DetalleHabito habito={habito} conf={conf} onGuardar={(cambios, mensaje) => guardar(habito.id, cambios, mensaje)} />
            ) : null}
          </View>
        );
      })}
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
  titulo: { ...TOKENS.typography.callout, fontWeight: '600', color: C.textPrimary },
  textoApagado: { flex: 1, color: C.textSecondary },
  nota: { ...TOKENS.typography.caption, fontWeight: '400', color: C.textMuted, marginTop: TOKENS.spacing.xs },
  descripcion: { ...TOKENS.typography.caption, fontWeight: '400', color: C.textMuted },
  habito: {
    marginTop: TOKENS.spacing.ms,
    paddingTop: TOKENS.spacing.ms,
    borderTopWidth: TOKENS.borders.width,
    borderTopColor: C.borderSubtle,
  },
  filaWeb: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.ms,
    minHeight: TOKENS.touchTarget.minSize,
    cursor: 'pointer',
    marginTop: TOKENS.spacing.sm,
    paddingTop: TOKENS.spacing.sm,
    borderTopWidth: TOKENS.borders.width,
    borderTopColor: C.borderSubtle,
  },
  botonDesplegar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.xs,
    minHeight: TOKENS.touchTarget.minSize,
    alignSelf: 'flex-start',
  },
  detalle: { gap: TOKENS.spacing.ms, paddingBottom: TOKENS.spacing.sm },
  bloqueHora: { gap: TOKENS.spacing.sm },
  filaTitulo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: TOKENS.touchTarget.minSize },
  hora: { ...TOKENS.typography.callout, fontWeight: '600', color: C.textPrimary, fontVariant: ['tabular-nums'] },
  filaPasos: { flexDirection: 'row', flexWrap: 'wrap', gap: TOKENS.spacing.sm, width: '100%' },
  botonPaso: {
    minWidth: TOKENS.touchTarget.minSize,
    minHeight: TOKENS.touchTarget.minSize,
    paddingHorizontal: TOKENS.spacing.ms,
    borderRadius: TOKENS.radii.md,
    borderWidth: TOKENS.borders.width,
    borderColor: C.borderStrong,
    backgroundColor: C.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoPaso: { ...TOKENS.typography.callout, fontWeight: '600', color: C.textPrimary, fontVariant: ['tabular-nums'] },
  apagado: { opacity: 0.5 },
  botonTexto: { minHeight: TOKENS.touchTarget.minSize, justifyContent: 'center', paddingHorizontal: TOKENS.spacing.sm },
  botonAnadir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.xs,
    minHeight: TOKENS.touchTarget.minSize,
    alignSelf: 'flex-start',
  },
  textoBoton: { ...TOKENS.typography.callout, color: C.textSecondary, fontWeight: '600' },
  filaDias: { flexDirection: 'row', flexWrap: 'wrap', gap: TOKENS.spacing.sm, width: '100%' },
  chipDia: { minWidth: TOKENS.touchTarget.minSize },
});
