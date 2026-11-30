/**
 * Spec 128: cachés de funciones puras y menos redibujos (CA-1 y CA-3).
 */
import {
  MAX_CACHE_NOMBRES,
  __reiniciarCachesParaTests,
  __tamanoCacheNombresParaTests,
  historialEjercicio,
  indexarHistoriales,
  normalizarNombre,
} from '../src/utils/progresoEjercicio';
import { ejercicioEstancado } from '../src/utils/objetivoSerie';
import { normalizarTextoEjercicio, nombreCanonicoEjercicio } from '../src/utils/nombresEjercicio';

const reg = (ejercicio, fecha, peso, reps = 8) => ({
  id: `${ejercicio}-${fecha}-${peso}`,
  ejercicio,
  fecha,
  creadoEn: Number(fecha.replace(/-/g, '')),
  seriesDetalle: [{ peso, repeticiones: reps }],
});
const estancada = [
  reg('Sentadilla', '2026-11-01', 100),
  reg('Sentadilla', '2026-11-05', 95),
  reg('Sentadilla', '2026-11-10', 95),
  reg('Sentadilla', '2026-11-15', 90),
  reg('Press banca', '2026-11-16', 60),
];

beforeEach(() => __reiniciarCachesParaTests());

describe('CA-1: cachés con el mismo resultado', () => {
  test('indexarHistoriales devuelve el mismo índice para el mismo arreglo y uno igual para una copia', () => {
    const a = indexarHistoriales(estancada);
    expect(indexarHistoriales(estancada)).toBe(a);
    const copia = indexarHistoriales(estancada.map((r) => ({ ...r })));
    expect(copia).not.toBe(a);
    expect([...copia.entries()]).toEqual([...a.entries()]);
    expect(historialEjercicio(estancada, 'sentadilla')).toBe(a.get('sentadilla'));
  });

  test('entradas que no son arreglos siguen funcionando', () => {
    expect(indexarHistoriales(null).size).toBe(0);
    expect(indexarHistoriales(undefined).size).toBe(0);
  });

  test('ejercicioEstancado guarda por fecha y recalcula con otra', () => {
    const r1 = ejercicioEstancado(estancada, '2026-11-20');
    expect(r1).toEqual({ nombre: 'Sentadilla' });
    const r2 = ejercicioEstancado(estancada, '2026-11-20');
    expect(r2).toEqual(r1);
    expect(r2).not.toBe(r1); // copia: nadie comparte (ni muta) el objeto guardado
    // A más de 30 días ya no cuenta como reciente: otra fecha recalcula.
    expect(ejercicioEstancado(estancada, '2027-02-01')).toBeNull();
    expect(ejercicioEstancado(estancada, '2026-11-20')).toEqual({ nombre: 'Sentadilla' });
    expect(ejercicioEstancado(estancada, 'no-es-fecha')).toBeNull();
  });

  test('normalizarNombre da lo mismo con y sin caché', () => {
    const nombres = ['Press de Banca', '  press   de banca ', 'Sentadilla búlgara', 'SENTADILLA BULGARA', 'Remo', ''];
    nombres.forEach((n) => {
      const esperado = normalizarTextoEjercicio(nombreCanonicoEjercicio(n));
      expect(normalizarNombre(n)).toBe(esperado);
      expect(normalizarNombre(n)).toBe(esperado);
    });
    expect(normalizarNombre(null)).toBe(normalizarTextoEjercicio(nombreCanonicoEjercicio(null)));
  });

  test('la caché de nombres se vacía al llegar al tope', () => {
    for (let i = 0; i < MAX_CACHE_NOMBRES; i += 1) normalizarNombre(`ejercicio ${i}`);
    expect(__tamanoCacheNombresParaTests()).toBe(MAX_CACHE_NOMBRES);
    expect(normalizarNombre('uno más')).toBe('uno mas');
    expect(__tamanoCacheNombresParaTests()).toBe(1);
  });
});
