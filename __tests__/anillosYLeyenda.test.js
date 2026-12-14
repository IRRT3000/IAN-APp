/**
 * Spec 104: anillos con meta visible, columnas por ancho real, rol progressbar, borde de controles,
 * leyenda del mapa, áreas del día, anuncio del año y macros del alta (CA-3, 4, 6, 7, 8, 9, 10 y 11).
 */
import '../test-utils/setupComponentes';
import React, { Profiler } from 'react';
import fs from 'fs';
import path from 'path';
import * as RN from 'react-native';
import { StyleSheet, processColor } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import MenuBienvenida from '../src/components/MenuBienvenida';
import AnillosDelDia from '../src/components/inicio/AnillosDelDia';
import AnilloProgreso from '../src/components/base/AnilloProgreso';
import HeatmapDayCell from '../src/components/heatmap/HeatmapDayCell';
import DaySummaryModal from '../src/components/heatmap/DaySummaryModal';
import HeatmapView from '../src/components/HeatmapView';
import MapaCalorAnual from '../src/components/heatmap/MapaCalorAnual';
import { nombreLeyendaNiveles } from '../src/components/heatmap/LeyendaNiveles';
import ModalAnotarPeso from '../src/components/cambioFisico/ModalAnotarPeso';
import ModalComidaManual from '../src/components/ModalComidaManual';
import SesionEstudioModal from '../src/components/SesionEstudioModal';
import ModalMetaNutricion from '../src/components/ModalMetaNutricion';
import CatalogoEjerciciosModal from '../src/components/CatalogoEjerciciosModal';
import { crearRenderPasoResumen } from '../src/components/onboarding/renderPasosMeta';
import * as accesibilidad from '../src/utils/accesibilidad';
import { AREAS_DEL_DIA, PALETA_NIVELES_VASO, calcularAreasDia, textoAreasDelDia } from '../src/utils/waterGlassEngine';
import { guardarMetaNutricion, obtenerFechaLocal } from '../src/services/storage';
import { TOKENS } from '../src/theme/tokens';
import { fijarTamanoTexto } from '../src/utils/estadoPantalla';

jest.mock('../src/components/heatmap/MonthBlock', () => () => null);

const C = TOKENS.colors;
const HOY = '2026-11-29';
const PERFIL = {
  nombre: 'Ian',
  alturaCm: 180,
  pesoKgActual: 80,
  pesoKgBase: 80,
  sexo: 'Hombre',
  objetivo: 'Mantenimiento',
  fechaNacimiento: '1996-01-01',
  diasEntrenoSemana: 4,
  nivelActividad: 'ligera',
  onboardingCompletado: true,
};

const montarInicio = async (props = {}) => {
  await render(
    <MenuBienvenida
      fechaHoy={obtenerFechaLocal()}
      entrenamientos={[]}
      resumenAnual={{}}
      perfilUsuario={PERFIL}
      onIrAFitnessTracker={jest.fn()}
      onIrANutricion={jest.fn()}
      onIrAEstudio={jest.fn()}
      onIrAHeatmap={jest.fn()}
      {...props}
    />
  );
  await act(async () => {});
};

const ANILLOS = ['entreno', 'calorias', 'agua', 'estudio', 'animo', 'sueno'].map((clave) => ({
  clave,
  etiqueta: clave === 'calorias' ? 'Calorías' : clave,
  icono: 'activity',
  valor: 1,
  meta: 2,
  cifra: 1,
  etiquetaAccesible: `Anillo ${clave}`,
  onPress: jest.fn(),
}));

const disparoLayout = (width) => ({ nativeEvent: { layout: { x: 0, y: 0, width, height: 100 } } });
const baseCelda = (clave) => StyleSheet.flatten(screen.getByTestId(`anillo-celda-${clave}`).props.style).flexBasis;

/** Recorre el árbol JSON y guarda cada nodo con la cadena de sus ancestros. */
const recorrer = (nodo, visita, ancestros = []) => {
  if (!nodo || typeof nodo !== 'object') return;
  if (Array.isArray(nodo)) {
    nodo.forEach((n) => recorrer(n, visita, ancestros));
    return;
  }
  visita(nodo, ancestros);
  (nodo.children || []).forEach((h) => recorrer(h, visita, [nodo, ...ancestros]));
};

/**
 * Color del borde visible de cada TextInput: el suyo o el de la caja más cercana que dibuja borde.
 * Spec 299: también vale un campo con raya inferior (`borderBottomWidth`); entonces cuenta `borderBottomColor`.
 */
