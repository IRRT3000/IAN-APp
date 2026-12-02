/**
 * Spec 113: catálogo sin palabras en inglés (CA-2) y objetivo con su etiqueta en los prompts (CA-3).
 * CA-1 (campo grande en la web) se comprueba con Playwright.
 */
import { CATALOGO_EJERCICIOS_BASE } from '../src/constants/catalogoEjercicios';
import {
  MAPA_NOMBRES_ANTERIORES,
  coincideBusquedaEjercicio,
  nombreCanonicoEjercicio,
  normalizarTextoEjercicio,
} from '../src/utils/nombresEjercicio';
import { historialEjercicio, indexarHistoriales, recordsEjercicio } from '../src/utils/progresoEjercicio';
import * as gemini from '../src/services/gemini';
import { construirContextoConsejo, construirPromptConsejo } from '../src/utils/consejoDiario';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('../src/services/apiKeyStorage', () => ({
  ...jest.requireActual('../src/services/apiKeyStorage'),
  cargarApiKeyGemini: async () => 'CLAVE_DE_PRUEBA_1234567890abcdef',
}));

const CAMBIOS = [
  ['Bird Dog en colchoneta', 'Cuadrupedia con brazo y pierna alternos'],
  ['Crunches abdominales tradicionales', 'Abdominales cortos en el suelo'],
  ['Crunches en máquina sentada', 'Abdominales en máquina sentado'],
  ['Crunches en polea alta arrodillado', 'Abdominales en polea alta de rodillas'],
  ['Face pull en polea alta', 'Jalón a la cara en polea alta'],
  ['Step-ups con mancuernas sobre banco', 'Subidas al banco con mancuernas'],
  ['Curl spider en banco inclinado', 'Curl araña en banco inclinado'],
  ['Press en máquina Smith', 'Press en máquina guiada'],
  ['Press militar en máquina Smith', 'Press militar en máquina guiada'],
  ['Sentadilla Hack en máquina', 'Sentadilla en máquina inclinada'],
  ['Curl predicador en banco Scott con barra Z', 'Curl predicador con barra Z'],
];
const PROHIBIDOS = ['Bird', 'Crunch', 'Face pull', 'Step-up', 'spider', 'Smith', 'Hack', 'Scott'];

describe('CA-2: catálogo', () => {
  test('ningún nombre contiene una palabra en inglés de la lista', () => {
    CATALOGO_EJERCICIOS_BASE.forEach((e) => {
      PROHIBIDOS.forEach((t) => expect(e.nombre.toLowerCase()).not.toContain(t.toLowerCase()));
    });
  });

  test.each(CAMBIOS)('«%s» resuelve a «%s»', (viejo, nuevo) => {
    const ejercicio = CATALOGO_EJERCICIOS_BASE.find((e) => e.nombre === nuevo);
    expect(ejercicio).toBeDefined();
    expect(ejercicio.nombresAnteriores).toContain(viejo);
    expect(nombreCanonicoEjercicio(viejo)).toBe(nuevo);
    expect(nombreCanonicoEjercicio(viejo.toUpperCase())).toBe(nuevo);
  });

  test('«Smith» queda en sinonimos de los dos press en máquina guiada', () => {
    ['Press en máquina guiada', 'Press militar en máquina guiada'].forEach((n) => {
      expect(CATALOGO_EJERCICIOS_BASE.find((e) => e.nombre === n).sinonimos).toContain('Smith');
    });
  });

  test('los nombres siguen siendo únicos y ningún nombre viejo choca con uno actual', () => {
    const actuales = CATALOGO_EJERCICIOS_BASE.map((e) => normalizarTextoEjercicio(e.nombre));
    expect(new Set(actuales).size).toBe(actuales.length);
    [...MAPA_NOMBRES_ANTERIORES.keys()].forEach((viejo) => expect(actuales).not.toContain(viejo));
  });

  test.each([
    ['smith', ['Press en máquina guiada', 'Press militar en máquina guiada']],
    ['crunch', ['Abdominales cortos en el suelo', 'Abdominales en máquina sentado', 'Abdominales en polea alta de rodillas']],
    ['face pull', ['Jalón a la cara en polea alta']],
  ])('buscar «%s» encuentra el ejercicio', (busqueda, esperados) => {
    const encontrados = CATALOGO_EJERCICIOS_BASE.filter((e) => coincideBusquedaEjercicio(e, busqueda)).map(
      (e) => e.nombre
    );
    esperados.forEach((n) => expect(encontrados).toContain(n));
  });

  test('un registro con el nombre viejo se agrupa con el nuevo en historial y récords', () => {
    const reg = (id, ejercicio, fecha, peso) => ({
      id,
      ejercicio,
      fecha,
      grupoMuscular: 'Hombro',
      implemento: 'Polea',
      series: 1,
      repeticiones: 15,
      creadoEn: Number(id),
      seriesDetalle: [{ serie: 1, peso, repeticiones: 15 }],
    });
    const lista = [
      reg('1', 'Face pull en polea alta', '2026-11-01', 20),
      reg('2', 'Jalón a la cara en polea alta', '2026-11-08', 25),
    ];
    const historial = historialEjercicio(lista, 'Jalón a la cara en polea alta');
    expect(historial.map((d) => d.fecha)).toEqual(['2026-11-01', '2026-11-08']);
    expect(indexarHistoriales(lista).size).toBe(1);
    expect(recordsEjercicio(historial).mejorVolumen.fecha).toBe('2026-11-08');
  });
});

