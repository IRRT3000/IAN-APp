/** Spec 246: una superserie guarda una ficha por ejercicio. */
import { fichaDeRondaAnterior, sanearRutinaEnCurso, unirSeriesRonda } from '../src/utils/rutinas';

const ficha = (extra) => ({
  id: 'a',
  ejercicio: 'Remo',
  implemento: 'Barra',
  fecha: '2026-12-02',
  creadoEn: 2000,
  seriesDetalle: [{ serie: 1, peso: 40, repeticiones: 10 }],
  ...extra,
});
const buscar = (lista, desde = 1000) =>
  fichaDeRondaAnterior(lista, { ejercicio: ' remo ', implemento: 'Barra', fecha: '2026-12-02', desde });

describe('fichaDeRondaAnterior', () => {
  test('CA-1: la más reciente del mismo día, nombre e implemento creada en esta rutina', () => {
    expect(buscar([ficha(), ficha({ id: 'b', creadoEn: 3000 })]).id).toBe('b');
  });
  test('CA-2 y CA-4: otro día, otro implemento, rutina anterior, cardio o sin `desde` → null', () => {
    expect(buscar([ficha({ fecha: '2026-12-01' })])).toBeNull();
    expect(buscar([ficha({ implemento: 'Mancuernas' })])).toBeNull();
    expect(buscar([ficha({ creadoEn: 500 })])).toBeNull();
    expect(buscar([ficha({ tipo: 'cardio' })])).toBeNull();
    expect(buscar([ficha()], null)).toBeNull();
    expect(buscar([])).toBeNull();
  });
});

test('unirSeriesRonda numera a continuación y no muta', () => {
  const previas = [{ serie: 1, peso: 40, repeticiones: 10 }];
  const unidas = unirSeriesRonda(previas, [{ serie: 1, peso: 42, repeticiones: 8 }]);
  expect(unidas.map((s) => s.serie)).toEqual([1, 2]);
  expect(unidas[0]).not.toBe(previas[0]);
});

test('empezadaEn sobrevive al saneado (la 238 solo desplaza iniciadaEn)', () => {
  const rc = sanearRutinaEnCurso({
    id: 'r',
    nombre: 'Tirón',
    ejercicios: [{ ejercicio: 'Remo', grupoMuscular: 'Espalda', implemento: 'Barra', series: 3, repeticiones: 10 }],
    indice: 0,
    iniciadaEn: 5000,
    empezadaEn: 1000,
  });
  expect(rc.empezadaEn).toBe(1000);
  // Tras una pausa larga, iniciadaEn avanza pero la ficha de la ronda 1 se sigue encontrando con empezadaEn.
  expect(buscar([ficha({ creadoEn: 2000 })], rc.empezadaEn)).not.toBeNull();
});
