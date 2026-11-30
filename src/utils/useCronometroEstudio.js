/**
 * Cronómetro de estudio (Spec 100, RF-6 a RF-12).
 * El estado vive en AsyncStorage y en un ref síncrono que leen el tick y las acciones,
 * así un tick de tope retrasado nunca pisa un Pausar o un Terminar.
 * El hook solo cambia de estado con una acción o al llegar al tope: el tiempo que se ve lo
 * calcula `useAhoraCronometro` en cada consumidor visible, para no re-renderizar toda la vista cada segundo.
 * Spec 114 (B1): hay UNA sola instancia, en `App.js`, que reciben por props Estudio (barra) e Inicio (franja);
 * así el tope de 12 h se revisa y avisa aunque se esté en otra pestaña.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import {
  TEXTO_TOPE_CRONOMETRO,
  alcanzoTope,
  aplicarTope,
  enTopePausado,
  estaEnPausa,
  iniciarCronometro,
  minutosDeCronometro,
  pausarCronometro,
  reanudarCronometro,
  transcurridoMs,
} from './cronometroEstudio';
import { obtenerFechaLocal } from './dateUtilsLocal';
import {
  borrarCronometro,
  cargarCronometro,
  guardarCronometro,
  marcarCronometroRegistrado,
} from '../services/cronometroEstudioStorage';
import { vibrarAviso, vibrarSeleccionBascula } from '../services/haptics';
import { anunciar } from './accesibilidad';
import { mostrarAlerta } from './alertUtils';

const TICK_MS = 1000;

// Si borrar la clave tras guardar la sesión falló, el cronómetro ya está registrado: se oculta y se
// reintenta borrar en el siguiente montaje o en el siguiente `limpiar`/`recargar` (con el hook en App ya no
// se vuelve a montar al entrar en Estudio). Además se intenta guardar la marca `registradoEn` en la clave,
// que sobrevive a cerrar la app (la carga borra un estado con esa marca sin mostrarlo).
let registradoSinBorrar = false;

export const __reiniciarCronometroEstudioParaTests = () => {
  registradoSinBorrar = false;
};

export function useCronometroEstudio() {
  const [cargado, setCargado] = useState(false);
  const [estado, setEstado] = useState(null);
  // Instante del último cambio de estado: la barra lo usa como «ahora» mínimo hasta su primer tick.
  const [marcaMs, setMarcaMs] = useState(() => Date.now());
  const estadoRef = useRef(null);
  const montadoRef = useRef(true);

  const fijar = useCallback((nuevo) => {
    estadoRef.current = nuevo;
    if (montadoRef.current) {
      setEstado(nuevo);
      setMarcaMs(Date.now());
    }
  }, []);

  const persistir = useCallback(async (nuevo) => {
    try {
      if (nuevo) await guardarCronometro(nuevo);
      else await borrarCronometro();
      return true;
    } catch (err) {
      mostrarAlerta(
        'No se pudo guardar el cronómetro',
        err?.message || 'Revisa el espacio del teléfono e inténtalo de nuevo.'
      );
      return false;
    }
  }, []);

  const avisarTope = useCallback(() => {
    anunciar(TEXTO_TOPE_CRONOMETRO);
    vibrarAviso();
  }, []);

  // En marcha y en el tope, se pausa solo y avisa una vez. Si no, no cambia nada (sin re-render).
  const revisar = useCallback(() => {
    const e = estadoRef.current;
    if (!e) return;
    const t = Date.now();
    if (!estaEnPausa(e) && alcanzoTope(e, t)) {
      const topado = aplicarTope(e);
      fijar(topado);
      persistir(topado);
      avisarTope();
    }
  }, [fijar, persistir, avisarTope]);

  useEffect(() => {
    montadoRef.current = true;
    (async () => {
      let cargadoEstado = null;
      if (registradoSinBorrar) {
        try {
          await borrarCronometro();
          registradoSinBorrar = false;
        } catch {
          // sigue oculto; se reintenta en el siguiente montaje
        }
      } else {
        cargadoEstado = await cargarCronometro({ hoy: obtenerFechaLocal(), ahora: Date.now() });
      }
      if (!montadoRef.current) return;
      // Una acción hecha antes de terminar la carga manda sobre lo leído.
      if (estadoRef.current === null) {
        estadoRef.current = cargadoEstado;
        setEstado(cargadoEstado);
      }
      setMarcaMs(Date.now());
      setCargado(true);
      revisar();
    })();
    return () => {
      montadoRef.current = false;
    };
  }, [revisar]);

  const corriendo = Boolean(estado) && !estaEnPausa(estado);

  useEffect(() => {
    if (!corriendo) return undefined;
    const id = setInterval(() => {
      if (AppState.currentState !== 'active') return;
      revisar();
    }, TICK_MS);
    return () => clearInterval(id);
  }, [corriendo, revisar]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (siguiente) => {
      if (siguiente === 'active') revisar();
    });
    return () => sub?.remove?.();
  }, [revisar]);

  const iniciar = useCallback(async () => {
    if (estadoRef.current) return;
    const e = iniciarCronometro(Date.now());
    fijar(e);
    vibrarSeleccionBascula();
    anunciar('Cronómetro en marcha');
    if (await persistir(e)) registradoSinBorrar = false;
  }, [fijar, persistir]);

  const pausar = useCallback(async () => {
    const e = estadoRef.current;
    if (!e || estaEnPausa(e)) return;
    const t = Date.now();
    const p = pausarCronometro(e, t);
    fijar(p);
    vibrarSeleccionBascula();
    anunciar(`Cronómetro en pausa: ${minutosDeCronometro(transcurridoMs(p, t))} min`);
    await persistir(p);
  }, [fijar, persistir]);

  const reanudar = useCallback(async () => {
    const e = estadoRef.current;
    const t = Date.now();
    if (!e || !estaEnPausa(e) || alcanzoTope(e, t)) return;
    const r = reanudarCronometro(e, t);
    fijar(r);
    vibrarSeleccionBascula();
    anunciar('Cronómetro en marcha');
    await persistir(r);
  }, [fijar, persistir]);

  const descartar = useCallback(async () => {
    if (!estadoRef.current) return;
    fijar(null);
    vibrarSeleccionBascula();
    anunciar('Cronómetro descartado');
    await persistir(null);
  }, [fijar, persistir]);

  /** Pausa y devuelve los minutos medidos y la fecha de inicio (nunca posterior a hoy). */
  const terminar = useCallback(async () => {
    const e = estadoRef.current;
    if (!e) return null;
    const t = Date.now();
    const p = pausarCronometro(e, t);
    fijar(p);
    vibrarSeleccionBascula();
    await persistir(p);
    const hoy = obtenerFechaLocal(new Date(t));
    return {
      minutos: minutosDeCronometro(transcurridoMs(p, t)),
      fecha: p.fechaInicio > hoy ? hoy : p.fechaInicio,
    };
  }, [fijar, persistir]);

  /**
   * Tras guardar la sesión: borra el cronómetro. Si falla, lo oculta igual, intenta guardar la marca
   * `registradoEn` y lanza un error con `marcaGuardada` (true si la marca sobrevive a cerrar la app).
   */
  const limpiar = useCallback(async () => {
    const anterior = estadoRef.current;
    fijar(null);
    try {
      await borrarCronometro();
      registradoSinBorrar = false;
    } catch (err) {
      registradoSinBorrar = true;
      let marcaGuardada = false;
      if (anterior) {
        try {
          await marcarCronometroRegistrado(anterior);
          marcaGuardada = true;
        } catch {
          // queda la marca de módulo para esta ejecución
        }
      }
      throw Object.assign(new Error(err?.message || 'No se pudo borrar el cronómetro.'), { marcaGuardada });
    }
  }, [fijar]);

  /** Relee la clave (p. ej. tras «Borrar todos los datos»): lo que haya en memoria se descarta. */
  const recargar = useCallback(async () => {
    estadoRef.current = null;
    if (montadoRef.current) setEstado(null);
    let leido = null;
    try {
      if (registradoSinBorrar) {
        await borrarCronometro();
        registradoSinBorrar = false;
      } else {
        leido = await cargarCronometro({ hoy: obtenerFechaLocal(), ahora: Date.now() });
      }
    } catch {
      leido = null;
    }
    if (!montadoRef.current || estadoRef.current !== null) return;
    estadoRef.current = leido;
    setEstado(leido);
    setMarcaMs(Date.now());
    revisar();
  }, [revisar]);

  /** Milisegundos medidos en este instante (para textos puntuales como la confirmación de descartar). */
  const transcurridoAhora = useCallback(() => transcurridoMs(estadoRef.current, Date.now()), []);

  // Spec 129: mismo objeto mientras no cambie nada, para que una pestaña preparada no se vuelva a renderizar sin motivo.
  const enPausa = estaEnPausa(estado);
  const enTope = enTopePausado(estado);
  return useMemo(
    () => ({
      cargado,
      estado,
      marcaMs,
      enPausa,
      enTope,
      transcurridoAhora,
      iniciar,
      pausar,
      reanudar,
      descartar,
      terminar,
      limpiar,
      recargar,
    }),
    [cargado, estado, marcaMs, enPausa, enTope, transcurridoAhora, iniciar, pausar, reanudar, descartar, terminar, limpiar, recargar],
  );
}
