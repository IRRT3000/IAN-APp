/**
 * Spec 121: tipos de serie, RPE y peso corporal asistido. Lógica pura (CA-1, CA-2, CA-4, CA-7).
 */
import {
  RPE_VALORES,
  cuentaParaRecords,
  esRpeValido,
  etiquetaCirculoSerie,
  opcionalesValidos,
  pesoEfectivo,
  quitarOpcionalesInvalidos,
  sanearCamposSerie,
  sufijoDetalleSerie,
  textoPesoSerie,
  textoRpe,
} from '../src/utils/tipoSerie';
import {
  estimar1RM,
  historialEjercicio,
  registroEsRecord,
  resumirSeries,
  seriesCompletasDeRegistro,
  seriesDeRegistro,
  ultimaSesionEjercicio,
} from '../src/utils/progresoEjercicio';
import { motivoValorRaro, prepararSeriesParaGuardar } from '../src/utils/validacionSeries';
import { detectarEstancamiento, objetivoDeHoy } from '../src/utils/objetivoSerie';
import { rutinaDesdeRegistros } from '../src/utils/rutinas';
import { resumenParaCompartir } from '../src/utils/tarjetaCompartir';
import { csvMes } from '../src/utils/csvMes';
import { resumenSeriesCorto } from '../src/components/entrenamientos/TarjetaUltimaSesion';
import { GLOSARIO } from '../src/constants/glosario';
import { construirContextoSesion, construirPromptAnalisisSesion } from '../src/utils/analisisSesion';
import { datosInformeMes } from '../src/utils/informeMes';

const CALENTAMIENTO_Y_TRABAJO = {
  id: 'b1',
  ejercicio: 'Press de banca',
  implemento: 'Barra',
  fecha: '2026-11-20',
  creadoEn: 1,
  series: 3,
  seriesDetalle: [
    { serie: 1, peso: 40, repeticiones: 10, tipo: 'calentamiento' },
    { serie: 2, peso: 80, repeticiones: 5 },
    { serie: 3, peso: 80, repeticiones: 5, rpe: 8 },
  ],
};
const DOMINADA_ASISTIDA = {
  id: 'd1',
  ejercicio: 'Dominadas',
  implemento: 'Corporal',
  fecha: '2026-11-21',
  creadoEn: 2,
  series: 1,
  seriesDetalle: [{ serie: 1, peso: 40, repeticiones: 10, asistida: true }],
};

describe('CA-1: saneo de los opcionales', () => {
  test('conserva los válidos y quita los no válidos', () => {
    expect(opcionalesValidos({ tipo: 'dropset', rpe: 7.5, asistida: true }, { corporal: true })).toEqual({
      tipo: 'dropset',
      rpe: 7.5,
      asistida: true,
    });
    expect(opcionalesValidos({ tipo: 'x', rpe: 11, asistida: 'sí' }, { corporal: true })).toEqual({});
    expect(opcionalesValidos({ rpe: 7.3 })).toEqual({});
    expect(opcionalesValidos({ rpe: '8' })).toEqual({});
    expect(opcionalesValidos({ tipo: 'normal' })).toEqual({});
  });

  test('la asistida solo vale en peso corporal', () => {
    expect(opcionalesValidos({ asistida: true }, { corporal: false })).toEqual({});
    expect(quitarOpcionalesInvalidos({ peso: 20, asistida: true }, { corporal: false })).toEqual({ peso: 20 });
  });

  test('RPE de 6 a 10 en pasos de 0,5', () => {
    expect(RPE_VALORES).toEqual([6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10]);
    [6, 8.5, 10].forEach((n) => expect(esRpeValido(n)).toBe(true));
    [5.5, 10.5, 7.3, NaN, Infinity, '8', null].forEach((n) => expect(esRpeValido(n)).toBe(false));
  });

  test('sanearCamposSerie nunca escribe tipo normal ni claves nuevas en una serie antigua', () => {
    expect(sanearCamposSerie({ serie: 2, peso: '60', repeticiones: '8' }, 1)).toEqual({ serie: 2, peso: 60, repeticiones: 8 });
    expect(sanearCamposSerie({ peso: 60, repeticiones: 8, tipo: 'normal', hecha: true }, 0)).toEqual({
      serie: 1,
      peso: 60,
      repeticiones: 8,
    });
  });

  test('quitarOpcionalesInvalidos no toca el peso, las reps ni otras claves', () => {
    const vieja = { serie: 1, peso: '62,5', repeticiones: 8, otra: 'x' };
    expect(quitarOpcionalesInvalidos(vieja)).toEqual(vieja);
    expect(quitarOpcionalesInvalidos({ ...vieja, tipo: 'x', rpe: 11 })).toEqual(vieja);
  });

  test('prepararSeriesParaGuardar copia los opcionales válidos y nunca `hecha`', () => {
    const r = prepararSeriesParaGuardar(
      [
        { serie: 1, peso: '40', repeticiones: '10', tipo: 'calentamiento', hecha: true },
        { serie: 2, peso: '', repeticiones: '8', asistida: true, rpe: 9, tipo: 'x' },
      ],
      { corporal: true }
    );
    expect(r.series).toEqual([
      { serie: 1, peso: 40, repeticiones: 10, tipo: 'calentamiento' },
      { serie: 2, peso: 0, repeticiones: 8, rpe: 9, asistida: true },
    ]);
  });
});

