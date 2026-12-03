// Spec 153: la IA escribe los números con cifras (Spec 256: también en el resumen del día).
import { REGLA_NUMEROS_CON_CIFRAS } from '../src/utils/textoIA';
import { construirPromptAnalisisSesion } from '../src/utils/analisisSesion';
import { construirPromptExplicacionProgreso } from '../src/utils/explicacionProgreso';
import { construirPromptExplicacionSemana } from '../src/utils/explicacionSemana';
import { construirPromptConsejo, construirContextoConsejo } from '../src/utils/consejoDiario';
import { construirPromptResumenDia } from '../src/utils/resumenDiaIA';

const conRegla = (prompt, n) => expect(prompt).toContain(`${n}. ${REGLA_NUMEROS_CON_CIFRAS}`);

describe('Spec 153 — números con cifras', () => {
  test('análisis de la sesión', () => {
    conRegla(construirPromptAnalisisSesion({ fecha: '2026-11-29', totalSeries: 1, volumen: 700, ejercicios: [{ nombre: 'Sentadilla', series: [{ peso: 70, reps: 10 }], ultimaVez: null, recordPrevio: null, esRecord: false }] }), 8);
  });
  test('explicar mi progreso', () => {
    conRegla(construirPromptExplicacionProgreso({ ejercicio: 'Sentadilla', metrica: 'pesoMaximo', agrupado: null, puntos: [{ fecha: '2026-11-22', valor: 65 }, { fecha: '2026-11-29', valor: 70 }] }), 6);
  });
  test('explicar la semana y consejo del día', () => {
    let p;
    try { p = construirPromptExplicacionSemana({ diasActivos: 3 }); } catch { p = null; }
    if (p) conRegla(p, 6);
    let c;
    try { c = construirPromptConsejo(construirContextoConsejo({ fechaHoy: '2026-12-01' })); } catch { c = null; }
    if (c) conRegla(c, 8);
    expect(p).toBeTruthy();
    expect(c).toBeTruthy();
  });
  test('Spec 256 (CA-3): el resumen del día también la lleva', () => {
    expect(construirPromptResumenDia({ fecha: '2026-11-29', registrosEntreno: 0, kcal: 0, aguaMl: 0, suenoHoras: 0, minutosEstudio: 0, animo: null })).toContain(REGLA_NUMEROS_CON_CIFRAS);
  });
});

import { cifrasEnTexto } from '../src/utils/textoIA';
import { humanizarFechasEnRespuesta } from '../src/utils/dateUtilsLocal';

describe('Spec 153 — red: número con letra + unidad → cifras', () => {
  test('convierte número + unidad', () => {
    expect(cifrasEnTexto('Superaste tu récord con setenta kilos y diez repeticiones.')).toBe('Superaste tu récord con 70 kg y 10 repeticiones.');
    expect(cifrasEnTexto('Lograste setenta y cinco kilos en tres series.')).toBe('Lograste 75 kg en 3 series.');
    expect(cifrasEnTexto('Veintidós minutos de estudio y cien repeticiones.')).toBe('22 minutos de estudio y 100 repeticiones.');
  });
  test('no toca lo que no es número + unidad', () => {
    expect(cifrasEnTexto('Una idea: haz una serie más y descansa un día.')).toBe('Una idea: haz una serie más y descansa un día.');
    expect(cifrasEnTexto('Dos veces bien. Tres cosas.')).toBe('Dos veces bien. Tres cosas.');
    expect(cifrasEnTexto('setentas kilos')).toBe('setentas kilos');
    expect(cifrasEnTexto(null)).toBeNull();
  });
  test('va en la red general de las respuestas', () => {
    expect(humanizarFechasEnRespuesta({ resumen: 'Ocho repeticiones con sesenta kilos.' }, '2026-12-01')).toEqual({ resumen: '8 repeticiones con 60 kg.' });
  });
});
