/**
 * Tests de los hooks extraídos en la Spec 022 (CA-4, enmendado con los nombres reales).
 */
import '../test-utils/setupComponentes';
import { act, renderHook } from '@testing-library/react-native';
import * as storage from '../src/services/storage';
import * as gemini from '../src/services/gemini';
import * as accesibilidad from '../src/utils/accesibilidad';
import { useDerivadosOnboarding } from '../src/components/onboarding/useDerivadosOnboarding';
import { useAccionesOnboarding } from '../src/components/onboarding/useAccionesOnboarding';
import { useAccionesCambioFisico } from '../src/components/cambioFisico/useAccionesCambioFisico';

const AHORA = new Date(2026, 10, 23, 10, 0, 0);
const sv = (valor) => ({ value: valor });

/** Dependencias por defecto: cualquier clave no indicada es un jest.fn(). */
const conDefectos = (valores) =>
  new Proxy(valores, {
    get: (obj, clave) => {
      if (!(clave in obj)) obj[clave] = jest.fn();
      return obj[clave];
    },
    has: () => true,
    ownKeys: (obj) => Reflect.ownKeys(obj),
  });

const depsDerivados = (extra = {}) => ({
  anioActual: 2026,
  anioNac: 1996,
  mesNac: 5,
  diaNac: 10,
  anioInicio: 2024,
  mesInicio: 2,
  diaInicio: 1,
  estaturaCm: 175,
  pesoInicialKg: 70,
  objetivo: 'Recomposición',
  escena: 4,
  edadPulseSV: sv(1),
  imcProgressSV: sv(0.45),
  metricaPulseSV: sv(1),
  ...extra,
});