describe('CA-2: cálculos', () => {
  test('el calentamiento no cuenta para máximo, volumen ni 1RM; las 3 series sí se ven', () => {
    const series = seriesDeRegistro(CALENTAMIENTO_Y_TRABAJO);
    expect(series).toEqual([
      { peso: 80, repeticiones: 5 },
      { peso: 80, repeticiones: 5 },
    ]);
    const r = resumirSeries(series);
    expect(r.pesoMaximo).toBe(80);
    expect(r.volumen).toBe(800);
    expect(r.mejor1RM).toBe(93.5);
    expect(estimar1RM(80, 5)).toBe(93.5);
    expect(seriesCompletasDeRegistro(CALENTAMIENTO_Y_TRABAJO)).toHaveLength(3);
    expect(seriesCompletasDeRegistro(CALENTAMIENTO_Y_TRABAJO)[0].tipo).toBe('calentamiento');
    expect(seriesCompletasDeRegistro(CALENTAMIENTO_Y_TRABAJO)[2].rpe).toBe(8);
  });

  test('una serie asistida cuenta 0 kg', () => {
    expect(pesoEfectivo({ peso: 40, asistida: true })).toBe(0);
    expect(seriesDeRegistro(DOMINADA_ASISTIDA)).toEqual([{ peso: 0, repeticiones: 10 }]);
    const r = resumirSeries(seriesDeRegistro(DOMINADA_ASISTIDA));
    expect(r.pesoMaximo).toBe(0);
    expect(r.volumen).toBe(0);
  });

  test('un registro con solo calentamientos no da récord ni días en el historial', () => {
    const soloCal = {
      ...CALENTAMIENTO_Y_TRABAJO,
      id: 'c',
      fecha: '2026-11-25',
      seriesDetalle: [{ serie: 1, peso: 200, repeticiones: 5, tipo: 'calentamiento' }],
    };
    expect(seriesDeRegistro(soloCal)).toEqual([]);
    expect(registroEsRecord([CALENTAMIENTO_Y_TRABAJO], soloCal)).toBe(false);
    expect(historialEjercicio([CALENTAMIENTO_Y_TRABAJO, soloCal], 'Press de banca').map((d) => d.fecha)).toEqual([
      '2026-11-20',
    ]);
  });

  test('el estancamiento no cuenta los días de solo calentamiento', () => {
    const dia = (fecha, peso, tipo) => ({
      id: fecha,
      ejercicio: 'Remo',
      implemento: 'Barra',
      fecha,
      seriesDetalle: [{ serie: 1, peso, repeticiones: 5, ...(tipo ? { tipo } : {}) }],
    });
    const lista = [
      dia('2026-11-01', 100),
      dia('2026-11-02', 110),
      dia('2026-11-03', 40, 'calentamiento'),
      dia('2026-11-04', 40, 'calentamiento'),
      dia('2026-11-05', 40, 'calentamiento'),
    ];
    // Con los días de calentamiento como sesiones en 0 serían 3 «sin mejorar»; sin ellos solo hay 2 días.
    expect(historialEjercicio(lista, 'Remo')).toHaveLength(2);
    expect(detectarEstancamiento(historialEjercicio(lista, 'Remo'))).toBeNull();
  });

  test('motivoValorRaro ignora el calentamiento y no compara la asistida con el máximo', () => {
    expect(motivoValorRaro([{ peso: 600, repeticiones: 5, tipo: 'calentamiento' }])).toBeNull();
    expect(motivoValorRaro([{ peso: 100, repeticiones: 5, asistida: true }], { pesoMaximoPrevio: 40 })).toBeNull();
    expect(motivoValorRaro([{ peso: 600, repeticiones: 5 }])).not.toBeNull();
  });

  test('ultimaSesion: seriesTodas con tipo y series solo con las que cuentan; el objetivo usa las que cuentan', () => {
    const u = ultimaSesionEjercicio([CALENTAMIENTO_Y_TRABAJO], 'Press de banca');
    expect(u.seriesTodas).toEqual([
      { peso: 40, repeticiones: 10, tipo: 'calentamiento' },
      { peso: 80, repeticiones: 5 },
      { peso: 80, repeticiones: 5, rpe: 8 },
    ]);
    expect(u.series).toEqual([
      { peso: 80, repeticiones: 5 },
      { peso: 80, repeticiones: 5 },
    ]);
    expect(u.implemento).toBe('Barra');
    expect(objetivoDeHoy(u).series).toHaveLength(2);
  });

  test('rutinaDesdeRegistros cuenta las 3 series y toma las reps de la primera que cuenta', () => {
    const { ejercicios } = rutinaDesdeRegistros([CALENTAMIENTO_Y_TRABAJO]);
    expect(ejercicios[0]).toMatchObject({ series: 3, repeticiones: 5 });
  });
});

