/**
 * Leer en voz alta (Spec 117, RF-2, M1). `hablar(texto, { alTerminar })`, `detener()` y `vozDisponible()`.
 * - En nativo, `expo-speech`: voz `es-MX` si el teléfono la tiene (`getAvailableVoicesAsync`); si no, `es-ES`.
 *   Si el teléfono lista voces y ninguna es en español, avisa con `mostrarAlerta` y no habla.
 * - En la web, `window.speechSynthesis` con `SpeechSynthesisUtterance` (`lang` `es-MX` si hay esa voz, si no
 *   `es-ES`). Sin `speechSynthesis` el botón no se muestra (`vozDisponible()` da false).
 * - Un fallo deja la app en silencio: nunca lanza ni escribe en la consola.
 * - Turnos: `detener()` sube `turno`; una lectura que aún esperaba las voces (o el `setTimeout` de la web) y ve
 *   otro turno no empieza. Así «Detener», cerrar o desmontar nunca dejan una voz sonando después.
 */
import { Platform } from 'react-native';
import * as Speech from 'expo-speech';
import { mostrarAlerta } from './alertUtils';

export const TITULO_SIN_VOZ = 'Sin voz en español';
export const MENSAJE_SIN_VOZ = 'Tu teléfono no tiene voz en español instalada.';

const esWeb = () => Platform.OS === 'web';

let turno = 0;
// Lista de voces nativa no vacía: se guarda (no cambia durante la sesión y ahorra una espera).
let vocesGuardadas = null;

export const __reiniciarVozParaTests = () => {
  turno = 0;
  vocesGuardadas = null;
};

const sintesisWeb = () => {
  try {
    if (typeof window === 'undefined') return null;
    const s = window.speechSynthesis;
    return s && typeof window.SpeechSynthesisUtterance === 'function' && typeof s.speak === 'function' ? s : null;
  } catch {
    return null;
  }
};

/** ¿Se puede leer en voz alta en esta plataforma? */
export const vozDisponible = () => (esWeb() ? Boolean(sintesisWeb()) : true);

const idiomaDe = (v) => String(v?.language ?? v?.lang ?? '').replace('_', '-').toLowerCase();

/**
 * Elige el idioma (y la voz) de una lista de voces: `es-MX`, si no `es-ES`, si no cualquier español.
 * Lista vacía (el motor aún no la dio): `es-ES` sin voz fija. Sin ninguna voz en español: `null`.
 * @param {Array<{ identifier?: string, language?: string, lang?: string }>} voces
 * @returns {{ language: string, voice?: string }|null}
 */
export function elegirVoz(voces) {
  const lista = Array.isArray(voces) ? voces.filter(Boolean) : [];
  if (lista.length === 0) return { language: 'es-ES' };
  const mx = lista.find((v) => idiomaDe(v).startsWith('es-mx'));
  if (mx) return { language: 'es-MX', voice: mx.identifier };
  const es = lista.find((v) => idiomaDe(v).startsWith('es-es'));
  if (es) return { language: 'es-ES', voice: es.identifier };
  const cualquiera = lista.find((v) => idiomaDe(v) === 'es' || idiomaDe(v).startsWith('es-'));
  if (cualquiera) return { language: 'es-ES', voice: cualquiera.identifier };
  return null;
}

/** Corta la lectura en curso. Nunca lanza. */
export function detener() {
  turno += 1;
  try {
    if (esWeb()) {
      sintesisWeb()?.cancel?.();
      return;
    }
    const r = Speech.stop();
    if (r && typeof r.catch === 'function') r.catch(() => {});
  } catch {
    // En silencio.
  }
}

const vocesNativas = async () => {
  if (vocesGuardadas) return vocesGuardadas;
  try {
    const voces = await Speech.getAvailableVoicesAsync();
    if (Array.isArray(voces) && voces.length > 0) vocesGuardadas = voces;
    return voces;
  } catch {
    return [];
  }
};

const vocesWeb = (sintesis) => {
  try {
    return (sintesis.getVoices?.() ?? []).map((v) => ({ identifier: v.voiceURI, language: v.lang }));
  } catch {
    return [];
  }
};

/**
 * Lee `texto` en voz alta en español. Corta antes cualquier lectura anterior.
 * @param {string} texto
 * @param {{ alTerminar?: () => void }} [opciones] - se llama al acabar, al detenerse o si falla
 * @returns {Promise<boolean>} true si empezó a hablar
 */
export async function hablar(texto, { alTerminar } = {}) {
  const limpio = String(texto ?? '').trim();
  const fin = () => {
    try {
      alTerminar?.();
    } catch {
      // En silencio.
    }
  };
  if (!limpio) return false;
  detener();
  const miTurno = turno;
  try {
    if (esWeb()) {
      const sintesis = sintesisWeb();
      if (!sintesis) return false;
      const eleccion = elegirVoz(vocesWeb(sintesis)) ?? { language: 'es-ES' };
      const frase = new window.SpeechSynthesisUtterance(limpio);
      frase.lang = eleccion.language;
      frase.onend = fin;
      frase.onerror = fin;
      // Chrome descarta a veces un `speak` pegado a un `cancel`: se habla en la siguiente vuelta, si sigue el turno.
      setTimeout(() => {
        if (miTurno !== turno) {
          fin();
          return;
        }
        try {
          sintesis.speak(frase);
        } catch {
          fin();
        }
      }, 0);
      return true;
    }
    const voces = await vocesNativas();
    if (miTurno !== turno) {
      fin();
      return false;
    }
    const eleccion = elegirVoz(voces);
    if (!eleccion) {
      mostrarAlerta(TITULO_SIN_VOZ, MENSAJE_SIN_VOZ, [{ text: 'Entendido', style: 'cancel' }]);
      return false;
    }
    Speech.speak(limpio, {
      language: eleccion.language,
      ...(eleccion.voice ? { voice: eleccion.voice } : {}),
      onDone: fin,
      onStopped: fin,
      onError: fin,
    });
    return true;
  } catch {
    fin();
    return false;
  }
}
