/**
 * Peso de tendencia, ritmo y fecha estimada (Spec 081, CA-1 a CA-3).
 */
import fs from 'fs';
import path from 'path';
import {
  diasEntre,
  estimarFechaMeta,
  fechaCortaConAnio,
  formatearRitmo,
  ritmoSemanal,
  serieTendencia,
  sumarDias,
} from '../src/utils/tendenciaPeso';

const p = (fecha, pesoKg) => ({ fecha, pesoKg });

/** n días seguidos desde `inicio`, con el peso que devuelva `peso(i)`. */
const serieDiaria = (inicio, n, peso) => Array.from({ length: n }, (_, i) => p(sumarDias(inicio, i), peso(i)));

describe('serieTendencia (CA-1)', () => {
  it('un punto: la tendencia es el propio peso', () => {
    const [a] = serieTendencia([p('2026-11-01', 80)]);
    expect(a.tendenciaKg).toBe(80);
    expect(a.tendenciaExacta).toBe(80);
  });

  it('80 → 79 en días seguidos da 79,9', () => {
    const s = serieTendencia([p('2026-11-01', 80), p('2026-11-02', 79)]);
    expect(s[1].tendenciaKg).toBe(79.9);
  });

  it('un hueco de 7 días mueve más la tendencia que uno de 1 día', () => {
    const uno = serieTendencia([p('2026-11-01', 80), p('2026-11-02', 78)])[1].tendenciaExacta;
    const siete = serieTendencia([p('2026-11-01', 80), p('2026-11-08', 78)])[1].tendenciaExacta;
    expect(80 - siete).toBeGreaterThan(80 - uno);
  });

  it('cruza fin de mes y de año con fechas locales', () => {
    expect(diasEntre('2026-12-31', '2027-01-01')).toBe(1);
    expect(diasEntre('2026-02-28', '2026-03-01')).toBe(1);
    expect(sumarDias('2026-12-30', 3)).toBe('2027-01-02');
    // Spec 099, CA-11: sumarDias vive aquí (antes también en utils/rachas).
    expect(sumarDias('2028-03-01', -1)).toBe('2028-02-29');
    expect(sumarDias('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('el módulo no usa toISOString ni new Date con texto', () => {
    const fuente = fs.readFileSync(path.resolve('src/utils/tendenciaPeso.js'), 'utf8');
    expect(fuente).not.toMatch(/\.toISOString\(/);
    expect(fuente).not.toMatch(/new Date\(['"`]/);
  });
});

describe('ritmoSemanal (CA-2)', () => {
  it('con menos de 3 puntos es null', () => {
    expect(ritmoSemanal(serieTendencia([p('2026-11-01', 80), p('2026-11-20', 79)]))).toBeNull();
  });

  it('una bajada de 0,1 kg al día durante 21 días da un ritmo negativo', () => {
    const s = serieTendencia(serieDiaria('2026-11-01', 21, (i) => 80 - i * 0.1));
    expect(ritmoSemanal(s)).toBeLessThan(0);
  });

  it('con menos de 7 días de historial es null', () => {
    const s = serieTendencia(serieDiaria('2026-11-01', 6, (i) => 80 - i * 0.1));
    expect(ritmoSemanal(s)).toBeNull();
  });

  it('con el primer punto a 8 días del último usa ese punto', () => {
    const s = serieTendencia([p('2026-11-01', 80), p('2026-11-05', 79.6), p('2026-11-09', 79.2)]);
    const esperado = Math.round(((s[2].tendenciaExacta - s[0].tendenciaExacta) / (8 / 7)) * 100) / 100;
    expect(ritmoSemanal(s)).toBe(esperado);
  });

  it('con un hueco grande sigue dividiendo por los días reales', () => {
    const s = serieTendencia([p('2026-09-01', 82), p('2026-10-11', 80), p('2026-10-12', 80)]);
    const esperado = Math.round(((s[2].tendenciaExacta - s[0].tendenciaExacta) / (41 / 7)) * 100) / 100;
    expect(ritmoSemanal(s)).toBe(esperado);
  });

  it('en empate de distancia a 14 días elige el más antiguo', () => {
    // Último el 30; candidatos a 16 y 12 días (ambos a 2 de 14): gana el de 16.
    const s = serieTendencia([p('2026-11-14', 81), p('2026-11-18', 80), p('2026-11-30', 79)]);
    const esperado = Math.round(((s[2].tendenciaExacta - s[0].tendenciaExacta) / (16 / 7)) * 100) / 100;
    expect(ritmoSemanal(s)).toBe(esperado);
  });
});

describe('estimarFechaMeta (CA-3)', () => {
  const base = { desde: '2026-11-28', hoy: '2026-11-28' };

  it('null si falta un dato', () => {
    expect(estimarFechaMeta({ ...base, tendenciaKg: 78, ritmoKgSemana: -0.5, pesoObjetivoKg: null })).toBeNull();
    expect(estimarFechaMeta({ ...base, tendenciaKg: null, ritmoKgSemana: -0.5, pesoObjetivoKg: 76 })).toBeNull();
    expect(estimarFechaMeta({ ...base, tendenciaKg: 78, ritmoKgSemana: null, pesoObjetivoKg: 76 })).toBeNull();
  });

  it('alcanzada a 0,3 kg o menos, aunque no haya ritmo', () => {
    expect(estimarFechaMeta({ ...base, tendenciaKg: 76.2, ritmoKgSemana: null, pesoObjetivoKg: 76 })).toEqual({
      estado: 'alcanzada',
    });
  });

  it('estable con menos de 0,05 kg por semana', () => {
    expect(estimarFechaMeta({ ...base, tendenciaKg: 78, ritmoKgSemana: 0.04, pesoObjetivoKg: 76 }).estado).toBe(
      'estable'
    );
  });

  it('sentido contrario si sube y la meta es más baja', () => {
    expect(estimarFechaMeta({ ...base, tendenciaKg: 78, ritmoKgSemana: 0.3, pesoObjetivoKg: 76 }).estado).toBe(
      'sentidoContrario'
    );
  });

  it('78 kg a −0,5 kg/sem con meta 76: 4 semanas, 28 días', () => {
    expect(estimarFechaMeta({ ...base, tendenciaKg: 78, ritmoKgSemana: -0.5, pesoObjetivoKg: 76 })).toEqual({
      estado: 'fecha',
      fecha: '2026-12-26',
    });
  });

  it('decimales «feos»: 1,2 kg a 0,4 kg/sem son 21 días, no 22', () => {
    expect(estimarFechaMeta({ ...base, tendenciaKg: 70, ritmoKgSemana: 0.4, pesoObjetivoKg: 71.2 }).fecha).toBe(
      '2026-12-19'
    );
  });

  it('104 semanas es fecha; más es lejos', () => {
    expect(estimarFechaMeta({ ...base, tendenciaKg: 80, ritmoKgSemana: -0.1, pesoObjetivoKg: 69.6 }).estado).toBe(
      'fecha'
    );
    expect(estimarFechaMeta({ ...base, tendenciaKg: 80, ritmoKgSemana: -0.1, pesoObjetivoKg: 69.5 }).estado).toBe(
      'lejos'
    );
  });

  it('proyecta desde el último registro y nunca devuelve una fecha pasada', () => {
    const r = estimarFechaMeta({
      tendenciaKg: 76.5,
      ritmoKgSemana: -0.5,
      pesoObjetivoKg: 76,
      desde: '2026-11-10',
      hoy: '2026-11-28',
    });
    expect(r).toEqual({ estado: 'fecha', fecha: '2026-11-28' });
  });
});

describe('formatos', () => {
  it('formatearRitmo usa coma y no deja −0', () => {
    expect(formatearRitmo(-0.45)).toBe('0,45');
    expect(formatearRitmo(-0.001)).toBe('0');
  });
  it('fechaCortaConAnio', () => {
    expect(fechaCortaConAnio('2027-03-14')).toBe('14 mar 2027');
  });
});

describe('Spec 105 (CA-d2): un peso no hace saltar la tendencia', () => {
  const ultima = (s) => s[s.length - 1];

  it('con pesos diarios el salto se acota a 1,5 kg; el peso real se conserva', () => {
    const base = serieDiaria('2026-11-01', 7, () => 91);
    const alto = serieTendencia([...base, p('2026-11-08', 94.5)]);
    const acotado = serieTendencia([...base, p('2026-11-08', 92.5)]);
    expect(ultima(alto).tendenciaExacta).toBeCloseTo(ultima(acotado).tendenciaExacta, 10);
    expect(ultima(alto).pesoKg).toBe(94.5);
  });

  it('con 14 días entre pesos el tope es 10,5 kg y no recorta un cambio de 3 kg', () => {
    const s = serieTendencia([p('2026-11-01', 90), p('2026-11-15', 87)]);
    expect(ultima(s).tendenciaExacta).toBeCloseTo(90 - 3 * (1 - 0.9 ** 14), 10);
    expect(ultima(s).tendenciaExacta).toBeCloseTo(87.69, 2);
  });
});
