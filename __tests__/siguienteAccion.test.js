/**
 * Spec 076 (CA-1): reglas de «Siguiente acción».
 */
import { siguienteAccion } from '../src/utils/siguienteAccion';

const BASE = {
  perfilCompleto: true,
  hayMeta: true,
  ejerciciosHoy: 1,
  diasEntrenadosSemana: 3,
  metaSemanal: 3,
  proteinas: 120,
  metaProteinas: 120,
  aguaMl: 3000,
  metaAgua: 3000,
  comidasHoy: 2,
  kcal: 2000,
  metaKcal: 2000,
};

describe('siguienteAccion', () => {
  test('1: sin perfil ni meta, completar perfil (aunque falte todo lo demás)', () => {
    expect(siguienteAccion({ ...BASE, perfilCompleto: false, hayMeta: false, ejerciciosHoy: 0 }, 20).id).toBe('perfil');
    // Con una meta propia no se pide el perfil.
    expect(siguienteAccion({ ...BASE, perfilCompleto: false, hayMeta: true }, 20).id).toBe('al-dia');
  });

  test('2: sin entreno hoy y por debajo de la meta semanal', () => {
    const r = siguienteAccion({ ...BASE, ejerciciosHoy: 0, diasEntrenadosSemana: 1 }, 9);
    expect(r).toMatchObject({ id: 'entreno', accion: { texto: 'Empezar ejercicio' } });
    expect(r.texto).toBe('Aún no entrenas hoy. Te faltan 2 días esta semana.');
    expect(siguienteAccion({ ...BASE, ejerciciosHoy: 0, diasEntrenadosSemana: 2 }, 9).texto).toContain('falta 1 día');
    // Meta semanal cumplida: no insiste.
    expect(siguienteAccion({ ...BASE, ejerciciosHoy: 0 }, 9).id).toBe('al-dia');
  });

  test('3: proteína desde las 12:00 si va por debajo de la mitad', () => {
    // Spec 257 (CA-4): con kcal de sobra para la proteína que falta.
    const datos = { ...BASE, proteinas: 40, kcal: 1000 };
    expect(siguienteAccion(datos, 11).id).toBe('al-dia');
    expect(siguienteAccion(datos, 12)).toMatchObject({ id: 'proteina', texto: 'Te faltan 80 g de proteína hoy. Por ejemplo: 3 pechugas de pollo (30 g cada una).' }); // Spec 247
    // Justo en la mitad ya no se sugiere.
    expect(siguienteAccion({ ...BASE, proteinas: 60 }, 14).id).toBe('al-dia');
    // Sin meta de proteína se salta.
    expect(siguienteAccion({ ...datos, metaProteinas: 0 }, 14).id).toBe('al-dia');
  });

  test('4: agua desde las 15:00 si va por debajo de la mitad', () => {
    const datos = { ...BASE, aguaMl: 1000 };
    expect(siguienteAccion(datos, 14).id).toBe('al-dia');
    expect(siguienteAccion(datos, 15)).toMatchObject({ id: 'agua', texto: 'Te faltan 2 L de agua hoy.', accion: { id: 'agua' } });
    expect(siguienteAccion({ ...datos, metaAgua: null }, 18).id).toBe('al-dia');
  });

  test('prioridad: el entreno va antes que la proteína y el agua', () => {
    const r = siguienteAccion({ ...BASE, ejerciciosHoy: 0, diasEntrenadosSemana: 0, proteinas: 0, aguaMl: 0 }, 20);
    expect(r.id).toBe('entreno');
    expect(siguienteAccion({ ...BASE, proteinas: 0, aguaMl: 0, kcal: 1000 }, 20).id).toBe('proteina'); // Spec 257
  });

  test('5: al día', () => {
    expect(siguienteAccion(BASE, 20)).toMatchObject({ id: 'al-dia', accion: { id: 'semana' } });
  });
});

