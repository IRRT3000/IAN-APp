/**
 * Spec 111: mensajes honestos y coherentes (CA-1, CA-4, CA-5, CA-6, CA-7, CA-9, CA-10 y la acción «Ver Nutrición»).
 * Los textos de la revisión semanal (CA-3) están en gastoAdaptativo.test.js y los de Siguiente acción (CA-2) en
 * siguienteAccion.test.js. La IA no interviene en nada de esto.
 */
import '../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { conNumero, plural } from '../src/utils/plural';
import { textoExcesoKcal } from '../src/utils/textosNutricion';
import { textoSemana } from '../src/utils/motivacionEntrenos';
import { estadoAgua, textoEstadoAgua } from '../src/utils/formatoAgua';
import { fechaEncabezado } from '../src/utils/etiquetasFecha';
import { fechaTarjeta } from '../src/utils/tarjetaCompartir';
import { resumenRegistro } from '../src/components/EntrenamientosView';
import TarjetaAgua from '../src/components/nutricion/TarjetaAgua';
import MenuBienvenida from '../src/components/MenuBienvenida';
import * as storage from '../src/services/storage';

jest.mock('../src/components/heatmap/MonthBlock', () => () => null);

const RAIZ = path.resolve('.');
const fuentes = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const ruta = path.join(dir, e.name);
    if (e.isDirectory()) return fuentes(ruta);
    return /\.jsx?$/.test(e.name) ? [ruta] : [];
  });

beforeEach(async () => {
  await AsyncStorage.clear();
});
afterEach(() => {
  jest.restoreAllMocks();
});

describe('CA-4: plural y conNumero', () => {
  test('plural elige la forma según el número', () => {
    expect(plural(1, 'serie', 'series')).toBe('serie');
    expect(plural(0, 'serie', 'series')).toBe('series');
    expect(plural(3, 'serie', 'series')).toBe('series');
  });

  test('conNumero antepone el número', () => {
    expect(conNumero(1, 'serie', 'series')).toBe('1 serie');
    expect(conNumero(3, 'serie', 'series')).toBe('3 series');
    expect(conNumero(0, 'día', 'días')).toBe('0 días');
    expect(conNumero(1, 'materia registrada', 'materias registradas')).toBe('1 materia registrada');
    expect(conNumero(12345, 'paso', 'pasos')).toBe('12\u00a0345 pasos');
  });

  test('ningún texto entre comillas de src/components ni src/utils lleva «(s)» o «(es)»', () => {
    const archivos = [...fuentes(path.join(RAIZ, 'src/components')), ...fuentes(path.join(RAIZ, 'src/utils'))];
    const hallazgos = [];
    archivos.forEach((archivo) => {
      const codigo = fs.readFileSync(archivo, 'utf8');
      const literales = codigo.match(/'[^'\n]*'|"[^"\n]*"|`[^`]*`/g) || [];
      literales.forEach((lit) => {
        // Lo de dentro de ${…} es código (p. ej. `${dos(s)}`), no texto visible.
        const texto = lit.replace(/\$\{[^}]*\}/g, '');
        if (/\((?:s|es)\)/.test(texto)) hallazgos.push(`${path.relative(RAIZ, archivo)}: ${lit.slice(0, 60)}`);
      });
    });
    expect(hallazgos).toEqual([]);
  });

  test('ningún texto JSX suelto (entre «>» y «<») de src/components ni src/utils lleva «(s)» o «(es)»', () => {
    const archivos = [...fuentes(path.join(RAIZ, 'src/components')), ...fuentes(path.join(RAIZ, 'src/utils'))];
    const hallazgos = [];
    archivos.forEach((archivo) => {
      const codigo = fs.readFileSync(archivo, 'utf8');
      (codigo.match(/>[^<>{}]*</g) || []).forEach((trozo) => {
        if (/\w\((?:s|es)\)/.test(trozo)) hallazgos.push(`${path.relative(RAIZ, archivo)}: ${trozo.slice(0, 60)}`);
      });
    });
    expect(hallazgos).toEqual([]);
  });

  test('la pasada de JSX detecta un texto suelto con «(s)»', () => {
    const trozos = '<Text>3 materia(s) registradas</Text>'.match(/>[^<>{}]*</g) || [];
    expect(trozos.some((t) => /\w\((?:s|es)\)/.test(t))).toBe(true);
  });
});