const bordesDeCampos = () => {
  const bordes = [];
  recorrer(screen.toJSON(), (nodo, ancestros) => {
    if (nodo.type !== 'TextInput') return;
    const estilo = (n) => StyleSheet.flatten(n.props?.style) || {};
    const caja = [nodo, ...ancestros].find((n) => Number(estilo(n).borderWidth) > 0 || Number(estilo(n).borderBottomWidth) > 0);
    const plano = caja ? estilo(caja) : null;
    const borde = !plano ? null : Number(plano.borderWidth) > 0 ? plano.borderColor : plano.borderBottomColor;
    bordes.push({ etiqueta: nodo.props.accessibilityLabel, borde });
  });
  return bordes;
};

beforeEach(async () => {
  await AsyncStorage.clear();
  // Letra del sistema al 100 %: la escala efectiva la toma de aquí (Spec 103).
  jest.spyOn(RN.Dimensions, 'get').mockReturnValue({ width: 390, height: 844, scale: 2, fontScale: 1 });
});
afterEach(() => {
  fijarTamanoTexto('normal');
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('CA-3: meta visible y columnas por el ancho real', () => {
  test('con 351 kcal y meta 1690 se ve «351» y «/ 1 690»; ninguna etiqueta lleva numberOfLines', async () => {
    await guardarMetaNutricion({ modo: 'manual', calorias: 1690, proteinas: 120, carbohidratos: 200, grasas: 60 });
    await montarInicio({ caloriasHoy: 351, totalEjerciciosHoy: 0 });
    await waitFor(() => expect(within(screen.getByTestId('anillo-celda-calorias')).getByText('/ 1 690')).toBeTruthy());
    const calorias = within(screen.getByTestId('anillo-celda-calorias'));
    // ContadorAnimado cuenta hasta el valor: su nombre accesible ya es el valor final.
    expect(calorias.getByLabelText('351')).toBeTruthy();
    // Entreno sin registros: «—»; estudio: la unidad va en la meta.
    expect(within(screen.getByTestId('anillo-celda-entreno')).getByText('—')).toBeTruthy();
    expect(within(screen.getByTestId('anillo-celda-estudio')).getByText('/ 60 min')).toBeTruthy();
    ['Entreno', 'Calorías', 'Agua', 'Estudio', 'Ánimo', 'Sueño'].forEach((etiqueta) => {
      expect(screen.getByText(etiqueta).props.numberOfLines).toBeUndefined();
    });
  });

  test('entreno con registros muestra «Hecho»', async () => {
    await montarInicio({ totalEjerciciosHoy: 2 });
    expect(within(screen.getByTestId('anillo-celda-entreno')).getByText('Hecho')).toBeTruthy();
  });

  test('2 columnas hasta medir; 163 px → 100 %; 358 px → 33,33 %', async () => {
    await render(<AnillosDelDia anillos={ANILLOS} />);
    expect(baseCelda('calorias')).toBe('50%');
    await fireEvent(screen.getByTestId('anillos-fila'), 'layout', disparoLayout(163));
    ANILLOS.forEach((a) => expect(baseCelda(a.clave)).toBe('100%'));
    await fireEvent(screen.getByTestId('anillos-fila'), 'layout', disparoLayout(358));
    ANILLOS.forEach((a) => expect(baseCelda(a.clave)).toBe('33.33%'));
  });

  test('con «Más grande» de la app (1,3) y 358 px caben 2 por fila', async () => {
    await act(async () => fijarTamanoTexto('muy_grande'));
    await render(<AnillosDelDia anillos={ANILLOS} />);
    await fireEvent(screen.getByTestId('anillos-fila'), 'layout', disparoLayout(358));
    expect(baseCelda('calorias')).toBe('50%');
    await act(async () => fijarTamanoTexto('normal'));
    expect(baseCelda('calorias')).toBe('33.33%');
  });

  test('un onLayout con el mismo ancho no vuelve a pintar la fila', async () => {
    const onRender = jest.fn();
    await render(
      <Profiler id="anillos" onRender={onRender}>
        <AnillosDelDia anillos={ANILLOS} />
      </Profiler>
    );
    await fireEvent(screen.getByTestId('anillos-fila'), 'layout', disparoLayout(358));
    const tras = onRender.mock.calls.length;
    await fireEvent(screen.getByTestId('anillos-fila'), 'layout', disparoLayout(358));
    expect(onRender.mock.calls.length).toBe(tras);
  });
});

describe('CA-4 y CA-6: anillo con rol progressbar y pista de 3:1', () => {
  test('rol, aria-valuemin/max/now y la pista en borderControl', async () => {
    await render(<AnilloProgreso valor={30} meta={60} />);
    const anillo = screen.getByTestId('anillo-progreso', { includeHiddenElements: true });
    expect(anillo.props.accessibilityRole).toBe('progressbar');
    expect(anillo.props['aria-valuemin']).toBe(0);
    expect(anillo.props['aria-valuemax']).toBe(100);
    expect(anillo.props['aria-valuenow']).toBe(50);
    expect(anillo.props.accessibilityState).toBeUndefined();
    const trazos = [];
    recorrer(screen.toJSON(), (nodo) => {
      if (nodo.props && nodo.props.stroke !== undefined) trazos.push(nodo.props.stroke);
    });
    // react-native-svg procesa el color: se compara con el mismo color procesado.
    const pista = trazos[0];
    expect(typeof pista === 'string' ? pista : pista.payload).toBe(typeof pista === 'string' ? C.borderControl : processColor(C.borderControl));
  });

  test('dentro de un botón el anillo va oculto al lector; suelto, con etiqueta, se nombra', async () => {
    await render(<AnilloProgreso valor={30} meta={60} />);
    expect(screen.getByTestId('anillo-progreso', { includeHiddenElements: true }).props['aria-hidden']).toBe(true);
    expect(screen.queryByTestId('anillo-progreso')).toBeNull();
    await render(<AnilloProgreso valor={30} meta={60} etiqueta="Estudio: 30 de 60 minutos" />);
    const suelto = screen.getByTestId('anillo-progreso');
    expect(suelto.props['aria-hidden']).toBeUndefined();
    expect(suelto.props['aria-label']).toBe('Estudio: 30 de 60 minutos');
  });

  test('la maqueta usa pista con guiones en cero, trazo por área y brillo con insignia al cumplir', async () => {
    const areaMaqueta = 'agua';
    const a = TOKENS.maqueta.anillos;
    const { anillos, areas } = C.maqueta;
    const ocultos = { includeHiddenElements: true };
    const pista = () => screen.getByTestId('anillo-pista', ocultos).props;
    const trazo = () => screen.getByTestId('anillo-trazo', ocultos).props;
    const color = (stroke) => typeof stroke === 'string' ? processColor(stroke) : stroke.payload;
    const { rerender } = await render(<AnilloProgreso areaMaqueta={areaMaqueta} valor={0} meta={2000} />);
    expect(color(pista().stroke)).toBe(processColor(anillos.pistaVacia));
    expect(pista().strokeDasharray).toEqual(a.guionesVacio);
    expect(pista().strokeWidth).toBe(a.trazoVacio);
    expect(screen.queryByTestId('anillo-trazo', ocultos)).toBeNull();

    await rerender(<AnilloProgreso areaMaqueta={areaMaqueta} valor={1000} meta={2000} />);
    expect(color(pista().stroke)).toBe(processColor(anillos.pista));
    expect(color(trazo().stroke)).toBe(processColor(areas.agua.acento));
    expect(trazo().strokeWidth).toBe(a.trazoEnCurso);
    expect(trazo().filter).toBeUndefined();

    await rerender(<AnilloProgreso areaMaqueta={areaMaqueta} valor={2000} meta={2000} />);
    expect(trazo().strokeWidth).toBe(a.trazoMeta);
    expect(trazo().filter).toBeTruthy();
    expect(screen.getByTestId('anillo-cumplido', ocultos)).toBeTruthy();
  });

  test('una celda de nivel 0 lleva borderControl y la de hoy sigue con borderFocus', async () => {
    await render(
      <>
        <HeatmapDayCell fechaStr="2026-11-10" dia={10} nivelColor={0} onPress={jest.fn()} />
        <HeatmapDayCell fechaStr={HOY} dia={29} nivelColor={0} isToday onPress={jest.fn()} />
      </>
    );
    const [normal, hoy] = screen.getAllByRole('button');
    expect(StyleSheet.flatten(normal.props.style).borderColor).toBe(C.borderControl);
    expect(StyleSheet.flatten(hoy.props.style).borderColor).toBe(C.borderFocus);
  });
});

describe('CA-7: borde de los campos en reposo', () => {
  const META = { calorias: 2000, proteinas: 150, carbohidratos: 200, grasas: 60 };
  const MATERIAS = [{ id: 'm1', nombre: 'Matemáticas', categoria: 'Escuela' }];
  const casos = [
    ['ModalAnotarPeso', () => <ModalAnotarPeso visible pesoInicial={80} onCerrar={jest.fn()} onGuardar={jest.fn()} />],
    ['ModalComidaManual', () => <ModalComidaManual visible tipoInicial="Comida" onCerrar={jest.fn()} onGuardar={jest.fn()} />],
    [
      'SesionEstudioModal',
      () => (
        <SesionEstudioModal
          visible
          fechaSeleccionada={HOY}
          fechaHoy={HOY}
          materias={MATERIAS}
          onCerrar={jest.fn()}
          onGuardar={jest.fn(() => Promise.resolve())}
          onCrearMateria={jest.fn()}
        />
      ),
    ],
    [
      'ModalMetaNutricion',
      () => <ModalMetaNutricion visible metaActiva={META} metaAutomatica={META} onCerrar={jest.fn()} onGuardar={jest.fn()} onRecalcular={jest.fn()} />,
    ],
    ['CatalogoEjerciciosModal (buscador)', () => <CatalogoEjerciciosModal visible onCerrar={jest.fn()} onSeleccionarEjercicio={jest.fn()} />],
  ];

  test.each(casos)('%s: cada campo usa borderControl', async (_nombre, montar) => {
    await render(montar());
    const bordes = bordesDeCampos();
    expect(bordes.length).toBeGreaterThan(0);
    bordes.forEach((b) => expect(b).toEqual({ etiqueta: b.etiqueta, borde: C.borderControl }));
  });

  test('ModalComidaManual: con error, la caja de la macro pasa a danger', async () => {
    await render(<ModalComidaManual visible tipoInicial="Comida" onCerrar={jest.fn()} onGuardar={jest.fn()} />);
    const borde = () => bordesDeCampos().find((b) => b.etiqueta === 'Calorías en kilocalorías').borde;
    expect(borde()).toBe(C.borderControl);
    await fireEvent.changeText(screen.getByLabelText('Calorías en kilocalorías'), '20000');
    expect(borde()).toBe(C.danger);
  });

  // Spec 299: el campo «Otro» lleva raya inferior; el error la pone en danger.
  test('SesionEstudioModal: minutos inválidos ponen su raya en danger', async () => {
    await render(
      <SesionEstudioModal
        visible
        fechaSeleccionada={HOY}
        fechaHoy={HOY}
        materias={[{ id: 'm1', nombre: 'Matemáticas', categoria: 'Escuela' }]}
        onCerrar={jest.fn()}
        onGuardar={jest.fn(() => Promise.resolve())}
        onCrearMateria={jest.fn()}
      />
    );
    const borde = () => bordesDeCampos().find((b) => b.etiqueta === 'Minutos, otro valor').borde;
    expect(borde()).toBe(C.borderControl);
    await fireEvent.changeText(screen.getByLabelText('Minutos, otro valor'), '0');
    expect(borde()).toBe(C.danger);
  });

  test('con error, el campo de peso sigue en danger', async () => {
    await render(<ModalAnotarPeso visible pesoInicial={80} onCerrar={jest.fn()} onGuardar={jest.fn()} />);
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos'), '0');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar peso' }));
    expect(StyleSheet.flatten(screen.getByLabelText('Peso en kilogramos').props.style).borderColor).toBe(C.danger);
  });

  test('ningún estilo de campo de texto conserva borderDefault, borderStrong ni borderSubtle', () => {
    const raiz = path.join(process.cwd(), 'src', 'components');
    // Estilos de campo (o de la caja que dibuja su borde) listados en specs/104-anillos-y-leyenda/tasks.md.
    const estilos = [
      ['CalculadoraPesoModal.jsx', 'tarjetaInput'],
      ['CatalogoEjerciciosModal.jsx', 'barraBusqueda'],
      ['CatalogoEjerciciosModal.jsx', 'inputNombrePersonalizado'],
      ['GestionMateriasModal.jsx', 'input'],
      ['LiveModeModal.jsx', 'inputSerie'],
      ['ModalAnalisisComida.jsx', 'inputMultiline'],
      ['ModalAnalisisComida.jsx', 'inputSimple'],
      ['ModalAnalisisComida.jsx', 'cajaMacro'],
      ['nutricion/estilosFormulario.js', 'inputSimple'],
      ['nutricion/estilosFormulario.js', 'cajaMacro'],
      ['PanelConfiguracionLateral.jsx', 'cajaInputClave'],
      ['SesionEstudioModal.jsx', 'inputNombreMateria'],
      ['SesionEstudioModal.jsx', 'inputTexto'],
      ['SesionEstudioModal.jsx', 'contenedorInputMinutosManual'],
      ['SesionEstudioModal.jsx', 'inputTextArea'],
      ['cambioFisico/ModalAnotarPeso.jsx', 'campoPeso'],
      ['cambioFisico/ModalPesoObjetivo.jsx', 'campoPeso'],
      ['entrenamientos/EditorRutina.jsx', 'input'],
      ['entrenamientos/ModalCardio.jsx', 'input'],
      ['entrenamientos/NotaEjercicio.jsx', 'campo'],
      ['nutricion/EscanerCodigo.jsx', 'input'],
      ['onboarding/estilosParte3.js', 'campoNumero'],
      ['onboarding/estilosParte1.js', 'textInputWrapper'],
    ];
    estilos.forEach(([archivo, estilo]) => {
      const fuente = fs.readFileSync(path.join(raiz, archivo), 'utf8');
      const inicio = fuente.search(new RegExp(`\\n\\s*${estilo}: \\{`));
      expect([archivo, estilo, inicio >= 0]).toEqual([archivo, estilo, true]);
      const bloque = fuente.slice(inicio, fuente.indexOf('}', inicio + 1));
      expect([archivo, estilo, /borderControl/.test(bloque)]).toEqual([archivo, estilo, true]);
      expect([archivo, estilo, /border(Default|Strong|Subtle)/.test(bloque)]).toEqual([archivo, estilo, false]);
    });
  });
});