describe('Spec 111, CA-2: comida pendiente y kcal altas', () => {
  test('0 comidas y 0 ml a las 20 h: comida-pendiente con «Registrar comida»', () => {
    const r = siguienteAccion({ ...BASE, comidasHoy: 0, kcal: 0, proteinas: 0, aguaMl: 0 }, 20);
    expect(r).toEqual({
      id: 'comida-pendiente',
      texto: 'Aún no anotas comida hoy.',
      accion: { id: 'comida', texto: 'Registrar comida', icono: 'plus' },
    });
  });

  test('comida-pendiente no depende de la hora y va antes de proteína y agua', () => {
    const datos = { ...BASE, comidasHoy: 0, kcal: 0, proteinas: 0, aguaMl: 0 };
    expect(siguienteAccion(datos, 7).id).toBe('comida-pendiente');
    expect(siguienteAccion({ ...datos, estancado: { nombre: 'X' } }, 20).id).toBe('comida-pendiente');
  });

  test('perfil, regreso y entreno siguen antes que la comida', () => {
    const datos = { ...BASE, comidasHoy: 0, kcal: 0 };
    expect(siguienteAccion({ ...datos, perfilCompleto: false, hayMeta: false }, 20).id).toBe('perfil');
    expect(siguienteAccion({ ...datos, hoyHayActividad: false, diasSinActividad: 4 }, 20).id).toBe('regreso');
    expect(siguienteAccion({ ...datos, ejerciciosHoy: 0, diasEntrenadosSemana: 1 }, 20).id).toBe('entreno');
  });

  test('sin el dato de comidas (o no numérico) la regla no salta', () => {
    expect(siguienteAccion({ ...BASE, comidasHoy: undefined }, 20).id).toBe('al-dia');
    expect(siguienteAccion({ ...BASE, comidasHoy: null }, 20).id).toBe('al-dia');
    expect(siguienteAccion({ ...BASE, comidasHoy: '0' }, 20).id).toBe('al-dia');
  });

  test('9000 kcal de 2950: kcal-alta con «Ver Nutrición», nunca «Vas al día»', () => {
    const r = siguienteAccion({ ...BASE, kcal: 9000, metaKcal: 2950 }, 20);
    expect(r).toEqual({
      id: 'kcal-alta',
      texto: 'Hoy vas por encima de tu meta de calorías.',
      accion: { id: 'nutricion', texto: 'Ver Nutrición', icono: 'pie-chart' },
    });
  });

  test('kcal-alta: borde del 110 % y sin meta', () => {
    expect(siguienteAccion({ ...BASE, kcal: 2200, metaKcal: 2000 }, 20).id).toBe('al-dia');
    expect(siguienteAccion({ ...BASE, kcal: 2201, metaKcal: 2000 }, 20).id).toBe('kcal-alta');
    expect(siguienteAccion({ ...BASE, kcal: 9000, metaKcal: 0 }, 20).id).toBe('al-dia');
    expect(siguienteAccion({ ...BASE, kcal: 9000, metaKcal: undefined }, 20).id).toBe('al-dia');
  });

  test('comidas dentro del margen: al-dia', () => {
    expect(siguienteAccion({ ...BASE, comidasHoy: 3, kcal: 2100, metaKcal: 2000 }, 20)).toMatchObject({
      id: 'al-dia',
      texto: 'Vas al día. Sigue así.',
    });
  });

  test('la frase de entreno usa plural correcto', () => {
    expect(siguienteAccion({ ...BASE, ejerciciosHoy: 0, diasEntrenadosSemana: 2 }, 9).texto).toBe(
      'Aún no entrenas hoy. Te falta 1 día esta semana.'
    );
  });
});


describe('Spec 176 (CA-1): primer entreno', () => {
  const base = { perfilCompleto: true, hayMeta: true, ejerciciosHoy: 0, diasEntrenadosSemana: 0, metaSemanal: 3 };
  it('sin entrenos en el historial sugiere el plan en casa', () => {
    const s = siguienteAccion({ ...base, totalEntrenos: 0 }, 10);
    expect(s.id).toBe('primer-entreno');
    expect(s.accion).toEqual({ id: 'planes', texto: 'Empezar en casa', icono: 'home' });
  });
  it('con historial, o sin el dato, sigue la regla de siempre; con Entreno desmarcado, nunca', () => {
    expect(siguienteAccion({ ...base, totalEntrenos: 4 }, 10).id).toBe('entreno');
    expect(siguienteAccion(base, 10).id).toBe('entreno');
    expect(siguienteAccion({ ...base, totalEntrenos: 0, areas: ['comida'] }, 10).id).not.toBe('primer-entreno');
  });
});

