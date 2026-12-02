/**
 * Spec 112: lenguaje claro. Lógica pura y guardas de texto (CA-1 a CA-5).
 */
import fs from 'fs';
import path from 'path';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CATALOGO_EJERCICIOS_BASE } from '../src/constants/catalogoEjercicios';
import { obtenerIdImagenEjercicio } from '../src/constants/imagenesEjercicios';
import { ETIQUETAS_OBJETIVO, etiquetaObjetivo } from '../src/utils/textosObjetivo';
import { etiquetaMomento } from '../src/utils/textosMomento';
import {
  MAPA_NOMBRES_ANTERIORES,
  coincideBusquedaEjercicio,
  nombreCanonicoEjercicio,
  normalizarTextoEjercicio,
  notaDeEjercicio,
} from '../src/utils/nombresEjercicio';
import {
  historialEjercicio,
  indexarHistoriales,
  normalizarNombre,
  recordsEjercicio,
  ultimaSesionEjercicio,
} from '../src/utils/progresoEjercicio';
import { detectarEstancamiento, ejercicioEstancado, objetivoDeHoy } from '../src/utils/objetivoSerie';
import { nombreDisponible, rutinaDesdeRegistros, validarNombreRutina, resumenNombresRutina } from '../src/utils/rutinas';
import { comidasRecientes } from '../src/utils/comidasRecientes';
import { STORAGE_KEY_NOTAS_EJERCICIO, cargarNotasEjercicio, guardarNotaEjercicio } from '../src/services/storage';
import { DIAS_SEMANA_CORTO } from '../src/utils/dateUtilsLocal';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

const VIEJO = 'Flexiones de pecho (Push-ups)';
const NUEVO = 'Flexiones de pecho';

const reg = (id, ejercicio, fecha, peso, reps = 8, creadoEn = 0) => ({
  id,
  ejercicio,
  fecha,
  grupoMuscular: 'Pecho',
  implemento: 'Corporal',
  series: 1,
  repeticiones: reps,
  creadoEn,
  seriesDetalle: [{ serie: 1, peso, repeticiones: reps }],
});

describe('CA-1: etiquetaObjetivo', () => {
  test.each([
    ['Definición', 'Bajar de peso'],
    ['Mantenimiento', 'Mantener mi peso'],
    ['Volumen', 'Ganar músculo'],
    ['Recomposición', 'Perder grasa y ganar músculo'],
  ])('%s → %s', (valor, etiqueta) => {
    expect(etiquetaObjetivo(valor)).toBe(etiqueta);
  });

  test('un valor desconocido se devuelve tal cual', () => {
    expect(etiquetaObjetivo('Fuerza')).toBe('Fuerza');
    expect(etiquetaObjetivo(undefined)).toBeUndefined();
    expect(etiquetaObjetivo('__proto__')).toBe('__proto__');
    expect(Object.keys(ETIQUETAS_OBJETIVO)).toHaveLength(4);
  });
});

describe('CA-3: etiquetaMomento', () => {
  test('«Post-entreno» se muestra como «Después de entrenar»; los demás igual', () => {
    expect(etiquetaMomento('Post-entreno')).toBe('Después de entrenar');
    ['En ayunas', 'Mediodía', 'Noche'].forEach((m) => expect(etiquetaMomento(m)).toBe(m));
  });
});