describe('CA-8 y CA-9: leyenda y áreas del día', () => {
  const NOMBRE = nombreLeyendaNiveles();

  test('el nombre accesible coincide con RF-5', () => {
    expect(NOMBRE).toBe(
      'Leyenda del mapa: nivel 0, nada; nivel 1, poco; nivel 2, la mitad; nivel 3, casi; nivel 4, completo. ' +
        'Cada día suma 6 áreas: entreno o descanso, comida, agua, estudio, ánimo y sueño.'
    );
  });

  const verLeyenda = () => {
    ['Nada', 'Poco', 'La mitad', 'Casi', 'Completo'].forEach((t) => expect(screen.getByText(t)).toBeTruthy());
    expect(screen.getByText(textoAreasDelDia())).toBeTruthy();
    expect(screen.getByLabelText(NOMBRE)).toBeTruthy();
    expect(StyleSheet.flatten(screen.getByTestId('leyenda-cuadro-0').props.style).borderColor).toBe(C.borderControl);
  };

  test('Inicio muestra los extremos de la leyenda compacta y lee los cinco niveles', async () => {
    await montarInicio();
    const calendario = within(screen.getByTestId('calendario-inicio'));
    expect(calendario.getByText('Nada')).toBeTruthy();
    expect(calendario.getByText('Completo')).toBeTruthy();
    expect(calendario.getByLabelText(NOMBRE)).toBeTruthy();
    expect(calendario.getAllByTestId(/^leyenda-cuadro-\d$/)).toHaveLength(5);
  });

  test('«Tu año» muestra la leyenda, sin «ESCALA DE CONSISTENCIA», y el subtítulo de 6 áreas', async () => {
    await render(<HeatmapView resumenAnual={{}} anioSeleccionado={2026} fechaHoy={HOY} />);
    verLeyenda();
    expect(screen.queryByText('ESCALA DE CONSISTENCIA')).toBeNull();
    expect(screen.getByText('Las 6 áreas de cada día')).toBeTruthy();
  });

  test('AREAS_DEL_DIA sigue el orden y las claves de calcularAreasDia', () => {
    const claves = Object.keys(calcularAreasDia({}, null));
    expect(AREAS_DEL_DIA.length).toBe(claves.length);
    expect(AREAS_DEL_DIA.length).toBe(6);
    expect(AREAS_DEL_DIA.map((a) => a.clave)).toEqual(claves);
  });

  test('ningún archivo de src/components dice «Entreno, comida, agua y estudio»', () => {
    const buscar = (dir) =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
        const ruta = path.join(dir, e.name);
        if (e.isDirectory()) return buscar(ruta);
        return /\.(js|jsx)$/.test(e.name) && fs.readFileSync(ruta, 'utf8').includes('Entreno, comida, agua y estudio') ? [ruta] : [];
      });
    expect(buscar(path.join(process.cwd(), 'src', 'components'))).toEqual([]);
  });
});

