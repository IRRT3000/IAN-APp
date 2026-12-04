/**
 * Spec 305: números que cuadran y alta sin tropiezos. IMC solo con datos válidos (CA-1), pie del alta oculto con el
 * teclado de Android (CA-2), estatura fuera de rango con «—» y aviso al salir del campo (CA-3), metas de macros
 * iguales en «Tus metas» y en el diálogo (CA-4), calculadora de peso con coma (CA-5), «Sin anotar» en el sueño (CA-6),
 * línea del medio entreno (CA-7) y contador del nombre del plato con lista a dos líneas (CA-8).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { Keyboard, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import OnboardingBienvenidaModal from '../src/components/OnboardingBienvenidaModal';
import CalculadoraPesoModal from '../src/components/CalculadoraPesoModal';
import TarjetaCheckin from '../src/components/inicio/TarjetaCheckin';
import EntrenamientosView from '../src/components/EntrenamientosView';
import NutricionView from '../src/components/NutricionView';
import ModalComidaManual from '../src/components/ModalComidaManual';
import * as sonidos from '../src/services/sonidos';
import { STORAGE_KEY_COMIDAS, obtenerFechaLocal } from '../src/services/storage';
import { calcularMetaNutricional } from '../src/utils/metaNutricional';
import { resolverMetaParaMostrar } from '../src/utils/useMetaNutricionActiva';
import { LIMITE_NOMBRE_COMIDA } from '../src/utils/validacionComida';
import { avanzarTiempo, escribir, pulsarTexto, rellenarYContinuar } from '../test-utils/altaOnboarding';

jest.mock('../src/components/CatalogoEjerciciosModal', () => () => null);
jest.mock('../src/components/LiveModeModal', () => () => null);
jest.mock('../src/components/MiniaturaEjercicio', () => () => null);

let mockMotivacion = null;
jest.mock('../src/utils/useMotivacionEntrenos', () => ({
  useMotivacionEntrenos: () => mockMotivacion,
}));

const osOriginal = Platform.OS;

describe('alta: paso de estatura y peso (CA-1, CA-2 y CA-3)', () => {
  const AHORA = new Date(2026, 11, 3, 10, 0, 0);
  let oyentes;
  const emitir = (evento) => act(async () => (oyentes[evento] ?? []).forEach((fn) => fn({})));

  beforeEach(async () => {
    await AsyncStorage.clear();
    oyentes = {};
    jest.useFakeTimers({ now: AHORA, doNotFake: ['nextTick', 'queueMicrotask'] });
    jest.spyOn(Keyboard, 'addListener').mockImplementation((evento, fn) => {
      oyentes[evento] = [...(oyentes[evento] ?? []), fn];
      return {
        remove: () => {
          oyentes[evento] = oyentes[evento].filter((f) => f !== fn);
        },
      };
    });
  });
  afterEach(() => {
    Platform.OS = osOriginal;
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  const hastaMedidas = async () => {
    await render(<OnboardingBienvenidaModal visible onCerrar={jest.fn()} />);
    await avanzarTiempo();
    await pulsarTexto('Empezar');
    await pulsarTexto('Continuar'); // nombre
    await rellenarYContinuar(2); // sexo y nacimiento
    expect(screen.getByText('Tu estatura y peso')).toBeTruthy();
  };
  const salirDe = async (etiqueta) => {
    await fireEvent(screen.getByLabelText(etiqueta), 'blur');
    await avanzarTiempo();
  };
  const NOTA_IMC = 'Es una referencia general; no mide músculo ni grasa.';

  describe('CA-1: IMC solo con datos válidos', () => {
    test('165 cm y 58 kg: IMC 21,3 con su nota', async () => {
      await hastaMedidas();
      await escribir('Estatura en centímetros', '165');
      await escribir('Peso en kilos', '58');
      expect(screen.getByText('21,3')).toBeTruthy();
      expect(screen.getByText(NOTA_IMC)).toBeTruthy();
    });

    test.each([
      ['estatura de 16 cm (IMC 703,1)', '16', '18'],
      ['peso de 768 kg (IMC 28 200)', '165', '768'],
      ['peso de 2,4 kg (IMC 0,9)', '165', '2,4'],
      ['estatura de 80,5 cm', '80,5', '58'],
    ])('%s: «—» y sin nota', async (_caso, estatura, peso) => {
      await hastaMedidas();
      await escribir('Estatura en centímetros', estatura);
      await escribir('Peso en kilos', peso);
      expect(screen.queryByText('703,1')).toBeNull();
      expect(screen.queryByText(NOTA_IMC)).toBeNull();
      // Columna del IMC: «—» en lugar de la cifra.
      expect(within(screen.getByText('IMC').parent).getByText('—')).toBeTruthy();
    });

    test('161,5 cm (Spec 277) y 52 kg: IMC 19,9 (la estatura se valida redondeada)', async () => {
      await hastaMedidas();
      await escribir('Estatura en centímetros', '161,5');
      await escribir('Peso en kilos', '52');
      expect(screen.getByText('162 cm')).toBeTruthy();
      expect(screen.getByText('19,9')).toBeTruthy();
    });
  });

  describe('CA-3: estatura fuera de rango', () => {
    test('80,5: la tarjeta dice «— cm» (no «81 cm») y el aviso sale al salir del campo', async () => {
      await hastaMedidas();
      await escribir('Estatura en centímetros', '80,5');
      expect(screen.getByText('— cm')).toBeTruthy();
      expect(screen.queryByText('81 cm')).toBeNull();
      expect(screen.queryByTestId('error-alta')).toBeNull();
      await salirDe('Estatura en centímetros');
      expect(screen.getByText('La estatura va de 120 a 230 cm.')).toBeTruthy();
      expect(screen.getByLabelText('Estatura en centímetros').props['aria-invalid']).toBe(true);
      // El peso sigue vacío y sin marcar: el aviso es solo el del campo que se dejó.
      expect(screen.queryByText('Escribe tu peso.')).toBeNull();
      expect(screen.getByLabelText('Peso en kilos').props['aria-invalid']).toBeUndefined();
    });

    test('peso de hoy fuera de rango: aviso al salir; un campo vacío no avisa', async () => {
      await hastaMedidas();
      await salirDe('Peso en kilos');
      expect(screen.queryByTestId('error-alta')).toBeNull();
      await escribir('Peso en kilos', '15');
      await salirDe('Peso en kilos');
      expect(screen.getByText('El peso va de 20 a 300 kg.')).toBeTruthy();
      expect(screen.getByLabelText('Peso en kilos').props['aria-invalid']).toBe(true);
    });

    test('peso objetivo fuera de rango: aviso al salir', async () => {
      await hastaMedidas();
      await escribir('Peso objetivo en kilos, opcional', '400');
      await salirDe('Peso objetivo en kilos, opcional');
      expect(screen.getByText('El peso objetivo va de 20 a 300 kg.')).toBeTruthy();
    });

    test('dentro de rango: sin aviso y la estatura válida sigue entera', async () => {
      await hastaMedidas();
      await escribir('Estatura en centímetros', '175');
      await salirDe('Estatura en centímetros');
      expect(screen.queryByTestId('error-alta')).toBeNull();
      expect(screen.getByText('175 cm')).toBeTruthy();
    });
  });

  describe('CA-2: el teclado de Android no tapa los pesos', () => {
    test('Android: sin «Continuar» con el teclado abierto; vuelve al cerrarlo', async () => {
      Platform.OS = 'android';
      await hastaMedidas();
      expect(screen.getByText('Continuar')).toBeTruthy();
      await emitir('keyboardDidShow');
      expect(screen.queryByText('Continuar')).toBeNull();
      await emitir('keyboardDidHide');
      expect(screen.getByText('Continuar')).toBeTruthy();
    });

    test('Android: con el teclado abierto el aviso de error se sigue viendo', async () => {
      Platform.OS = 'android';
      await hastaMedidas();
      await escribir('Estatura en centímetros', '80');
      await emitir('keyboardDidShow');
      await salirDe('Estatura en centímetros');
      expect(screen.getByTestId('error-alta')).toBeTruthy();
      expect(screen.queryByText('Continuar')).toBeNull();
    });

    test('iOS: no escucha el teclado y el pie no cambia', async () => {
      Platform.OS = 'ios';
      await hastaMedidas();
      expect(oyentes.keyboardDidShow).toBeUndefined();
      expect(screen.getByText('Continuar')).toBeTruthy();
    });
  });
});

describe('CA-4: las metas de macros cuadran', () => {
  // Perfil de Ana (ronda 1): mujer, 165 cm, nacida en 2004, mantener, actividad ligera, 3 días.
  const ANA = {
    sexo: 'Mujer',
    fechaNacimiento: '2004-03-14',
    alturaCm: 165,
    pesoKgActual: 58,
    objetivo: 'Mantenimiento',
    nivelActividad: 'ligera',
    diasEntrenoSemana: 3,
    onboardingCompletado: true,
  };
  const DIA = new Date(2026, 11, 1);

  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
  });
  afterEach(() => jest.restoreAllMocks());

  test('116/248 frente a 115/249 sale del peso de hoy (58 → 57,6 kg), no de otra ruta', () => {
    expect(calcularMetaNutricional(ANA, DIA)).toMatchObject({ calorias: 1940, proteinas: 116, carbohidratos: 248, grasas: 54 });
    expect(calcularMetaNutricional({ ...ANA, pesoKgActual: 57.6 }, DIA)).toMatchObject({
      calorias: 1940,
      proteinas: 115,
      carbohidratos: 249,
      grasas: 54,
    });
    // La meta visible es la misma función que la automática del diálogo.
    const visible = resolverMetaParaMostrar(ANA, null);
    const auto = calcularMetaNutricional(ANA);
    expect([visible.proteinas, visible.carbohidratos, visible.grasas]).toEqual([auto.proteinas, auto.carbohidratos, auto.grasas]);
  });

  test('«Tus metas» y el diálogo abren con los mismos gramos (sin reescalar al abrir)', async () => {
    const meta = calcularMetaNutricional(ANA);
    await render(<NutricionView perfilUsuario={ANA} comidasExternas={[]} />);
    const fila = await screen.findByRole('button', { name: /^Calorías y macros:/ });
    const texto = `${meta.calorias} kcal · P ${meta.proteinas} g · C ${meta.carbohidratos} g · G ${meta.grasas} g`;
    expect(screen.getByText(texto)).toBeTruthy();
    await fireEvent.press(fila);
    expect(screen.getByLabelText('Meta de calorías en kilocalorías').props.value).toBe(String(meta.calorias));
    expect(screen.getByLabelText('Meta de proteínas en gramos').props.value).toBe(String(meta.proteinas));
    expect(screen.getByLabelText('Meta de carbohidratos en gramos').props.value).toBe(String(meta.carbohidratos));
    expect(screen.getByLabelText('Meta de grasas en gramos').props.value).toBe(String(meta.grasas));
  });
});

describe('CA-5: calculadora de peso con coma', () => {
  test('placeholder «0,0», acepta coma y punto y muestra el resultado con coma', async () => {
    await render(<CalculadoraPesoModal visible onCerrar={jest.fn()} />);
    const campo = screen.getByLabelText('Peso en libras');
    expect(campo.props.placeholder).toBe('0,0');
    expect(screen.getByText('0,0')).toBeTruthy();
    expect(screen.getByText('1 lb = 0,4536 kg · Redondeo a 1 decimal')).toBeTruthy();
    await fireEvent.changeText(campo, '10,5');
    expect(screen.getByLabelText('Peso en libras').props.value).toBe('10,5');
    expect(screen.getByText('4,8')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Peso en libras'), '10.5');
    expect(screen.getByLabelText('Peso en libras').props.value).toBe('10,5');
    expect(screen.queryByText('4.8')).toBeNull();
  });
});

describe('CA-6: sueño sin anotar', () => {
  test('con el ánimo y sin sueño se lee «Sin anotar», nunca «Falta»', async () => {
    await render(<TarjetaCheckin checkinHoy={{ animo: 3 }} onGuardar={jest.fn()} />);
    expect(screen.getByText('Sin anotar')).toBeTruthy();
    expect(screen.queryByText('Falta')).toBeNull();
  });
});

describe('CA-7: el medio entreno se explica', () => {
  const semanaDe = (dias, meta) => ({
    semana: { diasEntrenados: dias, meta, cumplida: dias >= meta, cuenta: 'entreno', dias: [] },
    meta,
    cuenta: 'entreno',
    cuentaGuardada: 'entreno',
    cargado: true,
    cambiarMeta: jest.fn(),
  });
  const montar = async () => {
    await render(<EntrenamientosView entrenamientos={[]} onEntrenamientosActualizados={jest.fn()} />);
    await act(async () => {});
  };
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  test('1,5 de 3: «Caminar cuenta como medio entreno»', async () => {
    mockMotivacion = semanaDe(1.5, 3);
    await montar();
    expect(screen.getByTestId('linea-medio-entreno')).toBeTruthy();
    expect(screen.getByText('Caminar cuenta como medio entreno')).toBeTruthy();
  });

  test('2 de 3: sin la línea', async () => {
    mockMotivacion = semanaDe(2, 3);
    await montar();
    expect(screen.queryByText('Caminar cuenta como medio entreno')).toBeNull();
  });
});

describe('CA-8: el nombre largo de un plato no se corta en silencio', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
  });
  afterEach(() => jest.restoreAllMocks());

  test('el contador sale desde el 80 % del límite y el campo no deja pasar del límite', async () => {
    expect(LIMITE_NOMBRE_COMIDA).toBe(80);
    await render(<ModalComidaManual visible onCerrar={jest.fn()} onGuardar={jest.fn()} />);
    const campo = () => screen.getByLabelText('Nombre del plato, obligatorio');
    expect(campo().props.maxLength).toBe(80);
    await fireEvent.changeText(campo(), 'a'.repeat(63));
    expect(screen.queryByText('63/80')).toBeNull();
    await fireEvent.changeText(campo(), 'a'.repeat(64));
    expect(screen.getByText('64/80')).toBeTruthy();
    await fireEvent.changeText(campo(), 'a'.repeat(80));
    expect(screen.getByText('80/80')).toBeTruthy();
  });

  test('en la lista de comidas el nombre ocupa hasta dos líneas y luego «…»', async () => {
    const nombre = 'Ensalada de pollo a la plancha con quinoa, aguacate, tomate cherry y aderezo de yogur';
    await AsyncStorage.setItem(
      STORAGE_KEY_COMIDAS,
      JSON.stringify([
        { id: 'c1', fecha: obtenerFechaLocal(), tipo: 'Comida', nombre, calorias: 500, proteinas: 30, carbohidratos: 40, grasas: 20, uriFoto: '' },
      ])
    );
    await render(<NutricionView perfilUsuario={null} />);
    const texto = await screen.findByText(nombre);
    expect(texto.props.numberOfLines).toBe(2);
    expect(texto.props.ellipsizeMode).toBe('tail');
  });
});
