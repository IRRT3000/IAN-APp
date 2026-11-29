/**
 * Spec 105a: validación pura de las series (CA-a1 a CA-a6).
 */
import {
  erroresSerie,
  filaVacia,
  motivoValorRaro,
  prepararSeriesParaGuardar,
  primerMotivoSerie,
  textoErroresSerie,
} from '../src/utils/validacionSeries';

const f = (peso, repeticiones) => ({ peso, repeticiones });

describe('filas vacías (CA-a1)', () => {
  test('una fila sin peso ni reps es vacía (con espacios también)', () => {
    expect(filaVacia(f('', ''))).toBe(true);
    expect(filaVacia(f('  ', ' '))).toBe(true);
    expect(filaVacia(f('85', ''))).toBe(false);
  });

  test('las filas vacías se descartan y el resto se renumera 1…n', () => {
    const r = prepararSeriesParaGuardar([f('85', '8'), f('', ''), f('85', '7')]);
    expect(r).toEqual({
      ok: true,
      series: [
        { serie: 1, peso: 85, repeticiones: 8 },
        { serie: 2, peso: 85, repeticiones: 7 },
      ],
    });
  });

  test('todas vacías: aviso general y nada que guardar', () => {
    const r = prepararSeriesParaGuardar([f('', ''), f('', ''), f('', '')]);
    expect(r.ok).toBe(false);
    expect(r.mensaje).toBe('Escribe el peso y las repeticiones de al menos una serie.');
    expect(r.invalidas).toEqual({});
    expect(prepararSeriesParaGuardar([f('', '')], { corporal: true }).mensaje).toBe(
      'Escribe las repeticiones de al menos una serie.'
    );
  });

  test('una fila a medias sigue siendo un error de esa serie', () => {
    const r = prepararSeriesParaGuardar([f('85', '')]);
    expect(r.ok).toBe(false);
    expect(r.mensaje).toBe('Serie 1: faltan las repeticiones.');
    expect(r.invalidas).toEqual({ 0: { repeticiones: 'faltan las repeticiones' } });
  });
});

describe('peso corporal (CA-a2)', () => {
  test('reps sin peso se guarda con peso 0', () => {
    expect(prepararSeriesParaGuardar([f('', '10')], { corporal: true })).toEqual({
      ok: true,
      series: [{ serie: 1, peso: 0, repeticiones: 10 }],
    });
  });
  test('sin corporal, falta el peso', () => {
    expect(erroresSerie(f('', '10'))).toEqual({ peso: 'falta el peso' });
  });
});

describe('reps enteras y peso con signos (CA-a3 y CA-a4)', () => {
  test.each(['12,5', '12.5', '8,', '-5', 'abc'])('reps «%s» no es un entero', (reps) => {
    expect(erroresSerie(f('50', reps)).repeticiones).toBe('las repeticiones son números enteros');
  });
  test('reps 12 vale', () => {
    expect(erroresSerie(f('50', '12'))).toEqual({});
  });
  test.each(['-5', '1e5', 'abc'])('peso «%s» no es válido', (peso) => {
    expect(erroresSerie(f(peso, '8')).peso).toBe('el peso no es válido');
  });
  test('«82,5» y «82.5» valen 82,5', () => {
    expect(prepararSeriesParaGuardar([f('82,5', '8')]).series[0].peso).toBe(82.5);
    expect(prepararSeriesParaGuardar([f('82.5', '8')]).series[0].peso).toBe(82.5);
  });
});

describe('todos los errores a la vez (CA-a5)', () => {
  test('peso y reps de la misma serie en una línea; una línea por serie', () => {
    const r = prepararSeriesParaGuardar([f('1000,5', '201'), f('80', '')]);
    expect(r.ok).toBe(false);
    expect(r.mensaje).toBe(
      'Serie 1: el peso máximo es 1000 kg y el máximo es 200 repeticiones.\nSerie 2: faltan las repeticiones.'
    );
    expect(r.invalidas).toEqual({
      0: { peso: 'el peso máximo es 1000 kg', repeticiones: 'el máximo es 200 repeticiones' },
      1: { repeticiones: 'faltan las repeticiones' },
    });
  });
  test('textoErroresSerie sin «y» con un solo error', () => {
    expect(textoErroresSerie(3, { peso: 'falta el peso' })).toBe('Serie 3: falta el peso.');
    expect(textoErroresSerie(3, {})).toBe('');
  });
  test('primerMotivoSerie conserva el contrato de la Spec 092', () => {
    expect(primerMotivoSerie(f('', ''))).toBe('falta el peso.');
    expect(primerMotivoSerie(f('', '10'), { corporal: true })).toBe('');
    expect(primerMotivoSerie(f('50', '0'))).toBe('las repeticiones deben ser al menos 1.');
    expect(primerMotivoSerie(f('50', '8'))).toBe('');
  });
});

describe('valores raros (CA-a6, D3)', () => {
  const s = (peso, repeticiones) => ({ serie: 1, peso, repeticiones });
  test('999 kg con máximo 85: mensaje con los dos pesos', () => {
    expect(motivoValorRaro([s(999, 8)], { pesoMaximoPrevio: 85, nombre: 'Press de banca' })).toEqual({
      titulo: '¿Seguro que es correcto?',
      mensaje: '999 kg es mucho más que tu máximo en Press de banca (85 kg).',
    });
  });
  test('150 × 8 con máximo 85 no es raro (menos del doble y de 500)', () => {
    expect(motivoValorRaro([s(150, 8)], { pesoMaximoPrevio: 85 })).toBeNull();
  });
  test('60 × 150: más de 100 reps', () => {
    expect(motivoValorRaro([s(60, 150)], { pesoMaximoPrevio: 85 }).mensaje).toBe(
      '150 repeticiones en una serie es mucho.'
    );
  });
  test('sin historial: 400 no, 501 sí', () => {
    expect(motivoValorRaro([s(400, 8)], {})).toBeNull();
    expect(motivoValorRaro([s(501, 8)], {}).mensaje).toBe('501 kg en una serie es mucho.');
  });
  test('un máximo previo bajo 20 kg no se compara', () => {
    expect(motivoValorRaro([s(40, 8)], { pesoMaximoPrevio: 10 })).toBeNull();
    expect(motivoValorRaro([s(41, 8)], { pesoMaximoPrevio: 20 })).not.toBeNull();
  });
});