describe('CA-4: catálogo en español', () => {
  const PROHIBIDOS = [
    'Pec Deck',
    'Push-ups',
    'Gironde',
    'Chin-ups',
    'Hip thrust',
    'Goblet',
    'OHP',
    'Ab Roller',
    'Russian Twists',
    'Bicycle crunches',
    'Mountain climbers',
  ];

  test('ningún nombre contiene un término de la lista de la tabla I5', () => {
    CATALOGO_EJERCICIOS_BASE.forEach((e) => {
      PROHIBIDOS.forEach((t) => expect(e.nombre.toLowerCase()).not.toContain(t.toLowerCase()));
    });
  });

  test('cada término en inglés queda en sinonimos y el nombre viejo completo en nombresAnteriores', () => {
    const renombrados = CATALOGO_EJERCICIOS_BASE.filter((e) => e.nombresAnteriores);
    // Spec 113: la lista crece; cada nombre viejo resuelve a su nombre actual.
    renombrados.forEach((e) => {
      e.nombresAnteriores.forEach((viejo) => expect(nombreCanonicoEjercicio(viejo)).toBe(e.nombre));
    });
    PROHIBIDOS.forEach((t) => {
      expect(renombrados.some((e) => e.sinonimos.some((s) => s.toLowerCase() === t.toLowerCase()))).toBe(true);
    });
    expect(nombreCanonicoEjercicio(VIEJO)).toBe(NUEVO);
    expect(nombreCanonicoEjercicio('  flexiones DE pecho (push-ups) ')).toBe(NUEVO);
    expect(nombreCanonicoEjercicio('Sentadilla Goblet con mancuerna')).toBe('Sentadilla con mancuerna al pecho');
    expect(nombreCanonicoEjercicio('Mi ejercicio')).toBe('Mi ejercicio');
  });

  test('los nombres normalizados del catálogo son únicos y ningún nombre viejo es el de otro ejercicio', () => {
    const claves = CATALOGO_EJERCICIOS_BASE.map((e) => normalizarTextoEjercicio(e.nombre));
    expect(new Set(claves).size).toBe(claves.length);
    MAPA_NOMBRES_ANTERIORES.forEach((actual, viejo) => {
      expect(claves).not.toContain(viejo);
      expect(claves).toContain(normalizarTextoEjercicio(actual));
    });
    // Un sinónimo suelto no renombra un ejercicio propio.
    expect(nombreCanonicoEjercicio('Pec Deck')).toBe('Pec Deck');
  });

  test('I6: «pajaros», «pec deck», «goblet» y «PUSH-UPS» encuentran sus ejercicios', () => {
    const buscar = (t) => CATALOGO_EJERCICIOS_BASE.filter((e) => coincideBusquedaEjercicio(e, t)).map((e) => e.nombre);
    expect(buscar('pajaros')).toEqual(expect.arrayContaining(['Aperturas inversas en máquina', 'Pájaros posteriores con mancuernas']));
    expect(buscar('pec deck')).toEqual(expect.arrayContaining(['Aperturas en máquina', 'Aperturas inversas en máquina']));
    expect(buscar('goblet')).toEqual(['Sentadilla con mancuerna al pecho']);
    expect(buscar('PUSH-UPS')).toEqual(['Flexiones de pecho']);
    expect(buscar('maquina').length).toBeGreaterThan(5);
    // Un ejercicio propio no tiene sinónimos.
    expect(coincideBusquedaEjercicio({ nombre: 'Remo raro', implemento: 'Barra' }, 'pec deck')).toBe(false);
    expect(coincideBusquedaEjercicio({ nombre: 'Remo raro', implemento: 'Barra' }, '')).toBe(true);
  });
});