describe('CA-4: textos', () => {
  test('textoPesoSerie', () => {
    expect(textoPesoSerie({ peso: 0 }, { corporal: true })).toBe('Mi peso');
    expect(textoPesoSerie({ peso: '' }, { corporal: true })).toBe('Mi peso');
    expect(textoPesoSerie({ peso: 10 }, { corporal: true })).toBe('Mi peso + 10 kg');
    expect(textoPesoSerie({ peso: 20, asistida: true }, { corporal: true })).toBe('Mi peso − 20 kg');
    expect(textoPesoSerie({ peso: 60 })).toBe('60 kg');
    expect(textoPesoSerie({ peso: 62.5 })).toBe('62,5 kg');
  });

  test('RPE «@ 8» y «@ 7,5»', () => {
    expect(textoRpe({ rpe: 8 })).toBe('@ 8');
    expect(textoRpe({ rpe: 7.5 })).toBe('@ 7,5');
    expect(textoRpe({ rpe: 11 })).toBe('');
    expect(textoRpe({})).toBe('');
  });

  test('etiqueta del círculo (B5): nunca dice «hecha» de más', () => {
    expect(etiquetaCirculoSerie({ serie: 2 })).toBe('Serie 2 hecha');
    expect(etiquetaCirculoSerie({ serie: 2, tipo: 'calentamiento' })).toBe('Serie 2 hecha, calentamiento');
    expect(etiquetaCirculoSerie({ serie: 3, tipo: 'fallo' })).toBe('Serie 3 hecha, al fallo');
    expect(etiquetaCirculoSerie({ serie: 2, tipo: 'calentamiento' }, { edicion: true })).toBe('Serie 2, calentamiento');
    expect(etiquetaCirculoSerie({ serie: 2 }, { edicion: true })).toBe('Serie 2');
  });

  test('«La última vez» con peso corporal y RPE', () => {
    expect(
      resumenSeriesCorto(
        [
          { peso: 0, repeticiones: 12 },
          { peso: 10, repeticiones: 8 },
          { peso: 20, repeticiones: 6, asistida: true, rpe: 9 },
        ],
        { corporal: true }
      )
    ).toBe('Mi peso × 12 · Mi peso + 10 kg × 8 · Mi peso − 20 kg × 6 @ 9');
    expect(resumenSeriesCorto([{ peso: 60, repeticiones: 8, rpe: 8 }, { peso: 60, repeticiones: 8 }])).toBe(
      '60 × 8 @ 8 · 60 × 8 kg'
    );
  });

  test('compartir usa la mejor serie que cuenta y el texto de peso corporal', () => {
    const { filas } = resumenParaCompartir({ registros: [CALENTAMIENTO_Y_TRABAJO, DOMINADA_ASISTIDA] });
    expect(filas[0].detalle).toBe('80 kg × 5');
    expect(filas[1].detalle).toBe('Mi peso − 40 kg × 10');
  });

  test('CSV: el detalle lleva el tipo o la asistida y el valor, el peso escrito', () => {
    const csv = csvMes({ mes: '2026-11', entrenamientos: [CALENTAMIENTO_Y_TRABAJO, DOMINADA_ASISTIDA] });
    expect(csv).toContain('Press de banca serie 1 (calentamiento),40 x 10');
    expect(csv).toContain('Press de banca serie 2,80 x 5');
    expect(csv).toContain('Dominadas serie 1 (asistida),40 x 10');
    expect(sufijoDetalleSerie({ tipo: 'fallo', asistida: true }, { corporal: true })).toBe(' (al fallo, asistida)');
  });

  test('cuentaParaRecords', () => {
    expect(cuentaParaRecords({})).toBe(true);
    expect(cuentaParaRecords({ tipo: 'dropset' })).toBe(true);
    expect(cuentaParaRecords({ tipo: 'calentamiento' })).toBe(false);
  });
});

