/**
 * Estudio más ligero (Spec 100, CA-1 a CA-5) y fechas con año (revisión de la 098).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native';
import SesionEstudioModal from '../src/components/SesionEstudioModal';
import TarjetaSesionEstudio from '../src/components/TarjetaSesionEstudio';
import DetalleSesionEstudioModal from '../src/components/DetalleSesionEstudioModal';
import ResumenEstudioCard from '../src/components/ResumenEstudioCard';
import ModalAnotarPeso from '../src/components/cambioFisico/ModalAnotarPeso';
import {
  actualizarSesionEstudio,
  claveSesionesDeMes,
  guardarSesionEstudio,
  STORAGE_KEY_MATERIAS,
} from '../src/services/estudioStorage';
import { construirPromptEstudioDelDia, analizarEstudioDelDiaConGemini } from '../src/services/gemini';
import { construirContextoResumenEstudio, hayApuntesHoy, normalizarResumenEstudio } from '../src/utils/resumenEstudio';
import { obtenerFechaLocal } from '../src/utils/dateUtilsLocal';
import { etiquetaFechaConAnioSiOtro } from '../src/utils/etiquetasFecha';
import { useEstudio } from '../src/utils/useEstudio';

jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(() => ({ play: jest.fn(), seekTo: jest.fn(), volume: 1 })),
  setAudioModeAsync: jest.fn(async () => {}),
}));
jest.mock('../src/services/gemini', () => ({
  ...jest.requireActual('../src/services/gemini'),
  analizarEstudioDelDiaConGemini: jest.fn(),
}));

const MATERIAS = [{ id: 'm1', nombre: 'Cálculo', categoria: 'Escuela' }];
const HOY = obtenerFechaLocal();

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  // Spec 135 (D1): la materia se valida con la lista guardada, no con la que se pasa.
  await AsyncStorage.setItem(STORAGE_KEY_MATERIAS, JSON.stringify(MATERIAS));
});

describe('CA-2: almacenamiento', () => {
  test('sin comprensión ni apuntes guarda { comprension: null, apuntes: "" } en el índice 0', async () => {
    await guardarSesionEstudio(
      { materiaId: 'm1', tema: 'Derivadas', minutos: 45, comprension: null, apuntes: '', fecha: HOY },
      { fechaHoy: HOY, materias: MATERIAS }
    );
    const guardadas = JSON.parse(await AsyncStorage.getItem(claveSesionesDeMes(HOY)));
    expect(guardadas[0]).toMatchObject({ fecha: HOY, comprension: null, apuntes: '', tema: 'Derivadas' });
  });

  test('actualizar una sesión antigua con «Bien» y apuntes los conserva', async () => {
    const vieja = {
      id: 's1', fecha: HOY, materiaId: 'm1', tema: 'Límites', comprension: 'Bien', minutos: 30,
      apuntes: 'Límites laterales y continuidad.', creadaEn: 1, editadaEn: null,
    };
    await AsyncStorage.setItem(claveSesionesDeMes(HOY), JSON.stringify([vieja]));
    const r = await actualizarSesionEstudio('s1', HOY, { ...vieja, minutos: 40 }, { materias: MATERIAS });
    expect(r).toMatchObject({ comprension: 'Bien', apuntes: 'Límites laterales y continuidad.', minutos: 40 });
  });

  test('un respaldo con sesiones antiguas y nuevas pasa la validación y se restaura idéntico', async () => {
    const respaldo = require('../src/services/respaldo');
    const sesiones = [
      { id: 'n', fecha: HOY, materiaId: 'm1', tema: 'Derivadas', comprension: null, minutos: 45, apuntes: '' },
      { id: 'v', fecha: HOY, materiaId: 'm1', tema: 'Límites', comprension: 'Bien', minutos: 30, apuntes: 'Notas largas.' },
    ];
    const datos = {
      '@fitness_tracker_materias_v1': JSON.stringify(MATERIAS),
      [claveSesionesDeMes(HOY)]: JSON.stringify(sesiones),
    };
    const validado = respaldo.validarRespaldo({
      app: 'mi-fitness-app', version: 1, creado: '2026-11-29 10:00', plataforma: 'android', datos, fotos: [],
    });
    expect(validado.ok).toBe(true);
    await respaldo.restaurarRespaldo(validado);
    expect(JSON.parse(await AsyncStorage.getItem(claveSesionesDeMes(HOY)))).toEqual(sesiones);
  });
});

describe('CA-3: formulario', () => {
  const montar = async (props = {}) => {
    const onGuardar = jest.fn(async () => {});
    await render(
      <SesionEstudioModal
        visible
        materias={MATERIAS}
        fechaSeleccionada={HOY}
        fechaHoy={HOY}
        onCerrar={jest.fn()}
        onGuardar={onGuardar}
        {...props}
      />
    );
    return onGuardar;
  };

  test('al abrir no hay comprensión marcada y guarda con null y apuntes vacíos', async () => {
    const onGuardar = await montar();
    screen.getAllByRole('radio', { name: /^Comprensión: / }).forEach((r) => {
      expect(r).not.toBeChecked();
    });
    expect(screen.getByText('Nivel de comprensión (opcional)')).toBeTruthy();
    expect(screen.getByText('Apuntes (opcional)')).toBeTruthy();
    expect(screen.getByLabelText('Nivel de comprensión, opcional').props.accessibilityRole).toBe('radiogroup');
    await fireEvent.changeText(screen.getByLabelText('Tema estudiado'), 'Derivadas');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar sesión de estudio' }));
    expect(onGuardar).toHaveBeenCalledWith(
      expect.objectContaining({ materiaId: 'm1', tema: 'Derivadas', minutos: 45, comprension: null, apuntes: '' })
    );
  });

  test('dos toques sobre «Bien» lo dejan sin marcar', async () => {
    await montar();
    const bien = () => screen.getByRole('radio', { name: 'Comprensión: Bien' });
    await fireEvent.press(bien());
    expect(bien()).toBeChecked();
    await fireEvent.press(bien());
    expect(bien()).not.toBeChecked();
  });

  test('sin tema muestra el error y no guarda', async () => {
    const onGuardar = await montar();
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar sesión de estudio' }));
    expect(screen.getByText('El tema es obligatorio.')).toBeTruthy();
    expect(onGuardar).not.toHaveBeenCalled();
  });

  test('editar una sesión con «No tanto» la abre marcada', async () => {
    await montar({
      esEdicion: true,
      sesionInicial: { id: 's1', fecha: HOY, materiaId: 'm1', tema: 'Series', comprension: 'No tanto', minutos: 30, apuntes: '' },
    });
    expect(screen.getByRole('radio', { name: 'Comprensión: No tanto' })).toBeChecked();
  });

  test('minutosIniciales: 30 marca el chip y 37 va en «Otro»', async () => {
    await montar({ minutosIniciales: 30 });
    expect(screen.getByRole('radio', { name: '30 minutos' })).toBeChecked();
    await screen.unmount();
    await montar({ minutosIniciales: 37 });
    expect(screen.getByLabelText('Minutos, otro valor').props.value).toBe('37');
  });
});

describe('CA-4: tarjeta y detalle sin comprensión ni apuntes', () => {
  const sesion = { id: 's1', fecha: HOY, materiaId: 'm1', tema: 'Derivadas', comprension: null, minutos: 45, apuntes: '' };

  test('la tarjeta no tiene insignia', async () => {
    await render(<TarjetaSesionEstudio sesion={sesion} nombreMateria="Cálculo" categoriaMateria="Escuela" />);
    for (const nivel of ['Bien', 'Más o menos', 'No tanto', 'Nada']) {
      expect(screen.queryByText(nivel)).toBeNull();
    }
    expect(screen.queryByText(/undefined|null/)).toBeNull();
  });

  test('el detalle muestra «SIN INDICAR» y no la sección de apuntes', async () => {
    await render(<DetalleSesionEstudioModal visible sesion={sesion} materia={MATERIAS[0]} onCerrar={jest.fn()} />);
    expect(screen.getByText('Sin indicar')).toBeTruthy();
    expect(screen.queryByText('Apuntes y notas')).toBeNull();
    expect(screen.queryByText(/undefined|null/)).toBeNull();
  });
});

describe('CA-5: IA', () => {
  const sinApuntes = { id: 'a', fecha: HOY, materiaId: 'm1', tema: 'Derivadas', comprension: null, minutos: 45, apuntes: '', creadaEn: 1 };
  const conApuntes = { id: 'b', fecha: HOY, materiaId: 'm1', tema: 'Integrales', comprension: 'Bien', minutos: 30, apuntes: 'Regla de Barrow y ejemplos.', creadaEn: 2 };

  test('el contexto lleva comprension null, no «Bien»', () => {
    const ayer = obtenerFechaLocal(new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate() - 1));
    const ctx = construirContextoResumenEstudio({
      sesiones: [sinApuntes, { ...sinApuntes, id: 'p', fecha: ayer }],
      materias: MATERIAS,
      fechaHoy: HOY,
    });
    expect(ctx.sesionesHoy[0].comprension).toBeNull();
    expect(ctx.sesionesPrevias[0].comprension).toBeNull();
  });

  test('el prompt marca «Sin apuntes» y «no la indicó» sin «undefined» ni «null»', () => {
    const ayer = obtenerFechaLocal(new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate() - 1));
    const ctx = construirContextoResumenEstudio({
      sesiones: [sinApuntes, conApuntes, { ...sinApuntes, id: 'p', fecha: ayer }],
      materias: MATERIAS,
      fechaHoy: HOY,
    });
    const prompt = construirPromptEstudioDelDia(ctx, { edadTexto: '20 años', fechaLegible: 'hoy', hora12h: '10:00 a. m.' });
    expect(prompt).toContain('Sin apuntes');
    expect(prompt).toContain('no la indicó');
    expect(prompt).toContain('"""\n   Regla de Barrow y ejemplos.\n   """');
    expect(prompt).not.toMatch(/undefined|null/);
    expect(prompt).toContain('No inventes la comprensión');
  });

  test('un tema por repasar con comprensión null se descarta sin romper', () => {
    const r = normalizarResumenEstudio(
      {
        resumenSimple: 'Bien.',
        resumenDetallado: 'Detalle.',
        veredicto: 7,
        temasPorRepasar: [
          { materia: 'Cálculo', tema: 'Derivadas', comprension: null, sugerencia: 'x' },
          { materia: 'Cálculo', tema: 'Integrales', comprension: 'No tanto', sugerencia: 'y' },
        ],
      },
      { minutosTotales: 75, materias: [] }
    );
    expect(r.temasPorRepasar.map((t) => t.tema)).toEqual(['Integrales']);
  });

  test('hayApuntesHoy solo cuenta apuntes de texto no vacíos', () => {
    expect(hayApuntesHoy([sinApuntes, { ...sinApuntes, apuntes: '   ' }, { ...sinApuntes, apuntes: null }])).toBe(false);
    expect(hayApuntesHoy([sinApuntes, conApuntes])).toBe(true);
    expect(hayApuntesHoy(undefined)).toBe(false);
  });

  test('ResumenEstudioCard: sin apuntes muestra el aviso; con apuntes, el botón', async () => {
    // Spec 291 (CA-5): la falta de clave manda sobre el motivo; con clave, la fila dice el motivo y su nombre lo explica.
    const espiaClave = jest
      .spyOn(require('../src/services/apiKeyStorage'), 'cargarApiKeyGemini')
      .mockResolvedValue('CLAVE_DE_PRUEBA_1234567890abcdef');
    await render(<ResumenEstudioCard esHoy hayDatos sesionesHoy={[sinApuntes]} onAnalizar={jest.fn()} />);
    await act(async () => {});
    expect(
      screen.getByRole('button', {
        name: 'Resumen de hoy: analizar mi día de estudio con inteligencia artificial. No disponible: Añade apuntes a una sesión de hoy para analizarla con IA.',
      })
    ).toBeTruthy();
    expect(screen.getByText('Añade apuntes a una sesión de hoy para analizarla con IA')).toBeTruthy();
    await screen.unmount();
    await render(<ResumenEstudioCard esHoy hayDatos sesionesHoy={[sinApuntes, conApuntes]} onAnalizar={jest.fn()} />);
    // Spec 115: con o sin clave (sin clave, el nombre añade el motivo), el nombre empieza igual.
    expect(screen.getByRole('button', { name: /^Resumen de hoy: analizar mi día de estudio con inteligencia artificial/ })).toBeTruthy();
    espiaClave.mockRestore();
  });

  test('manejarAnalizar no llama a Gemini sin apuntes hoy', async () => {
    const { result } = await renderHook(() =>
      useEstudio({ sesionesExternas: [sinApuntes], materiasExternas: MATERIAS })
    );
    await act(async () => {
      await result.current.manejarAnalizar();
    });
    expect(analizarEstudioDelDiaConGemini).not.toHaveBeenCalled();
  });
});

describe('Revisión de la 098: el año aparece si la fecha no es de este año', () => {
  test('etiquetaFechaConAnioSiOtro', () => {
    expect(etiquetaFechaConAnioSiOtro('2026-11-27', '2026-11-29')).toBe('viernes 27 de noviembre');
    expect(etiquetaFechaConAnioSiOtro('2025-12-31', '2026-01-02')).toBe('miércoles 31 de diciembre de 2025');
    expect(etiquetaFechaConAnioSiOtro('2025-12-31', undefined)).toBe('miércoles 31 de diciembre');
  });

  test('«Fecha: …» de la sesión y «Día: …» del peso llevan el año', async () => {
    await render(
      <SesionEstudioModal
        visible
        materias={MATERIAS}
        fechaSeleccionada="2025-12-31"
        fechaHoy="2026-01-02"
        onCerrar={jest.fn()}
        onGuardar={jest.fn()}
      />
    );
    expect(screen.getByText('Fecha: miércoles 31 de diciembre de 2025')).toBeTruthy();
    await screen.unmount();

    await render(<ModalAnotarPeso visible fecha="2025-12-31" fechaHoy="2026-01-02" onCerrar={jest.fn()} onGuardar={jest.fn()} />);
    // Spec 168: el día va en «Otro día», con la fecha legible y el año si es de otro.
    // Spec 308 (CA-7b): el chip muestra «mié 31 dic» y la fecha larga con el año queda como nombre accesible.
    expect(screen.getByText('mié 31 dic')).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Miércoles, 31 de diciembre de 2025' })).toBeTruthy();
    await screen.unmount();

    await render(<ModalAnotarPeso visible fecha="2026-11-27" fechaHoy="2026-11-29" onCerrar={jest.fn()} onGuardar={jest.fn()} />);
    expect(screen.getByText('vie 27 nov')).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Viernes, 27 de noviembre' })).toBeTruthy();
  });
});