beforeEach(() => {
  jest.useFakeTimers({ now: AHORA, doNotFake: ['nextTick', 'queueMicrotask'] });
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('useDerivadosOnboarding: edad e IMC', () => {
  test.each([
    [175, 70, 22.9, 'Es una referencia general; no mide músculo ni grasa.'],
    [170, 50, 17.3, 'Es una referencia general; no mide músculo ni grasa.'],
    [180, 100, 30.9, 'Es una referencia general; no mide músculo ni grasa.'],
  ])('%i cm y %i kg → IMC %f (%s)', async (estaturaCm, pesoInicialKg, imc, clasificacion) => {
    const { result } = await renderHook(() => useDerivadosOnboarding(depsDerivados({ estaturaCm, pesoInicialKg })));
    expect(result.current.imcCalculado).toBe(imc);
    expect(result.current.clasificacionImc).toBe(clasificacion);
  });

  test.each([
    [1996, 5, 10, 30],
    [2000, 11, 23, 26],
    [2000, 11, 24, 25],
  ])('nacido el %i-%i-%i tiene %i años al 2026-11-23', async (anioNac, mesNac, diaNac, edad) => {
    const { result } = await renderHook(() => useDerivadosOnboarding(depsDerivados({ anioNac, mesNac, diaNac })));
    expect(result.current.edadCalculada).toBe(edad);
  });

  // Spec 095 (B1): el día ya no se recorta en silencio; el 31 de febrero lo avisa la validación.
  test('el día de nacimiento no se recorta en silencio (31 de febrero sigue siendo 31)', async () => {
    const { result } = await renderHook(() => useDerivadosOnboarding(depsDerivados({ anioNac: 2001, mesNac: 2, diaNac: 31 })));
    expect(result.current.fechaNacimientoYYYYMMDD).toBe('2001-02-31');
    expect(result.current.diaSeguro).toBe(28);
  });

  test('Spec 095: sin datos, fechas, edad, IMC, antigüedad y objetivo quedan vacíos', async () => {
    const vacio = { anioNac: null, mesNac: null, diaNac: null, anioInicio: null, mesInicio: null, diaInicio: null, estaturaCm: null, pesoInicialKg: null, objetivo: null };
    const { result } = await renderHook(() => useDerivadosOnboarding(depsDerivados(vacio)));
    expect(result.current.fechaNacimientoYYYYMMDD).toBeNull();
    expect(result.current.edadCalculada).toBeNull();
    expect(result.current.imcCalculado).toBeNull();
    // Spec 112 (I9): sin IMC no se pinta la línea.
    expect(result.current.clasificacionImc).toBe('');
    expect(result.current.fechaInicioEntrenoEfectiva).toBeNull();
    expect(result.current.resumenTiempoEntreno.texto).toBe('—');
    expect(result.current.datosObjetivoActivo).toBeNull();
  });
});

// Spec 095: la validación usa los valores crudos de cada campo (`utils/validacionAlta`).
const VACIO = {
  anioActual: 2026,
  minAnioPermitido: 1926,
  maxAnioPermitido: 2016,
  minAnioInicioPermitido: 1950,
  maxAnioInicioPermitido: 2026,
  mostrarPesoObjetivo: false,
  pesoObjetivoKg: null,
  sexo: null,
  objetivo: null,
  diaNac: null,
  mesNac: null,
  anioNac: null,
  estaturaCm: null,
  pesoInicialKg: null,
  diaInicio: null,
  mesInicio: null,
  anioInicio: null,
  anioInicioSeguro: null,
  mesInicioSeguro: null,
};

const montarAcciones = async (deps) =>
  (await renderHook(() => useAccionesOnboarding(conDefectos({ flujo: [1, 2, 3, 4, 5, 6], ...VACIO, ...deps })))).result;

describe('useAccionesOnboarding: validación por paso', () => {
  const nac = (anioNac, mesNac, diaNac) => ({ escena: 3, anioNac, mesNac, diaNac });
  const ini = (anioInicio, mesInicio, diaInicio, extra = {}) => ({ escena: 5, anioInicio, mesInicio, diaInicio, ...extra });

  test.each([
    ['paso 1 (nombre) sin reglas', { escena: 1 }, true, ''],
    ['sexo sin elegir', { escena: 2, sexo: null }, false, 'Elige tu sexo'],
    ['sexo válido', { escena: 2, sexo: 'Mujer' }, true, ''],
    ['nacimiento vacío', nac(null, null, null), false, 'Escribe el día, el mes y el año de nacimiento.'],
    ['edad menor de 10 (31/12/2016)', nac(2016, 12, 31), false, 'Debes tener entre 10 y 100 años.'],
    ['31 de abril', nac(1996, 4, 31), false, 'Abril tiene 30 días.'],
    ['edad válida', nac(1996, 5, 10), true, ''],
    ['inicio en el futuro', ini(2026, 12, 1), false, 'no puede ser posterior'],
    ['inicio hoy', ini(2026, 11, 23), true, ''],
    ['inicio en el pasado', ini(2024, 2, 1), true, ''],
    ['inicio antes de nacer + 5', ini(2003, 1, 1, { anioNac: 2000, minAnioInicioPermitido: 2005 }), false, 'al menos 5 años después de nacer'],
    ['inicio antes de 1950', ini(1949, 1, 1), false, 'El año de inicio va de 1950 a 2026.'],
    ['medidas vacías', { escena: 4 }, false, 'Escribe tu estatura.'],
    ['medidas válidas', { escena: 4, estaturaCm: 175, pesoInicialKg: 70 }, true, ''],
    ['objetivo sin elegir', { escena: 6 }, false, 'Elige tu objetivo para calcular tu meta.'],
  ])('%s', async (_caso, deps, esperado, mensaje) => {
    const setErrorValidacion = jest.fn();
    const setErroresCampos = jest.fn();
    const anunciar = jest.spyOn(accesibilidad, 'anunciarError').mockImplementation(() => {});
    const result = await montarAcciones({ ...deps, setErrorValidacion, setErroresCampos });
    let valido;
    await act(async () => {
      valido = result.current.validarPasoActual();
    });
    expect(valido).toBe(esperado);
    const ultimo = setErrorValidacion.mock.calls.at(-1)[0];
    if (mensaje) {
      expect(ultimo).toContain(mensaje);
      expect(anunciar).toHaveBeenCalledTimes(1);
      expect(anunciar).toHaveBeenCalledWith(ultimo);
    } else {
      expect(ultimo).toBe('');
      expect(anunciar).not.toHaveBeenCalled();
    }
  });

  test('marca con error los campos culpables', async () => {
    const setErroresCampos = jest.fn();
    jest.spyOn(accesibilidad, 'anunciarError').mockImplementation(() => {});
    const result = await montarAcciones({ ...nac(1996, 4, 31), setErroresCampos });
    await act(async () => {
      result.current.validarPasoActual();
    });
    expect(setErroresCampos).toHaveBeenLastCalledWith({ diaNac: true });
  });
});

describe('useAccionesOnboarding: +/− con el campo vacío y en los topes (Spec 095, M5)', () => {
  /** Ejecuta el ajuste y devuelve lo que el actualizador da para `previo`. */
  const ajustar = async (accion, setter, previo, delta, extra = {}) => {
    const fn = jest.fn();
    const result = await montarAcciones({ [setter]: fn, ...extra });
    await act(async () => {
      result.current[accion](delta);
    });
    const actualizador = fn.mock.calls[0][0];
    return typeof actualizador === 'function' ? actualizador(previo) : actualizador;
  };

  test.each([
    // Spec 144: la referencia del año vacío pasa a 40 años.
    ['año vacío → año actual − 40', 'ajustarAnioNacimiento', 'setAnioNac', null, 1, 1986],
    ['año 1958 + 1 → 1959', 'ajustarAnioNacimiento', 'setAnioNac', 1958, 1, 1959],
    ['año en el tope alto', 'ajustarAnioNacimiento', 'setAnioNac', 2016, 1, 2016],
    ['día vacío → 1', 'ajustarDiaNacimiento', 'setDiaNac', null, -1, 1],
    ['mes vacío → 1', 'ajustarMesNacimiento', 'setMesNac', null, -1, 1],
    ['estatura vacía → 170', 'ajustarEstatura', 'setEstaturaCm', null, 5, 170],
    ['estatura en el tope', 'ajustarEstatura', 'setEstaturaCm', 230, 5, 230],
    ['peso vacío → 70', 'ajustarPesoInicial', 'setPesoInicialKg', null, -1, 70],
    ['peso en el tope', 'ajustarPesoInicial', 'setPesoInicialKg', 300, 1, 300],
    ['día de inicio vacío → hoy', 'ajustarDiaInicio', 'setDiaInicio', null, 1, 23],
    ['mes de inicio vacío → este mes', 'ajustarMesInicio', 'setMesInicio', null, 1, 11],
    ['año de inicio vacío → este año', 'ajustarAnioInicio', 'setAnioInicio', null, -1, 2026],
    ['año de inicio en el tope', 'ajustarAnioInicio', 'setAnioInicio', 2026, 1, 2026],
  ])('%s', async (_caso, accion, setter, previo, delta, esperado) => {
    const extra = accion.endsWith('Inicio')
      ? { obtenerMaxDiaInicio: () => 23, obtenerMaxMesInicio: () => 11 }
      : {};
    expect(await ajustar(accion, setter, previo, delta, extra)).toBe(esperado);
  });
});

describe('useAccionesCambioFisico: mismos servicios con los mismos argumentos', () => {
  const PERFIL = { nombre: 'Prueba', objetivo: 'Recomposición' };

  test('borrar un registro llama a eliminarCambioFisico con su id', async () => {
    const eliminar = jest.spyOn(storage, 'eliminarCambioFisico').mockResolvedValue([]);
    const setRegistrosInternos = jest.fn();
    const { result } = await renderHook(() =>
      useAccionesCambioFisico(conDefectos({ setRegistrosInternos, perfilActivo: PERFIL, fotosBase64PorRegistroRef: { current: {} } }))
    );
    await act(async () => {
      await result.current.borrarRegistro({ id: 'r-7' });
    });
    // Spec 094: las fotos se conservan hasta que expira «Deshacer».
    expect(eliminar).toHaveBeenCalledWith('r-7', expect.objectContaining({ conservarFotos: true }));
    expect(setRegistrosInternos).toHaveBeenCalledWith([]);
  });

  test('comparar llama a Gemini y guarda la comparación con los mismos datos', async () => {
    const comparar = jest.spyOn(gemini, 'compararCambioFisicoConGemini').mockResolvedValue({
      evolucion: 'Mejor definición.',
      recomendacionesOptimizacion: ['Más proteína'],
      modeloUsado: 'gemini-3.5-flash-lite',
    });
    const guardar = jest.spyOn(storage, 'actualizarComparacionCambioFisico').mockResolvedValue(['lista']);
    const actual = { id: 'r-2', fecha: '2026-11-23', hora12h: '8:00 AM', pesoKg: 79 };
    const anterior = { id: 'r-1', fecha: '2026-11-20', hora12h: '7:00 AM', pesoKg: 80 };
    const { result } = await renderHook(() =>
      useAccionesCambioFisico(
        conDefectos({ comparandoId: null, perfilActivo: PERFIL, fotosBase64PorRegistroRef: { current: { 'r-2': ['QUJD'] } } })
      )
    );
    await act(async () => {
      await result.current.manejarComparacionEnUnToque(actual, anterior);
    });
    expect(comparar).toHaveBeenCalledWith({
      registroActual: actual,
      registroAnterior: anterior,
      imagenesActualesBase64: ['QUJD'],
      perfilUsuario: PERFIL,
      semana: { diasConComida: 0, kcalMedia: 0, diasConEntreno: 0 }, // Spec 255 (CA-5)
    });
    expect(guardar).toHaveBeenCalledWith('r-2', {
      idRegistroAnterior: 'r-1',
      fechaAnterior: '2026-11-20 (07:00)', // Spec 106: la hora vieja se guarda ya en 24 h (Spec 135: dos cifras)
      pesoAnteriorKg: 80,
      evolucion: 'Mejor definición.',
      recomendacionesOptimizacion: ['Más proteína'],
      modeloUsado: 'gemini-3.5-flash-lite',
    });
  });
});