describe('CA-1: textoExcesoKcal', () => {
  test('dentro del margen: «Meta cumplida (+124 kcal)»', () => {
    expect(textoExcesoKcal({ kcal: 2124, meta: 2000, estado: 'cumplida' })).toBe('Meta cumplida (+124 kcal)');
  });
  test('fuera del margen: solo «+500 kcal sobre la meta»', () => {
    expect(textoExcesoKcal({ kcal: 2500, meta: 2000, estado: 'por-encima' })).toBe('+500 kcal sobre la meta');
  });
  test('por debajo, justo en la meta o sin meta: null', () => {
    expect(textoExcesoKcal({ kcal: 1900, meta: 2000, estado: 'cumplida' })).toBeNull();
    expect(textoExcesoKcal({ kcal: 1000, meta: 2000, estado: 'en-curso' })).toBeNull();
    expect(textoExcesoKcal({ kcal: 2000, meta: 2000, estado: 'cumplida' })).toBeNull();
    expect(textoExcesoKcal({ kcal: 2500, meta: 0, estado: 'sin-meta' })).toBeNull();
    expect(textoExcesoKcal({})).toBeNull();
  });
});

describe('CA-5: volumen con etiqueta', () => {
  test('el resumen de la tarjeta dice «volumen 72 kg»', () => {
    const item = { series: 1, pesoMaximo: 12, seriesDetalle: [{ peso: 12, repeticiones: 6 }] };
    expect(resumenRegistro(item)).toContain('volumen 72 kg');
    expect(resumenRegistro(item)).toBe('1 serie · máx 12 kg · volumen 72 kg');
  });
});

describe('CA-6: sin «inmutables»', () => {
  test('la palabra no aparece en src/', () => {
    const hallazgos = fuentes(path.join(RAIZ, 'src')).filter((a) => /inmutables/i.test(fs.readFileSync(a, 'utf8')));
    expect(hallazgos).toEqual([]);
  });
});

describe('CA-7: textoSemana', () => {
  test('4 de 3: «Meta cumplida · 4 días» y el nombre accesible coincide', () => {
    expect(textoSemana({ dias: 4, meta: 3 })).toEqual({
      visible: 'Meta cumplida · 4 días',
      leido: 'Esta semana: meta cumplida, 4 días',
    });
  });
  test('justo en la meta y con 1 día', () => {
    expect(textoSemana({ dias: 3, meta: 3 }).visible).toBe('Meta cumplida · 3 días');
    expect(textoSemana({ dias: 1, meta: 1 })).toEqual({
      visible: 'Meta cumplida · 1 día',
      leido: 'Esta semana: meta cumplida, 1 día',
    });
  });
  test('por debajo: «Semana 2 de 3» (Spec 136)', () => {
    expect(textoSemana({ dias: 2, meta: 3 })).toEqual({ visible: '2 de 3 días esta semana', leido: 'Esta semana: 2 de 3 días' });
    expect(textoSemana({ dias: 0, meta: 1 })).toEqual({ visible: '0 de 1 día esta semana', leido: 'Esta semana: 0 de 1 día' });
  });
});

describe('CA-9: agua', () => {
  test('estadoAgua: tope, neutro, cumplida y en curso (en ese orden)', () => {
    expect(estadoAgua({ ml: 1000, meta: 2000, tope: 10000 })).toBe('en-curso');
    expect(estadoAgua({ ml: 2000, meta: 2000, tope: 10000 })).toBe('cumplida');
    expect(estadoAgua({ ml: 3999, meta: 2000, tope: 10000 })).toBe('cumplida');
    expect(estadoAgua({ ml: 4000, meta: 2000, tope: 10000 })).toBe('neutro');
    expect(estadoAgua({ ml: 10000, meta: 2000, tope: 10000 })).toBe('tope');
    expect(estadoAgua({ ml: 10000, meta: 0, tope: 10000 })).toBe('tope');
    expect(estadoAgua({ ml: 500, meta: 0, tope: 10000 })).toBe('en-curso');
  });

  test('textos con formatearCantidadAgua', () => {
    expect(textoEstadoAgua('neutro', { ml: 4500, tope: 10000 })).toBe('Llevas 4,5 L hoy.');
    expect(textoEstadoAgua('tope', { ml: 10000, tope: 10000 })).toBe('Llegaste al tope diario de 10 L.');
    expect(textoEstadoAgua('cumplida', { ml: 2000, tope: 10000 })).toBe('Meta cumplida');
    expect(textoEstadoAgua('en-curso', { ml: 100, tope: 10000 })).toBeNull();
  });

  const HOY = '2026-11-28';
  const montarAgua = async (ml) => {
    await AsyncStorage.setItem(storage.STORAGE_KEY_AGUA, JSON.stringify({ [HOY]: ml }));
    await render(<TarjetaAgua fecha={HOY} metaGuardada={2000} />);
    await act(async () => {});
  };

  test('a 2 L sale «Meta cumplida»', async () => {
    await montarAgua(2000);
    expect(await screen.findByText('Meta cumplida')).toBeTruthy();
    expect(screen.queryByText(/Llevas/)).toBeNull();
  });

  test('a 4,5 L sale «Llevas 4,5 L hoy.» sin «Meta cumplida»', async () => {
    await montarAgua(4500);
    expect(await screen.findByText('Llevas 4,5 L hoy.')).toBeTruthy();
    expect(screen.queryByText('Meta cumplida')).toBeNull();
    expect(screen.getByRole('button', { name: '+ 250 ml: añadir un vaso de agua' })).toBeEnabled();
  });

  test('a 10 L sale el tope y «+» queda deshabilitado', async () => {
    await montarAgua(10000);
    expect(await screen.findByText('Llegaste al tope diario de 10 L.')).toBeTruthy();
    expect(screen.queryByText('Meta cumplida')).toBeNull();
    expect(screen.getByRole('button', { name: '+ 250 ml: añadir un vaso de agua' })).toBeDisabled();
  });
});

