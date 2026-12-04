/**
 * Spec 307: pulido de Android (hallazgos A-7 a A-12 del emulador de 360 dp).
 */
import '../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import React from 'react';
import { Platform, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { reloadAppAsync } from 'expo';
import { crearRenderModalBascula } from '../src/components/cambioFisico/renderModalBascula';
import { styles as estilosFisico } from '../src/components/cambioFisico/estilos';
import { Text } from '../src/components/base/Texto';
import SeccionPantalla, {
  AVISO_TEMA_SIN_RECARGA,
  ESPERA_RECARGA_TEMA_MS,
} from '../src/components/configuracion/SeccionPantalla';
import { restaurarRespaldo } from '../src/services/respaldo';
import { CLAVE_RESUMEN_RUTINA } from '../src/services/resumenRutina';
import { fraseRitmo } from '../src/components/cambioFisico/GraficaPeso';
import { diasDelRitmo, ritmoSemanal } from '../src/utils/tendenciaPeso';
import { GLOSARIO } from '../src/constants/glosario';
import CatalogoEjerciciosModal from '../src/components/CatalogoEjerciciosModal';

jest.mock('expo', () => ({ ...jest.requireActual('expo'), reloadAppAsync: jest.fn(() => Promise.resolve()) }));

const leer = (ruta) => fs.readFileSync(path.resolve(ruta), 'utf8');
const plano = (estilo) => StyleSheet.flatten(estilo) || {};

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('CA-1: «Contexto del chequeo» cabe', () => {
  const ctx = (claveIA) => ({
    ajustarHora12: jest.fn(),
    ajustarMinutos12: jest.fn(),
    ajustarPesoBascula: jest.fn(),
    analizando: false,
    claveIA,
    confirmarYAnalizarCambioFisico: jest.fn(),
    irAConfiguracionIA: jest.fn(),
    fotosSeleccionadas: ['a.jpg'],
    hora12: 8,
    minutos12: 0,
    modalVisible: true,
    momentoDia: 'En ayunas',
    pesoAjustado: true,
    pesoSeleccionadoKg: 80.5,
    setModalVisible: jest.fn(),
    setMomentoDia: jest.fn(),
    textoDiferenciaBase: 'En tu peso base (80,5 kg). Ajusta si cambió.',
  });
  const montar = async (claveIA) => render(crearRenderModalBascula(ctx(claveIA))());
  const esScroll = (n) => typeof n.type === 'string' && /ScrollView/.test(n.type);
  const scrollDe = (nodo) => {
    for (let n = nodo.parent; n; n = n.parent) if (esScroll(n)) return n;
    return null;
  };
  const dentroDeScroll = (nodo) => scrollDe(nodo) !== null;

  test('«Cancelar» y la acción de IA quedan fuera del ScrollView, que encoge', async () => {
    await montar({ disponible: true, cargando: false });
    expect(dentroDeScroll(screen.getByRole('button', { name: 'Cancelar' }))).toBe(false);
    expect(dentroDeScroll(screen.getByRole('button', { name: 'Analizar con IA' }))).toBe(false);
    expect(dentroDeScroll(screen.getByText(/^Contexto del chequeo/))).toBe(true);
    const scroll = scrollDe(screen.getByText(/^Contexto del chequeo/));
    expect(plano(scroll.props.style).flexShrink).toBe(1);
    expect(plano(scroll.props.style).maxHeight).toBeUndefined();
    expect(plano(scroll.props.contentContainerStyle).flexGrow).toBeUndefined();
    expect(typeof estilosFisico.contenedorModal.maxHeight).toBe('string');
  });

  test('chips de momento envuelven y la diferencia va centrada en 2 líneas dentro del círculo', async () => {
    await montar({ disponible: true, cargando: false });
    expect(estilosFisico.filaMomentosDia.flexWrap).toBe('wrap');
    expect(estilosFisico.chipMomentoModal.flex).toBeUndefined();
    const diferencia = screen.getByText(/^En tu peso base/);
    expect(diferencia.props.numberOfLines).toBe(2);
    expect(plano(diferencia.props.style).textAlign).toBe('center');
    expect(plano(diferencia.props.style).maxWidth).toBeLessThan(estilosFisico.anilloBasculaExterno.width);
  });

  test.each([
    ['sin clave', { disponible: false, cargando: false }, true],
    ['cargando', { disponible: false, cargando: true }, false],
    ['sin saber aún', undefined, false],
    ['con clave', { disponible: true, cargando: false }, false],
  ])('%s: línea de las fotos con su análisis', async (_caso, claveIA, visible) => {
    await montar(claveIA);
    const linea = screen.queryByText('Las fotos se guardan junto con su análisis de IA.');
    expect(Boolean(linea)).toBe(visible);
    if (linea) expect(dentroDeScroll(linea)).toBe(false);
  });
});

describe('CA-2: texto completo en Android', () => {
  const original = Platform.OS;
  afterEach(() => {
    Platform.OS = original;
  });

  test('en Android, Text usa textBreakStrategy «simple» salvo que se pida otra', async () => {
    Platform.OS = 'android';
    await render(
      <>
        <Text testID="a">650 / 2070</Text>
        <Text testID="b" textBreakStrategy="balanced">
          Sesiones de hoy
        </Text>
      </>
    );
    expect(screen.getByTestId('a').props.textBreakStrategy).toBe('simple');
    expect(screen.getByTestId('b').props.textBreakStrategy).toBe('balanced');
  });

  test.each(['ios', 'web'])('en %s no se añade la prop', async (os) => {
    Platform.OS = os;
    await render(<Text testID="a">650 / 2070</Text>);
    expect(screen.getByTestId('a').props.textBreakStrategy).toBeUndefined();
  });
});

describe('CA-3: el tema se aplica o lo dice', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    reloadAppAsync.mockReset();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  const elegirOscuro = async () => {
    await render(<SeccionPantalla />);
    await act(async () => {});
    await act(async () => {
      await fireEvent.press(screen.getByText('Oscuro'));
    });
  };

  test('si la app no se recarga en 2 s, aparece el aviso', async () => {
    reloadAppAsync.mockImplementation(() => Promise.resolve());
    await elegirOscuro();
    expect(screen.queryByText(AVISO_TEMA_SIN_RECARGA)).toBeNull();
    await act(async () => {
      jest.advanceTimersByTime(ESPERA_RECARGA_TEMA_MS);
    });
    const aviso = screen.getByText(AVISO_TEMA_SIN_RECARGA);
    expect(aviso.props.accessibilityLiveRegion).toBe('polite');
    expect(aviso.props.role).toBe('alert');
    expect(AVISO_TEMA_SIN_RECARGA).toBe('Cierra y vuelve a abrir IXN para ver el tema nuevo.');
  });

  test('si la recarga falla, sale solo el aviso de siempre (sin duplicar)', async () => {
    reloadAppAsync.mockImplementation(() => Promise.reject(new Error('sin recarga')));
    await elegirOscuro();
    await act(async () => {
      jest.advanceTimersByTime(ESPERA_RECARGA_TEMA_MS);
    });
    expect(screen.queryByText(AVISO_TEMA_SIN_RECARGA)).toBeNull();
  });

  test('al desmontar antes de 2 s, el temporizador se limpia', async () => {
    reloadAppAsync.mockImplementation(() => new Promise(() => {}));
    const armar = jest.spyOn(global, 'setTimeout');
    const limpiar = jest.spyOn(global, 'clearTimeout');
    await elegirOscuro();
    const llamada = armar.mock.calls.findIndex(([, ms]) => ms === ESPERA_RECARGA_TEMA_MS);
    expect(llamada).toBeGreaterThanOrEqual(0);
    const id = armar.mock.results[llamada].value;
    await act(async () => {
      screen.unmount();
    });
    expect(limpiar).toHaveBeenCalledWith(id);
    armar.mockRestore();
    limpiar.mockRestore();
  });
});