describe('CA-10: anunciar el año', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date(2026, 10, 29, 12, 0, 0) });
  });

  test('2026 → «Año anterior» anuncia 2025; el año visible se llama «Año 2026»', async () => {
    const anuncio = jest.spyOn(accesibilidad, 'anunciar');
    const onYearChange = jest.fn();
    await render(<MapaCalorAnual year={2026} onYearChange={onYearChange} fechaHoy={HOY} />);
    expect(screen.getByLabelText('Año 2026')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Año anterior' }));
    expect(onYearChange).toHaveBeenCalledWith(2025);
    expect(anuncio).toHaveBeenCalledWith('Mostrando 2025');
  });

  test('2025 → «Año siguiente» anuncia 2026', async () => {
    const anuncio = jest.spyOn(accesibilidad, 'anunciar');
    const onYearChange = jest.fn();
    await render(<MapaCalorAnual year={2025} onYearChange={onYearChange} fechaHoy={HOY} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Año siguiente' }));
    expect(onYearChange).toHaveBeenCalledWith(2026);
    expect(anuncio).toHaveBeenCalledWith('Mostrando 2026');
  });
});

describe('CA-11: macros del resumen del alta en filas', () => {
  test('«CARBOHIDRATOS» en una fila con el valor a la derecha; las tres filas en columna', async () => {
    const Resumen = crearRenderPasoResumen({
      ajustarAguaResumen: jest.fn(),
      ajustarKcalResumen: jest.fn(),
      menor: false,
      metaPropiaPrevia: null,
      ponerTituloPaso: jest.fn(),
      resumen: { calorias: 2200, proteinas: 140, carbohidratos: 250, grasas: 70, agua: 2500, gasto: 2400, ajusteObjetivo: 0 },
    });
    await render(<Resumen />);
    const celda = screen.getByLabelText('Carbohidratos: 250 gramos');
    const estiloCelda = StyleSheet.flatten(celda.props.style);
    expect(estiloCelda.flexDirection).toBe('row');
    expect(estiloCelda.justifyContent).toBe('space-between');
    expect(within(celda).getByText('Carbohidratos')).toBeTruthy();
    expect(within(celda).getByText('250 g')).toBeTruthy();
    expect(screen.getByLabelText('Proteína: 140 gramos')).toBeTruthy();
    expect(screen.getByLabelText('Grasa: 70 gramos')).toBeTruthy();
    const fila = celda.parent;
    expect(StyleSheet.flatten(fila.props.style).flexDirection).toBe('column');
  });
});

