/**
 * Spec 119 (CA-1, CA-2, CA-3, CA-7): cifras del mes, HTML del informe y CSV. Funciones puras.
 */
import { datosInformeMes, etiquetaMes, mesesDisponibles, MATERIA_ELIMINADA } from '../src/utils/informeMes';
import { escaparHtml, htmlInforme, recortarNombre, SIN_REGISTROS, PIE_INFORME } from '../src/utils/htmlInforme';
import { BOM, celda, csvMes } from '../src/utils/csvMes';
import { FOTO, NOTA, fixtureInforme } from '../test-utils/fixtureInforme119';

const datosFixture = () => datosInformeMes({ ...fixtureInforme(), metaKcal: 2000, metaProt: 120 });

describe('mesesDisponibles (CA-5)', () => {
  test('12 meses del actual hacia atrás, con nombres en español y cruce de año', () => {
    const meses = mesesDisponibles('2026-11-29');
    expect(meses).toHaveLength(12);
    expect(meses[0]).toEqual({ clave: '2026-11', etiqueta: 'noviembre de 2026' });
    expect(meses[10]).toEqual({ clave: '2026-01', etiqueta: 'enero de 2026' });
    expect(meses[11]).toEqual({ clave: '2025-12', etiqueta: 'diciembre de 2025' });
    expect(etiquetaMes('2026-13')).toBe('');
  });
});

describe('datosInformeMes (CA-1)', () => {
  test('cifras exactas de noviembre de 2026', () => {
    const d = datosFixture();
    expect(d.vacio).toBe(false);
    expect(d.entrenos).toEqual({
      dias: 3,
      sesionesFuerza: 2,
      minutosCardio: 30,
      top: [
        { nombre: 'Press de banca', veces: 2 },
        { nombre: 'Sentadilla', veces: 2 },
      ],
    });
    expect(d.nutricion).toEqual({ dias: 2, kcalProm: 1025, protProm: 60, metaKcal: 2000, metaProt: 120 });
    expect(d.agua).toEqual({ diasConDato: 2, promMl: 1750, diasMeta: 1, metaMl: 2000 });
    expect(d.peso).toEqual({
      primero: { fecha: '2026-11-01', pesoKg: 72.4 },
      ultimo: { fecha: '2026-11-28', pesoKg: 71.8 },
      diferencia: -0.6,
      registros: 2,
    });
    expect(d.animo).toEqual({ prom: 4.5, dias: 2 });
    expect(d.sueno).toEqual({ prom: 6.8, dias: 2 });
    expect(d.estudio).toEqual({
      sesiones: 2,
      minutos: 75,
      top: [
        { nombre: 'Matemáticas', minutos: 45 },
        { nombre: 'Historia', minutos: 30 },
      ],
    });
  });

  test('un mes sin datos da vacio: true; sin metas no hay «frente a»', () => {
    const d = datosInformeMes({ ...fixtureInforme(), mes: '2026-09' });
    expect(d.vacio).toBe(true);
    expect(d.nutricion.metaKcal).toBeNull();
    expect(d.peso.primero).toBeNull();
  });

  test('nombres antiguos cuentan juntos, empates por nombre y materia borrada', () => {
    const d = datosInformeMes({
      mes: '2026-11',
      entrenamientos: [
        { fecha: '2026-11-01', ejercicio: 'Flexiones de pecho (Push-ups)' },
        { fecha: '2026-11-02', ejercicio: 'Flexiones de pecho' },
        { fecha: '2026-11-02', ejercicio: 'Zancadas' },
        { fecha: '2026-11-02', ejercicio: 'Abdominales' },
        { fecha: '2026-11-02', ejercicio: 'Burpees' },
      ],
      sesionesEstudio: [{ fecha: '2026-11-02', materiaId: 'nadie', minutos: 10 }],
      materias: [],
    });
    expect(d.entrenos.top.map((t) => t.nombre)).toEqual(['Flexiones de pecho', 'Abdominales', 'Burpees']);
    expect(d.estudio.top).toEqual([{ nombre: MATERIA_ELIMINADA, minutos: 10 }]);
  });
});