describe('CA-10: el año en las fechas de otro año', () => {
  test('fechaEncabezado de 2025 con hoy en 2026 lleva «de 2025»', () => {
    expect(fechaEncabezado('2025-11-29', '2026-11-29')).toBe('Sábado, 29 de noviembre de 2025');
  });
  test('una fecha del año actual va sin año', () => {
    expect(fechaEncabezado('2026-11-28', '2026-11-29')).toBe('Sábado, 28 de noviembre');
  });
  test('sin hoy explícito usa la fecha local de hoy', () => {
    const hoy = storage.obtenerFechaLocal();
    expect(fechaEncabezado(hoy)).not.toMatch(/ de \d{4}$/);
  });
  test('la tarjeta para compartir no repite el año', () => {
    expect(fechaTarjeta('2025-11-29')).toBe('Sábado, 29 de noviembre de 2025');
  });
});

describe('Inicio: acciones nuevas de Siguiente acción', () => {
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
  const montar = async (props) => {
    const h = { onIrANutricion: jest.fn(), onIrAFitnessTracker: jest.fn(), onIrAHeatmap: jest.fn() };
    await render(
      <MenuBienvenida
        fechaHoy={storage.obtenerFechaLocal()}
        entrenamientos={[]}
        resumenAnual={{}}
        perfilUsuario={PERFIL}
        totalEjerciciosHoy={1}
        datosCargados
        {...h}
        {...props}
      />
    );
    await act(async () => {});
    return h;
  };

  test('con kcal muy por encima, «Ver Nutrición» aparece y navega', async () => {
    const h = await montar({ caloriasHoy: 9000, comidasHoy: 3 });
    expect(await screen.findByText('Hoy vas por encima de tu meta de calorías.')).toBeTruthy();
    expect(screen.queryByText('Vas al día. Sigue así.')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Ver Nutrición' }));
    expect(h.onIrANutricion).toHaveBeenCalledTimes(1);
  });

  test('sin los datos de App cargados no se muestra la tarjeta (nada de «Vas al día» un instante)', async () => {
    await montar({ caloriasHoy: 0, comidasHoy: null, datosCargados: false });
    expect(screen.queryByText('SIGUIENTE ACCIÓN')).toBeNull();
    expect(screen.queryByText('Vas al día. Sigue así.')).toBeNull();
    expect(screen.queryByText('Aún no anotas comida hoy.')).toBeNull();
  });

  test('anillo del agua: check entre la meta y el doble, como en Nutrición', async () => {
    const checkAgua = () => within(screen.getByTestId('anillo-celda-agua', { includeHiddenElements: true })).queryByTestId('anillo-cumplido', { includeHiddenElements: true });
    await AsyncStorage.setItem(storage.STORAGE_KEY_AGUA, JSON.stringify({ [storage.obtenerFechaLocal()]: 4500 }));
    await AsyncStorage.setItem('@fitness_tracker_preferencias_v1', JSON.stringify({ metaAguaMl: 2000 }));
    await montar({ comidasHoy: 2 });
    await waitFor(() => expect(screen.getByRole('button', { name: /^Agua: 4,5 L de 2 L/ })).toBeTruthy());
    expect(checkAgua()).toBeNull();
    screen.unmount();
    await AsyncStorage.setItem(storage.STORAGE_KEY_AGUA, JSON.stringify({ [storage.obtenerFechaLocal()]: 2500 }));
    await montar({ comidasHoy: 2 });
    await waitFor(() => expect(screen.getByRole('button', { name: /^Agua: 2,5 L de 2 L/ })).toBeTruthy());
    expect(checkAgua()).toBeTruthy();
  });

  test('sin comida hoy: «Aún no anotas comida hoy.» con «Registrar comida»', async () => {
    await montar({ caloriasHoy: 0, comidasHoy: 0 });
    expect(await screen.findByText('Aún no anotas comida hoy.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Registrar comida' })).toBeTruthy();
  });
});