describe('B1: un registro viejo cuenta como el ejercicio nuevo', () => {
  const LISTA = [
    reg('1', VIEJO, '2026-10-01', 0, 15, 1),
    reg('2', VIEJO, '2026-10-08', 0, 20, 2),
    reg('3', NUEVO, '2026-10-15', 0, 18, 3),
  ];

  test('historial, récords y última vez juntan los dos nombres', () => {
    expect(normalizarNombre(VIEJO)).toBe(normalizarNombre(NUEVO));
    const historial = historialEjercicio(LISTA, NUEVO);
    expect(historial.map((d) => d.fecha)).toEqual(['2026-10-01', '2026-10-08', '2026-10-15']);
    expect(historialEjercicio(LISTA, VIEJO)).toEqual(historial);
    expect(indexarHistoriales(LISTA).size).toBe(1);
    expect(recordsEjercicio(historial).mejorVolumen).toEqual({ valor: 0, fecha: '2026-10-01' });
    expect(ultimaSesionEjercicio(LISTA, NUEVO)).toMatchObject({ fecha: '2026-10-15', series: [{ peso: 0, repeticiones: 18 }] });
    expect(ultimaSesionEjercicio([LISTA[0]], NUEVO)?.fecha).toBe('2026-10-01');
  });

  test('el objetivo de la serie y el estancamiento usan los dos; Inicio muestra el nombre nuevo', () => {
    const conPeso = [
      reg('a', 'Hip thrust con barra', '2026-11-01', 100, 8, 1),
      reg('b', 'Hip thrust con barra', '2026-11-08', 100, 8, 2),
      reg('c', 'Empuje de cadera con barra', '2026-11-15', 100, 8, 3),
      reg('d', 'Empuje de cadera con barra', '2026-11-22', 100, 8, 4),
    ];
    expect(historialEjercicio(conPeso, 'Empuje de cadera con barra')).toHaveLength(4);
    expect(detectarEstancamiento(historialEjercicio(conPeso, 'Hip thrust con barra'))).toEqual({ sesiones: 3 });
    expect(objetivoDeHoy(ultimaSesionEjercicio(conPeso.slice(0, 2), 'Empuje de cadera con barra'))).toEqual({
      tipo: 'reps',
      series: [{ peso: 100, repeticiones: 9 }],
    });
    expect(ejercicioEstancado(conPeso, '2026-11-25')).toEqual({ nombre: 'Empuje de cadera con barra' });
    const soloViejo = conPeso.map((r) => ({ ...r, ejercicio: 'Hip thrust con barra' }));
    expect(ejercicioEstancado(soloViejo, '2026-11-25')).toEqual({ nombre: 'Empuje de cadera con barra' });
  });

  test('la imagen se encuentra con el nombre viejo', () => {
    expect(obtenerIdImagenEjercicio({ nombre: VIEJO })).toBe('base-pecho-7');
    expect(obtenerIdImagenEjercicio({ nombre: NUEVO })).toBe('base-pecho-7');
  });

  test('una rutina desde registros viejos y nuevos lleva un solo ejercicio con el nombre nuevo', () => {
    const { ejercicios } = rutinaDesdeRegistros([reg('x', VIEJO, '2026-10-01', 0, 10, 1), reg('y', NUEVO, '2026-10-01', 0, 10, 2)]);
    expect(ejercicios).toHaveLength(1);
    expect(ejercicios[0]).toMatchObject({ ejercicio: NUEVO, series: 2 });
    expect(resumenNombresRutina({ ejercicios: [{ ejercicio: VIEJO }, { ejercicio: 'Remo raro' }] })).toBe(
      `${NUEVO}, Remo raro`
    );
  });

  test('una comida y una rutina con cualquier otro nombre no cambian', () => {
    ['Pollo con arroz', 'Torso A', '  Café   con leche ', 'Ensalada César'].forEach((n) => {
      expect(normalizarNombre(n)).toBe(normalizarTextoEjercicio(n));
    });
    expect(normalizarNombre('Ensalada César')).toBe('ensalada cesar');
    expect(validarNombreRutina('Torso A', [{ id: 'r1', nombre: 'torso a' }])).toMatchObject({ valido: false });
    expect(nombreDisponible('Torso', [{ id: 'r1', nombre: 'Torso' }])).toBe('Torso 2');
    const comidas = comidasRecientes(
      [
        { id: '1', nombre: 'Pollo con arroz', fecha: '2026-11-01', calorias: 500, creadoEn: 2 },
        { id: '2', nombre: 'pollo con arroz', fecha: '2026-10-01', calorias: 400, creadoEn: 1 },
      ],
      '2026-11-02'
    );
    expect(comidas.map((c) => c.nombre)).toEqual(['Pollo con arroz']);
  });
});

describe('B1: notas guardadas con el nombre viejo', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => jest.restoreAllMocks());

  const claveVieja = normalizarTextoEjercicio(VIEJO);
  const claveNueva = normalizarTextoEjercicio(NUEVO);

  test('la nota de la clave vieja se sigue viendo; si existen las dos, gana la nueva', () => {
    expect(notaDeEjercicio({ [claveVieja]: { texto: 'Vieja' } }, NUEVO)).toEqual({ texto: 'Vieja' });
    expect(notaDeEjercicio({ [claveVieja]: { texto: 'Vieja' } }, VIEJO)).toEqual({ texto: 'Vieja' });
    expect(notaDeEjercicio({ [claveVieja]: { texto: 'Vieja' }, [claveNueva]: { texto: 'Nueva' } }, NUEVO)).toEqual({
      texto: 'Nueva',
    });
    expect(notaDeEjercicio({ 'remo raro': { texto: 'R' } }, 'Remo raro')).toEqual({ texto: 'R' });
    expect(notaDeEjercicio({}, NUEVO)).toBeNull();
    expect(notaDeEjercicio(null, NUEVO)).toBeNull();
  });

  test('guardar usa la clave nueva y quita la vieja; borrar no hace reaparecer la vieja', async () => {
    await AsyncStorage.setItem(
      STORAGE_KEY_NOTAS_EJERCICIO,
      JSON.stringify({ [claveVieja]: { texto: 'Vieja', actualizada: '2026-01-01' }, otra: { texto: 'O', actualizada: '2026-01-01' } })
    );
    // Leer no reescribe nada.
    expect(notaDeEjercicio(await cargarNotasEjercicio(), NUEVO)?.texto).toBe('Vieja');
    expect(Object.keys(JSON.parse(await AsyncStorage.getItem(STORAGE_KEY_NOTAS_EJERCICIO)))).toEqual([claveVieja, 'otra']);

    const tras = await guardarNotaEjercicio(NUEVO, 'Codos pegados');
    expect(Object.keys(tras).sort()).toEqual([claveNueva, 'otra'].sort());
    expect(notaDeEjercicio(tras, VIEJO)?.texto).toBe('Codos pegados');

    const borrada = await guardarNotaEjercicio(NUEVO, '');
    expect(notaDeEjercicio(borrada, NUEVO)).toBeNull();
    expect(Object.keys(borrada)).toEqual(['otra']);
  });
});