describe('htmlInforme (CA-2)', () => {
  const html = htmlInforme(datosFixture(), { etiquetaMes: 'noviembre de 2026', generadoEl: '2026-11-29' });

  test('título, fecha, las 6 áreas y el pie', () => {
    expect(html).toContain('Informe de noviembre de 2026');
    expect(html).toContain('Generado el 29 de noviembre de 2026');
    ['Entrenos', 'Nutrición', 'Agua', 'Peso', 'Ánimo y sueño', 'Estudio'].forEach((t) => {
      expect(html).toContain(`<h2>${t}</h2>`);
    });
    expect(html).toContain(PIE_INFORME);
    expect(html).toMatch(/1025 kcal de 2000 kcal/);
    expect(html).toMatch(/−0,6 kg/);
    expect(html).toMatch(/4,5 de 5/);
    expect(html).not.toContain(SIN_REGISTROS);
  });

  test('CSS de una página A4 con letra grande', () => {
    expect(html).toContain('@page { size: A4; margin: 16mm; }');
    const cuerpo = Number(/body \{[^}]*font-size: (\d+)pt/.exec(html)[1]);
    const h1 = Number(/h1 \{ font-size: (\d+)pt/.exec(html)[1]);
    const h2 = Number(/h2 \{ font-size: (\d+)pt/.exec(html)[1]);
    expect(cuerpo).toBeGreaterThanOrEqual(14);
    expect(h1).toBeGreaterThanOrEqual(20);
    expect(h2).toBeGreaterThanOrEqual(20);
    expect(html).not.toMatch(/font-size: (1[0-3]|[0-9])pt/);
  });

  test('áreas sin datos muestran «Sin registros este mes»', () => {
    const vacio = htmlInforme(datosInformeMes({ mes: '2026-11' }), { etiquetaMes: 'noviembre de 2026' });
    expect(vacio.split(SIN_REGISTROS)).toHaveLength(7);
  });

  test('textos del usuario escapados y recortados a 28 caracteres', () => {
    expect(escaparHtml(`<script>&"'`)).toBe('&lt;script&gt;&amp;&quot;&#39;');
    expect(recortarNombre('a'.repeat(40))).toHaveLength(28);
    expect(recortarNombre('a'.repeat(40)).endsWith('…')).toBe(true);
    expect(recortarNombre('Press de banca')).toBe('Press de banca');
    const d = datosInformeMes({
      mes: '2026-11',
      entrenamientos: [{ fecha: '2026-11-01', ejercicio: '<script>alert(1)</script> con un nombre larguísimo' }],
    });
    const h = htmlInforme(d, { etiquetaMes: 'noviembre de 2026' });
    expect(h).not.toContain('<script>');
    expect(h).toContain('&lt;script&gt;alert(1)&lt;/script&gt; c…</span><span class="cifra">(1 vez)</span>');
  });
});

describe('csvMes (CA-3, CA-7)', () => {
  const texto = csvMes(fixtureInforme());
  const lineas = texto.slice(1).split('\r\n');

  test('BOM, cabecera, saltos \\r\\n y solo el mes elegido', () => {
    expect(texto.startsWith(BOM)).toBe(true);
    expect(lineas[0]).toBe('fecha,area,detalle,valor,unidad');
    expect(lineas[lineas.length - 1]).toBe('');
    expect(texto).not.toContain('2026-10-31');
    expect(lineas.slice(1, -1).every((l) => l.startsWith('2026-11-'))).toBe(true);
  });

  test('filas del ejemplo de RF-4, ordenadas por fecha y área', () => {
    expect(lineas.slice(1, -1)).toEqual([
      '2026-11-01,peso,,72.4,kg',
      '2026-11-03,fuerza,Press de banca serie 1,60 x 8,kg x reps',
      '2026-11-03,fuerza,Press de banca serie 2,60 x 6,kg x reps',
      '2026-11-03,fuerza,Sentadilla serie 1,80 x 5,kg x reps',
      '2026-11-03,comida,Arroz con pollo,650,kcal',
      '2026-11-03,comida,"Cena, ""ligera""",800,kcal',
      '2026-11-03,agua,,1500,ml',
      '2026-11-03,animo,,4,1-5',
      '2026-11-03,sueno,,7.5,h',
      '2026-11-03,estudio,Matemáticas: Derivadas,45,min',
      '2026-11-05,cardio,Caminar,30,min',
      '2026-11-05,cardio,Caminar distancia,2.5,km',
      '2026-11-10,fuerza,Sentadilla,3 x 10 x 70,series x reps x kg',
      '2026-11-10,fuerza,Press de banca serie 1,62.5 x 5,kg x reps',
      "2026-11-10,comida,'=SUMA(A1),600,kcal",
      '2026-11-10,agua,,2000,ml',
      '2026-11-10,animo,,5,1-5',
      '2026-11-10,sueno,,6,h',
      '2026-11-10,estudio,Historia: Revolución,30,min',
      '2026-11-28,peso,,71.8,kg',
    ]);
  });

  test('celda: protección contra fórmulas solo en textos, comillas y saltos', () => {
    expect(celda('=SUMA(A1)')).toBe("'=SUMA(A1)");
    expect(celda('-5 kg')).toBe("'-5 kg");
    expect(celda('+1')).toBe("'+1");
    expect(celda('@x')).toBe("'@x");
    expect(celda('\tx')).toBe("'\tx");
    expect(celda('\rx')).toBe(`"'\rx"`);
    expect(celda(-5)).toBe('-5');
    expect(celda(72.4)).toBe('72.4');
    expect(celda('a\nb')).toBe('"a\nb"');
  });

  test('CA-7: sin fotos, notas de ejercicio, apuntes ni la palabra «clave»', () => {
    const html = htmlInforme(datosFixture(), { etiquetaMes: 'noviembre de 2026', generadoEl: '2026-11-29' });
    [texto, html].forEach((t) => {
      expect(t).not.toContain(FOTO);
      expect(t).not.toContain('secreta');
      expect(t).not.toContain(NOTA);
      expect(t).not.toContain('apunte secreto');
      expect(t.toLowerCase()).not.toContain('clave');
    });
  });
});