const PERFIL = {
  nombre: 'Prueba',
  sexo: 'Hombre',
  fechaNacimiento: '1996-05-10',
  alturaCm: 178,
  pesoKgBase: 80,
  objetivo: 'Definición',
  onboardingCompletado: true,
};
const ENTORNO = { ahora: () => 0, esperar: async () => {}, aleatorio: () => 0.5 };
const fetchSimulado = () =>
  jest.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => ({ candidates: [{ content: { parts: [{ text: '{}' }] } }] }),
  }));
const promptEnviado = () => {
  expect(global.fetch).toHaveBeenCalled();
  const partes = JSON.parse(global.fetch.mock.calls[0][1].body).contents[0].parts;
  return partes.map((p) => p.text || '').join('\n');
};
const comprobarEtiqueta = (texto) => {
  expect(texto).toContain('Bajar de peso');
  expect(texto).not.toContain('Definición');
};

describe('CA-3: el objetivo se manda con su etiqueta', () => {
  beforeEach(() => {
    gemini.__reiniciarEstadoGeminiParaTests();
    global.fetch = fetchSimulado();
  });
  afterEach(() => {
    jest.restoreAllMocks();
    delete global.fetch;
  });

  test.each([
    ['perfil completo', PERFIL],
    ['sin perfil', { objetivo: 'Definición' }],
  ])('comida por texto (%s)', async (_caso, perfil) => {
    await gemini.analizarComidaPorTexto('Pollo con arroz', 'Comida', { perfilUsuario: perfil, entorno: ENTORNO }).catch(() => {});
    comprobarEtiqueta(promptEnviado());
  });

  test('comida por foto', async () => {
    await gemini
      .analizarComidaConGemini('AAAA', 'Comida', { perfilUsuario: PERFIL, entorno: ENTORNO })
      .catch(() => {});
    comprobarEtiqueta(promptEnviado());
  });

  test('comparación de cambio físico', async () => {
    await gemini
      .compararCambioFisicoConGemini(
        {
          registroActual: { fecha: '2026-11-29', objetivo: 'Definición', pesoKg: 80 },
          registroAnterior: { fecha: '2026-11-01', pesoKg: 81 },
          imagenesActualesBase64: ['AAAA'],
          perfilUsuario: PERFIL,
        },
        { entorno: ENTORNO }
      )
      .catch(() => {});
    comprobarEtiqueta(promptEnviado());
  });

  test.each([true, false])('análisis de cambio físico (sinPerfil=%s)', (sinPerfil) => {
    comprobarEtiqueta(gemini.construirPromptCambioFisico({ objetivo: 'Definición', sinPerfil, pesoKg: 80 }, 1));
  });

  test('consejo del día', async () => {
    const contexto = construirContextoConsejo({
      fechaHoy: '2026-11-29',
      resumenAnual: {},
      hoy: { ejercicios: 0 },
      metas: {},
      perfil: { objetivo: 'Definición' },
      hora: 9,
    });
    expect(contexto.objetivo).toBe('Definición');
    comprobarEtiqueta(construirPromptConsejo(contexto));
    await gemini.pedirConsejoDelDiaConGemini(contexto, { entorno: ENTORNO }).catch(() => {});
    comprobarEtiqueta(promptEnviado());
  });
});