describe('I4: días de la semana', () => {
  test('una sola constante de lunes a domingo con «Mi»', () => {
    expect(DIAS_SEMANA_CORTO).toEqual(['L', 'M', 'Mi', 'J', 'V', 'S', 'D']);
  });
});

// Guardas de texto (M12: sin __tests__ ni comentarios).
const RAIZ = path.join(process.cwd(), 'src');
const archivos = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const ruta = path.join(dir, d.name);
    if (d.isDirectory()) return archivos(ruta);
    return /\.(js|jsx)$/.test(d.name) ? [ruta] : [];
  });
const sinComentarios = (codigo) => codigo.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
const FUENTES = archivos(RAIZ).map((ruta) => ({ ruta: path.relative(RAIZ, ruta).split(path.sep).join('/'), codigo: sinComentarios(fs.readFileSync(ruta, 'utf8')) }));
const conTexto = (re, filtro = () => true) => FUENTES.filter((f) => filtro(f.ruta) && re.test(f.codigo)).map((f) => f.ruta);

describe('guardas de texto', () => {
  test('CA-1: en components/ los objetivos solo aparecen como id, clave o comparación', () => {
    const lineas = FUENTES.filter((f) => f.ruta.startsWith('components'))
      .flatMap((f) => f.codigo.split('\n').map((l) => ({ ruta: f.ruta, l })))
      .filter(({ l }) => /(^|[^A-Za-z])(Definición|Recomposición|Mantenimiento|Volumen)/.test(l));
    const permitidas = lineas.filter(
      ({ l }) =>
        /id: '|=== '|\['Definición', 'Volumen'\]|objetivo: '(Recomposición|Volumen)'|etiquetaObjetivo\(item\.objetivo \|\| 'Mantenimiento'\)/.test(l) ||
        // «Volumen» como volumen de carga (I3).
        /etiqueta[:=] ?["']Volumen["']|titulo: 'Volumen', nombre: 'Volumen'/.test(l)
    );
    expect(lineas.filter((x) => !permitidas.includes(x))).toEqual([]);
  });

  test('CA-2: el alta no tiene jerga', () => {
    expect(conTexto(/punto cero|INICIAL BASE|IMC REF\.|PRIORIZAR/, (r) => r.startsWith('components/onboarding'))).toEqual([]);
  });

  test('CA-3 y CA-5: sin «CARBOS», «Post-entreno» visible ni «Empezar entreno»', () => {
    expect(conTexto(/CARBOS/)).toEqual([]);
    expect(conTexto(/Empezar entreno/)).toEqual([]);
    // «Post-entreno» solo como valor guardado (lista de momentos, sugerencia por hora y el mapa de etiquetas).
    expect(conTexto(/Post-entreno/)).toEqual(['components/cambioFisico/base.js', 'utils/textosMomento.js']);
  });

  test('CA-6: ningún placeholder «0» ni «—» fijo en los campos citados', () => {
    const citados = [
      'components/ModalComidaManual.jsx',
      'components/cambioFisico/ModalAnotarPeso.jsx',
      'components/cambioFisico/ModalPesoObjetivo.jsx',
      'components/ModalMetaNutricion.jsx',
      'components/ModalAnalisisComida.jsx',
      'components/onboarding/CampoNumeroAlta.jsx',
    ];
    expect(conTexto(/placeholder=["{]'?(0|—)'?["}]/, (r) => citados.includes(r))).toEqual([]);
    const live = FUENTES.find((f) => f.ruta === 'components/LiveModeModal.jsx').codigo;
    expect(live).not.toMatch(/return '0';/);
  });
});