describe('Spec 202: entreno a medias', () => {
  const rc = { id: 'r1', nombre: 'Cuerpo completo', indice: 1, ejercicios: [{ ejercicio: 'Sentadilla' }, { ejercicio: 'Press de banca' }, { ejercicio: 'Remo' }] };
  test('con rutina coherente dice el ejercicio N de M; el botón «Seguir» abre Entrenos', () => {
    const r = siguienteAccion({ ...BASE, entrenoEnCurso: { ejercicio: 'press de banca', rutina: rc } }, 10);
    expect(r).toEqual({
      id: 'entreno-en-curso',
      texto: 'Sigue tu entreno: Cuerpo completo, ejercicio 2 de 3.',
      accion: { id: 'entreno', texto: 'Seguir', icono: 'play' },
    });
  });
  test('sin rutina, o con una rutina que no cuadra, solo el ejercicio', () => {
    expect(siguienteAccion({ ...BASE, entrenoEnCurso: { ejercicio: 'Curl' } }, 10).texto).toBe('Sigue tu entreno: Curl.');
    expect(siguienteAccion({ ...BASE, entrenoEnCurso: { ejercicio: 'Curl', rutina: rc } }, 10).texto).toBe('Sigue tu entreno: Curl.');
    expect(siguienteAccion({ ...BASE, entrenoEnCurso: { ejercicio: 'Remo', rutina: { ...rc, indice: 7 } } }, 10).texto).toBe('Sigue tu entreno: Remo.');
  });
  test('perfil y metas van antes; el regreso queda detrás; sin ejercicio no cuenta', () => {
    const e = { ejercicio: 'Curl' };
    expect(siguienteAccion({ ...BASE, perfilCompleto: false, hayMeta: false, entrenoEnCurso: e }, 10).id).toBe('perfil');
    expect(siguienteAccion({ ...BASE, perfilCompleto: true, metasPendientes: true, entrenoEnCurso: e }, 10).id).toBe('metas');
    expect(siguienteAccion({ ...BASE, hoyHayActividad: false, diasSinActividad: 5, entrenoEnCurso: e }, 10).id).toBe('entreno-en-curso');
    expect(siguienteAccion({ ...BASE, entrenoEnCurso: { ejercicio: '  ' } }, 10).id).not.toBe('entreno-en-curso');
  });
});

describe('Spec 212: contador con superseries', () => {
  test('cada ejercicio de una superserie cuenta una vez, como en el Live Mode', () => {
    // A y B en superserie de 2 rondas (A, B, A, B) y luego C suelto: 3 ejercicios.
    const paso = (ejercicio, extra = {}) => ({ ejercicio, grupoMuscular: 'Pecho', implemento: 'Barra', series: 1, ...extra });
    const rc = {
      id: 'r1',
      nombre: 'Mía',
      indice: 3,
      ejercicios: [
        paso('A', { grupo: 0, ronda: 1, rondas: 2 }),
        paso('B', { grupo: 0, ronda: 1, rondas: 2 }),
        paso('A', { grupo: 0, ronda: 2, rondas: 2 }),
        paso('B', { grupo: 0, ronda: 2, rondas: 2 }),
        paso('C', { series: 3 }),
      ],
    };
    expect(siguienteAccion({ ...BASE, entrenoEnCurso: { ejercicio: 'B', rutina: rc } }, 10).texto).toBe(
      'Sigue tu entreno: Mía, ejercicio 2 de 3.'
    );
    expect(siguienteAccion({ ...BASE, entrenoEnCurso: { ejercicio: 'C', rutina: { ...rc, indice: 4 } } }, 10).texto).toBe(
      'Sigue tu entreno: Mía, ejercicio 3 de 3.'
    );
  });
});