describe('CA-4: «Ir a Configuración» lleva a la clave', () => {
  test('la lista sigue a Gemini mientras las secciones de arriba crecen y para al arrastrar', () => {
    const panel = leer('src/components/PanelConfiguracionLateral.jsx');
    expect(panel).toMatch(/VENTANA_SEGUIR_GEMINI_MS/);
    expect(panel).toMatch(/onScrollBeginDrag=\{\(\) => \{\s*desplazarAGeminiRef\.current = false;/);
    // El caso de render (640 → 650) está en configuracionPantalla.test.js (CA-7).
  });
});

describe('CA-5: restaurar no deja restos', () => {
  test('restaurar un respaldo borra el resumen «Rutina terminada» guardado', async () => {
    await AsyncStorage.setItem(
      CLAVE_RESUMEN_RUTINA,
      JSON.stringify({ fecha: '2026-12-04', nombre: 'Pierna', minutos: 40, ejercicios: 4, series: 12, volumen: 3000, records: [] })
    );
    await restaurarRespaldo({ ok: true, datos: {}, fotos: [] });
    expect(await AsyncStorage.getItem(CLAVE_RESUMEN_RUTINA)).toBeNull();
  });
});

describe('CA-6: detalles', () => {
  test('(a) edad en minúsculas y raya larga sin fecha', () => {
    const paso = leer('src/components/onboarding/renderPasoNacimiento.js');
    expect(paso).toMatch(/: '—'\} años`/);
    expect(paso).not.toMatch(/AÑOS/);
  });

  test('(b) «Continuar a báscula y hora» en mayúscula solo al inicio', () => {
    const cabecera = leer('src/components/cambioFisico/renderCabeceraLista.js');
    expect(cabecera).toMatch(/Continuar a báscula y hora \(/);
    expect(leer('src/components/cambioFisico/renderModalBascula.js')).toMatch(/Contexto del chequeo \(/);
  });

  test('(c) descartar el cronómetro no redondea hacia arriba', () => {
    const estudio = leer('src/components/EstudioView.jsx');
    expect(estudio).toMatch(/Math\.floor\(\(Number\(transcurridoCrono\(\)\) \|\| 0\) \/ 60000\)/);
    expect(estudio).toMatch(/Se perderán \$\{minutosMedidos\} min medidos\./);
  });

  test('(d) la frase de ritmo nombra su periodo', () => {
    const r = (fecha, pesoKg) => ({ fecha, pesoKg, tendenciaExacta: pesoKg, tendenciaKg: pesoKg });
    const serie = [r('2026-09-01', 82), r('2026-11-20', 80.2), r('2026-11-27', 80.1), r('2026-12-04', 80)];
    expect(diasDelRitmo(serie)).toBe(14);
    expect(ritmoSemanal(serie)).toBe(-0.1);
    expect(fraseRitmo(-0.1, '', 14)).toBe('Bajas 0,1 kg por semana en los últimos 14 días.');
    expect(fraseRitmo(0, '', 14)).toBe('Te mantienes estable.');
    expect(fraseRitmo(-0.4, '')).toBe('Bajas 0,4 kg por semana.');
    expect(diasDelRitmo([r('2026-12-01', 80)])).toBeNull();
  });

  test('(e) marcar una serie como hecha cierra el teclado', () => {
    const live = leer('src/components/LiveModeModal.jsx');
    const i = live.indexOf('const alternarHecha');
    const j = live.indexOf('pedirMostrarSiguiente();', i);
    expect(live.slice(i, j)).toMatch(/Keyboard\.dismiss\(\);/);
  });

  test('(f) el nombre de «Registrar comida» se ata al ancho de la tarjeta', () => {
    const modal = leer('src/components/ModalComidaManual.jsx');
    // Spec 311 (CA-2): el borde y el ancho los lleva el View que envuelve al TextInput.
    expect(modal).toMatch(/style=\{\[styles\.inputSimple, propios\.campoNombre, propios\.marcoNombre\]\}/);
    // Spec 308 (CA-5): sin maxWidth en porcentaje (dejaba el borde derecho 1–2 px fuera).
    expect(modal).toMatch(/campoNombre: \{ alignSelf: 'stretch' \}/);
  });

  test('(g) la ayuda del mapa no dice «más claro»', () => {
    const mapa = GLOSARIO.find((g) => g.clave === 'mapa');
    expect(mapa.explicacion).toMatch(/Cuanto más intenso el color, más completaste ese día\./);
    expect(mapa.explicacion).not.toMatch(/más claro/);
  });

  test('(h) «Kilos movidos» limita sus líneas (Spec 308: hasta 2, con la fila alineada arriba)', () => {
    const entrenos = leer('src/components/EntrenamientosView.jsx');
    expect(entrenos).toMatch(/etiqueta: 'Kilos movidos', .*lineasEtiqueta: 2/);
    expect(leer('src/components/base/Metrica.jsx')).toMatch(/numberOfLines=\{lineasEtiqueta\}/);
  });

  test('(i) «Nuevo ejercicio» empieza en el grupo filtrado y sube con el teclado en Android', async () => {
    await render(<CatalogoEjerciciosModal visible onCerrar={jest.fn()} onSeleccionarEjercicio={jest.fn()} />);
    await fireEvent.press(screen.getByLabelText('Filtrar por Espalda'));
    await fireEvent.press(screen.getByLabelText('Crear ejercicio personalizado'));
    expect(screen.getByLabelText('Grupo muscular Espalda').props.accessibilityState?.checked ?? screen.getByLabelText('Grupo muscular Espalda').props['aria-checked']).toBe(true);
    expect(leer('src/components/CatalogoEjerciciosModal.jsx')).toMatch(/behavior=\{Platform\.OS === 'ios' \? 'padding' : 'height'\}/);
  });
});