describe('CA-7: glosario', () => {
  test('tiene las 6 entradas nuevas con su texto', () => {
    ['calentamiento', 'dropset', 'fallo', 'rpe', 'pc', 'superserie'].forEach((clave) => {
      const t = GLOSARIO.find((g) => g.clave === clave);
      expect(t).toBeTruthy();
      expect(t.explicacion.length).toBeGreaterThan(20);
    });
  });
});

describe('revisión de código', () => {
  test('el análisis de la sesión cuenta los calentamientos y dice «peso corporal − 40 kg»', () => {
    const fecha = '2026-11-21';
    const delDia = [{ ...CALENTAMIENTO_Y_TRABAJO, fecha }, DOMINADA_ASISTIDA];
    const c = construirContextoSesion(delDia, delDia, fecha);
    expect(c.totalSeries).toBe(4);
    expect(c.volumen).toBe(800);
    expect(c.ejercicios[0].series[0]).toEqual({ peso: 40, reps: 10, calentamiento: true });
    expect(c.ejercicios[1].series[0]).toEqual({ peso: 40, reps: 10, asistida: true });
    const prompt = construirPromptAnalisisSesion(c);
    expect(prompt).toContain('40 kg × 10 (calentamiento)');
    expect(prompt).toMatch(/peso corporal − 40\skg × 10/);
  });

  test('compartir cuenta un ejercicio una vez por nombre (una superserie guarda un registro por ronda)', () => {
    const ronda = (id, peso) => ({ ...CALENTAMIENTO_Y_TRABAJO, id, seriesDetalle: [{ serie: 1, peso, repeticiones: 5 }], series: 1 });
    const r = resumenParaCompartir({ registros: [ronda('a', 80), ronda('b', 85), DOMINADA_ASISTIDA], idsRecord: new Set(['b']) });
    expect(r.ejercicios).toBe(2);
    expect(r.filas).toHaveLength(2);
    expect(r.filas[0]).toMatchObject({ id: 'a', detalle: '85 kg × 5', record: true });
    expect(r.series).toBe(3);
  });

  test('el informe cuenta un ejercicio una vez por nombre y día', () => {
    const d = datosInformeMes({
      mes: '2026-11',
      entrenamientos: [
        { fecha: '2026-11-02', ejercicio: 'Remo' },
        { fecha: '2026-11-02', ejercicio: 'Remo' },
        { fecha: '2026-11-02', ejercicio: 'Remo' },
        { fecha: '2026-11-03', ejercicio: 'Curl' },
        { fecha: '2026-11-04', ejercicio: 'Curl' },
      ],
    });
    expect(d.entrenos.top.map((t) => [t.nombre, t.veces])).toEqual([
      ['Curl', 2],
      ['Remo', 1],
    ]);
  });

  test('sin objetivo de hoy si la última vez hubo series asistidas', () => {
    const u = ultimaSesionEjercicio([DOMINADA_ASISTIDA], 'Dominadas');
    expect(u.series).toEqual([{ peso: 0, repeticiones: 10 }]);
    expect(objetivoDeHoy(u)).toBeNull();
    const sinAyuda = { ...DOMINADA_ASISTIDA, seriesDetalle: [{ serie: 1, peso: 0, repeticiones: 10 }] };
    expect(objetivoDeHoy(ultimaSesionEjercicio([sinAyuda], 'Dominadas'))).not.toBeNull();
  });

  test('quitarOpcionalesInvalidos convierte una entrada que no es objeto en {}', () => {
    expect(quitarOpcionalesInvalidos(null)).toEqual({});
    expect(quitarOpcionalesInvalidos(3)).toEqual({});
  });
});