describe('Resumen del día: porcentaje y barra distinguen cada nivel', () => {
  const luminancia = (hex) => {
    const canales = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const lineal = canales.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * lineal[0] + 0.7152 * lineal[1] + 0.0722 * lineal[2];
  };
  const contraste = (a, b) => {
    const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
    return (l1 + 0.05) / (l2 + 0.05);
  };

  test('la tinta de cada nivel es distinta y da ≥ 4,5:1 sobre surface', () => {
    const tintas = [0, 1, 2, 3, 4].map((n) => PALETA_NIVELES_VASO[n].tinta);
    expect(new Set(tintas).size).toBe(5);
    tintas.forEach((t) => expect(contraste(t, C.surface)).toBeGreaterThanOrEqual(4.5));
  });

  test.each([
    [0.3, 1],
    [0.5, 2],
  ])('un día al %p (nivel %p) pinta porcentaje y barra con su tinta', async (score, nivel) => {
    await render(
      <DaySummaryModal
        visible
        fechaStr="2026-11-10"
        fechaHoy={HOY}
        resumen={{ score, nivelColor: nivel, areas: { entreno: 1, comida: 0, agua: null, estudio: null, animo: null, sueno: null } }}
        onClose={jest.fn()}
      />
    );
    const tinta = PALETA_NIVELES_VASO[nivel].tinta;
    expect(StyleSheet.flatten(screen.getByText(`${Math.round(score * 100)} %`).props.style).color).toBe(tinta);
    expect(StyleSheet.flatten(screen.getByTestId('barra-dia').props.style).backgroundColor).toBe(tinta);
  });
});
