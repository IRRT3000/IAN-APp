/**
 * Spec 096, CA-9 y CA-10: confirmar antes de descartar en los formularios (móvil, con Alert.alert espiado).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { Alert } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import ModalComidaManual from '../src/components/ModalComidaManual';
import ModalAnalisisComida from '../src/components/ModalAnalisisComida';
import ModalMetaNutricion from '../src/components/ModalMetaNutricion';
import ModalAnotarPeso from '../src/components/cambioFisico/ModalAnotarPeso';
import { MOMENTOS_DIA, obtenerEstadoHoraInicial } from '../src/components/cambioFisico/base';
import ModalPesoObjetivo from '../src/components/cambioFisico/ModalPesoObjetivo';
import SesionEstudioModal from '../src/components/SesionEstudioModal';
import GestionMateriasModal from '../src/components/GestionMateriasModal';
import CatalogoEjerciciosModal from '../src/components/CatalogoEjerciciosModal';
import NotaEjercicio from '../src/components/entrenamientos/NotaEjercicio';
import ModalCardio from '../src/components/entrenamientos/ModalCardio';
import * as storage from '../src/services/storage';

const HOY = '2026-11-29';
const MATERIAS = [{ id: 'm1', nombre: 'Matemáticas', categoria: 'Escuela' }];
const META = { calorias: 2000, proteinas: 150, carbohidratos: 200, grasas: 60 };

const buscarTodos = (nodo, cumple, acc = []) => {
  if (!nodo || typeof nodo !== 'object') return acc;
  if (Array.isArray(nodo)) {
    nodo.forEach((h) => buscarTodos(h, cumple, acc));
    return acc;
  }
  if (cumple(nodo)) acc.push(nodo);
  buscarTodos(nodo.children, cumple, acc);
  return acc;
};

/** Atrás de Android / Escape: onRequestClose del modal visible de más arriba. */
const requestClose = async () => {
  const modales = buscarTodos(
    screen.toJSON(),
    (n) => typeof n.props?.onRequestClose === 'function' && n.props.visible !== false
  );
  const superior = modales[modales.length - 1];
  await act(async () => {
    superior.props.onRequestClose();
  });
};

const pulsar = (nombre) => fireEvent.press(screen.getByRole('button', { name: nombre }));

const descartar = async () => {
  const botones = Alert.alert.mock.calls[Alert.alert.mock.calls.length - 1][2];
  await act(async () => {
    botones.find((b) => b.text === 'Descartar').onPress();
  });
};

const ALERTA = ['Descartar cambios', '¿Descartar los cambios?', expect.any(Array)];

beforeEach(() => {
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

// Cada caso: cómo montarlo, sus salidas (X/Cancelar) y un cambio.
const CASOS = [
  {
    nombre: 'ModalComidaManual',
    montar: (onCerrar) => (
      <ModalComidaManual visible tipoInicial="Comida" onCerrar={onCerrar} onGuardar={jest.fn()} />
    ),
    salidas: ['Cerrar sin guardar', 'Cancelar'],
    cambiar: () => fireEvent.changeText(screen.getByLabelText('Nombre del plato, obligatorio'), 'Arroz'),
  },
  {
    nombre: 'ModalAnalisisComida',
    montar: (onCerrar) => (
      <ModalAnalisisComida
        visible
        fotoUri="file:///foto.jpg"
        fotoBase64="abc"
        momentoSugerido="Comida"
        onCambiarFoto={jest.fn()}
        onCerrar={onCerrar}
        onGuardar={jest.fn()}
      />
    ),
    salidas: ['Cerrar análisis de comida'],
    cambiar: () => fireEvent.changeText(screen.getByLabelText('Detalles de la comida, opcional'), 'con queso'),
  },
  {
    nombre: 'ModalMetaNutricion',
    montar: (onCerrar) => (
      <ModalMetaNutricion
        visible
        metaActiva={META}
        metaAutomatica={META}
        onCerrar={onCerrar}
        onGuardar={jest.fn()}
        onRecalcular={jest.fn()}
      />
    ),
    salidas: ['Cerrar sin guardar', 'Cancelar'],
    cambiar: () => fireEvent.changeText(screen.getByLabelText('Meta de calorías en kilocalorías'), '2100'),
  },
  {
    nombre: 'ModalAnotarPeso',
    montar: (onCerrar) => <ModalAnotarPeso visible pesoInicial={80} onCerrar={onCerrar} onGuardar={jest.fn()} />,
    salidas: ['Cancelar'],
    cambiar: () => fireEvent.changeText(screen.getByLabelText('Peso en kilogramos'), '79'),
  },
  {
    nombre: 'ModalPesoObjetivo',
    montar: (onCerrar) => <ModalPesoObjetivo visible metaActual={70} onCerrar={onCerrar} onGuardado={jest.fn()} />,
    salidas: ['Cancelar'],
    cambiar: () => fireEvent.changeText(screen.getByLabelText('Meta de peso en kilogramos'), '68'),
  },
  {
    nombre: 'SesionEstudioModal',
    montar: (onCerrar) => (
      <SesionEstudioModal
        visible
        fechaSeleccionada={HOY}
        fechaHoy={HOY}
        materias={MATERIAS}
        onCerrar={onCerrar}
        onGuardar={jest.fn(() => Promise.resolve())}
        onCrearMateria={jest.fn()}
      />
    ),
    salidas: ['Cerrar formulario de sesión'],
    cambiar: () => fireEvent.changeText(screen.getByLabelText('Tema estudiado'), 'Derivadas'),
  },
  {
    nombre: 'GestionMateriasModal (crear)',
    montar: (onCerrar) => (
      <GestionMateriasModal visible materias={MATERIAS} onCerrar={onCerrar} onCrearMateria={jest.fn()} />
    ),
    salidas: ['Cerrar modal de gestión de materias'],
    cambiar: async () => {
      await pulsar('Crear nueva materia');
      await fireEvent.changeText(screen.getByLabelText('Nombre de la nueva materia'), 'Física');
    },
  },
  {
    nombre: 'GestionMateriasModal (editar)',
    montar: (onCerrar) => (
      <GestionMateriasModal visible materias={MATERIAS} onCerrar={onCerrar} onEditarMateria={jest.fn()} />
    ),
    salidas: ['Cerrar modal de gestión de materias'],
    cambiar: async () => {
      await pulsar('Editar materia Matemáticas');
      await fireEvent.changeText(screen.getByLabelText('Nombre de la materia'), 'Cálculo');
    },
  },
  {
    nombre: 'ModalCardio',
    montar: (onCerrar) => <ModalCardio visible fecha={HOY} onGuardado={jest.fn()} onCerrar={onCerrar} />,
    salidas: ['Cerrar sin guardar', 'Cancelar'],
    cambiar: () => fireEvent.changeText(screen.getByLabelText('Minutos, obligatorio'), '30'),
  },
];

describe.each(CASOS)('CA-9: $nombre', ({ montar, salidas, cambiar }) => {
  test.each(salidas)('recién abierto, «%s» cierra sin alerta', async (salida) => {
    const onCerrar = jest.fn();
    await render(montar(onCerrar));
    await pulsar(salida);
    expect(onCerrar).toHaveBeenCalledTimes(1);
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  test('recién abierto, requestClose cierra sin alerta', async () => {
    const onCerrar = jest.fn();
    await render(montar(onCerrar));
    await requestClose();
    expect(onCerrar).toHaveBeenCalledTimes(1);
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  test.each(salidas)('tras un cambio, «%s» pregunta, no cierra y «Descartar» cierra', async (salida) => {
    const onCerrar = jest.fn();
    await render(montar(onCerrar));
    await cambiar();
    await pulsar(salida);
    expect(Alert.alert).toHaveBeenCalledWith(...ALERTA);
    expect(onCerrar).not.toHaveBeenCalled();
    await descartar();
    expect(onCerrar).toHaveBeenCalledTimes(1);
  });

  test('tras un cambio, requestClose pregunta y no cierra', async () => {
    const onCerrar = jest.fn();
    await render(montar(onCerrar));
    await cambiar();
    await requestClose();
    expect(Alert.alert).toHaveBeenCalledWith(...ALERTA);
    expect(onCerrar).not.toHaveBeenCalled();
  });
});

describe('CA-9: casos concretos', () => {
  test('ModalAnotarPeso: cambiar solo el momento del día cuenta como cambio', async () => {
    const onCerrar = jest.fn();
    await render(<ModalAnotarPeso visible pesoInicial={80} onCerrar={onCerrar} onGuardar={jest.fn()} />);
    const actual = obtenerEstadoHoraInicial().momentoDia;
    const otro = MOMENTOS_DIA.find((m) => m !== actual);
    await fireEvent.press(screen.getByRole('radio', { name: otro }));
    await pulsar('Cancelar');
    expect(Alert.alert).toHaveBeenCalledWith(...ALERTA);
    expect(onCerrar).not.toHaveBeenCalled();
  });

  test('ModalAnalisisComida: la foto sola no cuenta como cambio', async () => {
    const onCerrar = jest.fn();
    await render(
      <ModalAnalisisComida visible fotoUri="file:///foto.jpg" fotoBase64="abc" onCerrar={onCerrar} onGuardar={jest.fn()} />
    );
    await pulsar('Cerrar análisis de comida');
    expect(onCerrar).toHaveBeenCalledTimes(1);
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  test('ModalMetaNutricion: volver a escribir la misma cifra no cuenta como cambio', async () => {
    const onCerrar = jest.fn();
    await render(
      <ModalMetaNutricion visible metaActiva={META} metaAutomatica={META} onCerrar={onCerrar} onGuardar={jest.fn()} />
    );
    await fireEvent.changeText(screen.getByLabelText('Meta de calorías en kilocalorías'), '2100');
    await fireEvent.changeText(screen.getByLabelText('Meta de calorías en kilocalorías'), '2000');
    // Al cambiar las kcal se reescalan los macros: se devuelven a los guardados.
    await fireEvent.changeText(screen.getByLabelText('Meta de proteínas en gramos'), '150');
    await fireEvent.changeText(screen.getByLabelText('Meta de carbohidratos en gramos'), '200');
    await fireEvent.changeText(screen.getByLabelText('Meta de grasas en gramos'), '60');
    await pulsar('Cancelar');
    expect(onCerrar).toHaveBeenCalledTimes(1);
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  test('SesionEstudioModal: el mini-formulario de materia nueva con un nombre cuenta como cambio', async () => {
    const onCerrar = jest.fn();
    await render(
      <SesionEstudioModal
        visible
        fechaSeleccionada={HOY}
        fechaHoy={HOY}
        materias={MATERIAS}
        onCerrar={onCerrar}
        onGuardar={jest.fn()}
        onCrearMateria={jest.fn()}
      />
    );
    await pulsar('Nueva materia');
    await pulsar('Cerrar formulario de sesión');
    expect(onCerrar).toHaveBeenCalledTimes(1);
    onCerrar.mockClear();
    await fireEvent.changeText(screen.getByLabelText('Nombre de la nueva materia'), 'Física');
    await pulsar('Cerrar formulario de sesión');
    expect(Alert.alert).toHaveBeenCalledWith(...ALERTA);
    expect(onCerrar).not.toHaveBeenCalled();
  });

  describe('CatalogoEjerciciosModal: submodal «Nuevo ejercicio»', () => {
    const montarCatalogo = async () => {
      const onCerrar = jest.fn();
      await render(<CatalogoEjerciciosModal visible onCerrar={onCerrar} onSeleccionarEjercicio={jest.fn()} />);
      await pulsar('Crear ejercicio personalizado');
      return onCerrar;
    };
    const submodalAbierto = () => screen.queryByLabelText('Nombre del nuevo ejercicio') !== null;

    test('recién abierto, la X y requestClose cierran sin alerta', async () => {
      const onCerrar = await montarCatalogo();
      await pulsar('Cerrar');
      expect(submodalAbierto()).toBe(false);
      await pulsar('Crear ejercicio personalizado');
      await requestClose();
      expect(submodalAbierto()).toBe(false);
      expect(Alert.alert).not.toHaveBeenCalled();
      expect(onCerrar).not.toHaveBeenCalled();
    });

    test('tras un cambio, la X pregunta y «Descartar» cierra el submodal (no el catálogo)', async () => {
      const onCerrar = await montarCatalogo();
      await fireEvent.changeText(screen.getByLabelText('Nombre del nuevo ejercicio'), 'Remo invertido');
      await pulsar('Cerrar');
      expect(Alert.alert).toHaveBeenCalledWith(...ALERTA);
      expect(submodalAbierto()).toBe(true);
      await descartar();
      expect(submodalAbierto()).toBe(false);
      expect(onCerrar).not.toHaveBeenCalled();
    });

    test('tras un cambio, requestClose pregunta y no cierra', async () => {
      await montarCatalogo();
      await fireEvent.changeText(screen.getByLabelText('Nombre del nuevo ejercicio'), 'Remo invertido');
      await requestClose();
      expect(Alert.alert).toHaveBeenCalledWith(...ALERTA);
      expect(submodalAbierto()).toBe(true);
    });

    test('el nombre sugerido por la búsqueda no cuenta como cambio', async () => {
      await render(<CatalogoEjerciciosModal visible onCerrar={jest.fn()} onSeleccionarEjercicio={jest.fn()} />);
      await fireEvent.changeText(screen.getByLabelText('Buscar ejercicio o implemento'), 'Ejercicio inexistente xyz');
      await pulsar('Crear ejercicio personalizado con esta búsqueda');
      expect(screen.getByLabelText('Nombre del nuevo ejercicio').props.value).toBe('Ejercicio inexistente xyz');
      await pulsar('Cerrar');
      expect(Alert.alert).not.toHaveBeenCalled();
      expect(submodalAbierto()).toBe(false);
    });
  });

  describe('NotaEjercicio: «Cancelar»', () => {
    const abrir = async () => {
      jest.spyOn(storage, 'guardarNotaEjercicio');
      await render(<NotaEjercicio nombre="Press banca" />);
      await fireEvent.press(await screen.findByRole('button', { name: 'Añadir nota al ejercicio' }));
    };

    test('recién abierta, «Cancelar» vuelve sin alerta', async () => {
      await abrir();
      await pulsar('Cancelar');
      expect(Alert.alert).not.toHaveBeenCalled();
      expect(screen.getByRole('button', { name: 'Añadir nota al ejercicio' })).toBeTruthy();
    });

    test('con un borrador, pregunta; «Descartar» vuelve a la nota guardada sin guardar', async () => {
      await abrir();
      await fireEvent.changeText(screen.getByLabelText('Nota del ejercicio'), 'Agarre cerrado');
      await pulsar('Cancelar');
      expect(Alert.alert).toHaveBeenCalledWith(...ALERTA);
      expect(screen.getByLabelText('Nota del ejercicio')).toBeTruthy();
      await descartar();
      expect(screen.getByRole('button', { name: 'Añadir nota al ejercicio' })).toBeTruthy();
      expect(storage.guardarNotaEjercicio).not.toHaveBeenCalled();
    });
  });
});

describe('Revisión: abrir en edición sin tocar no pregunta', () => {
  test('ModalComidaManual en edición', async () => {
    const onCerrar = jest.fn();
    const comida = { id: 'c1', nombre: 'Arroz con pollo', tipo: 'Comida', calorias: 650, proteinas: 40, carbohidratos: 70, grasas: 18 };
    await render(<ModalComidaManual visible comidaInicial={comida} onCerrar={onCerrar} onGuardar={jest.fn()} />);
    await pulsar('Cerrar sin guardar');
    await requestClose();
    expect(onCerrar).toHaveBeenCalledTimes(2);
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  test('ModalCardio en edición', async () => {
    const onCerrar = jest.fn();
    const registro = { id: 'k1', tipo: 'cardio', actividad: 'correr', ejercicio: 'Correr', minutos: 32, distanciaKm: 5.5, series: 0, reps: 0, peso: 0, fecha: HOY };
    await render(<ModalCardio visible fecha={HOY} registroEditando={registro} onGuardado={jest.fn()} onCerrar={onCerrar} />);
    expect(screen.getByLabelText('Minutos, obligatorio').props.value).toBe('32');
    await pulsar('Cancelar');
    await requestClose();
    expect(onCerrar).toHaveBeenCalledTimes(2);
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  test('SesionEstudioModal en edición con minutos fuera de los chips', async () => {
    const onCerrar = jest.fn();
    const sesion = { id: 's1', materiaId: 'm1', tema: 'Integrales', comprension: 'Bien', minutos: 37, apuntes: 'Por partes y sustitución.', fecha: HOY };
    await render(
      <SesionEstudioModal
        visible
        esEdicion
        sesionInicial={sesion}
        fechaSeleccionada={HOY}
        fechaHoy={HOY}
        materias={MATERIAS}
        onCerrar={onCerrar}
        onGuardar={jest.fn()}
        onCrearMateria={jest.fn()}
      />
    );
    expect(screen.getByLabelText('Minutos, otro valor').props.value).toBe('37');
    await pulsar('Cerrar formulario de sesión');
    await requestClose();
    expect(onCerrar).toHaveBeenCalledTimes(2);
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  test('SesionEstudioModal: crear una materia desde el mini-formulario no cuenta como cambio por sí solo', async () => {
    const onCerrar = jest.fn();
    const nueva = { id: 'm2', nombre: 'Física', categoria: 'Escuela' };
    const onCrearMateria = jest.fn(() => Promise.resolve([...MATERIAS, nueva]));
    await render(
      <SesionEstudioModal
        visible
        fechaSeleccionada={HOY}
        fechaHoy={HOY}
        materias={MATERIAS}
        onCerrar={onCerrar}
        onGuardar={jest.fn()}
        onCrearMateria={onCrearMateria}
      />
    );
    await pulsar('Nueva materia');
    await fireEvent.changeText(screen.getByLabelText('Nombre de la nueva materia'), 'Física');
    await pulsar('Guardar nueva materia');
    await act(async () => {});
    expect(onCrearMateria).toHaveBeenCalledTimes(1);
    await pulsar('Cerrar formulario de sesión');
    expect(Alert.alert).not.toHaveBeenCalled();
    expect(onCerrar).toHaveBeenCalledTimes(1);
  });

  test('SesionEstudioModal: con otros cambios, la materia creada sí cuenta', async () => {
    const onCerrar = jest.fn();
    const nueva = { id: 'm2', nombre: 'Física', categoria: 'Escuela' };
    await render(
      <SesionEstudioModal
        visible
        fechaSeleccionada={HOY}
        fechaHoy={HOY}
        materias={MATERIAS}
        onCerrar={onCerrar}
        onGuardar={jest.fn()}
        onCrearMateria={jest.fn(() => Promise.resolve([...MATERIAS, nueva]))}
      />
    );
    await fireEvent.changeText(screen.getByLabelText('Tema estudiado'), 'Cinemática');
    await pulsar('Nueva materia');
    await fireEvent.changeText(screen.getByLabelText('Nombre de la nueva materia'), 'Física');
    await pulsar('Guardar nueva materia');
    await act(async () => {});
    await fireEvent.changeText(screen.getByLabelText('Tema estudiado'), '');
    await pulsar('Cerrar formulario de sesión');
    expect(Alert.alert).toHaveBeenCalledWith(...ALERTA);
    expect(onCerrar).not.toHaveBeenCalled();
  });

  test('CatalogoEjerciciosModal: al descartar se reponen grupo e implemento', async () => {
    await render(<CatalogoEjerciciosModal visible onCerrar={jest.fn()} onSeleccionarEjercicio={jest.fn()} />);
    await pulsar('Crear ejercicio personalizado');
    const grupoOtro = screen
      .getAllByRole('radio', { name: /^Grupo muscular / })
      .find((r) => r.props.accessibilityLabel !== 'Grupo muscular Pecho');
    const implementoOtro = screen
      .getAllByRole('radio', { name: /^Implemento / })
      .find((r) => r.props.accessibilityLabel !== 'Implemento Barra');
    await fireEvent.press(grupoOtro);
    await fireEvent.press(implementoOtro);
    expect(screen.getByRole('radio', { name: 'Grupo muscular Pecho' })).not.toBeChecked();
    await pulsar('Cerrar');
    await descartar();
    await pulsar('Crear ejercicio personalizado');
    expect(screen.getByRole('radio', { name: 'Grupo muscular Pecho' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Implemento Barra' })).toBeChecked();
  });
});

describe('CA-10', () => {
  test('guardar una sesión de estudio válida cierra sin alerta', async () => {
    const onCerrar = jest.fn();
    const onGuardar = jest.fn(() => Promise.resolve());
    await render(
      <SesionEstudioModal
        visible
        fechaSeleccionada={HOY}
        fechaHoy={HOY}
        materias={MATERIAS}
        onCerrar={onCerrar}
        onGuardar={onGuardar}
        onCrearMateria={jest.fn()}
      />
    );
    await fireEvent.changeText(screen.getByLabelText('Tema estudiado'), 'Derivadas');
    await fireEvent.changeText(screen.getByLabelText('Apuntes de la sesión'), 'Regla de la cadena y ejemplos.');
    await pulsar('Guardar sesión de estudio');
    await act(async () => {});
    expect(onGuardar).toHaveBeenCalledTimes(1);
    expect(onCerrar).toHaveBeenCalledTimes(1);
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  test('con el escáner abierto, la X vuelve al formulario sin alerta', async () => {
    const onCerrar = jest.fn();
    await render(<ModalComidaManual visible tipoInicial="Comida" onCerrar={onCerrar} onGuardar={jest.fn()} />);
    await fireEvent.changeText(screen.getByLabelText('Nombre del plato, obligatorio'), 'Arroz');
    await pulsar('Escanear código de barras');
    await fireEvent.press(screen.getAllByRole('button', { name: 'Volver al formulario' })[0]);
    expect(Alert.alert).not.toHaveBeenCalled();
    expect(onCerrar).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Nombre del plato, obligatorio').props.value).toBe('Arroz');
  });

  test('en materias, tras «Descartar», los formularios se reabren vacíos', async () => {
    const onCerrar = jest.fn();
    await render(<GestionMateriasModal visible materias={MATERIAS} onCerrar={onCerrar} onCrearMateria={jest.fn()} />);
    await pulsar('Crear nueva materia');
    await fireEvent.changeText(screen.getByLabelText('Nombre de la nueva materia'), 'Física');
    await pulsar('Cerrar modal de gestión de materias');
    await descartar();
    expect(onCerrar).toHaveBeenCalledTimes(1);
    expect(screen.queryByLabelText('Nombre de la nueva materia')).toBeNull();
    await pulsar('Crear nueva materia');
    expect(screen.getByLabelText('Nombre de la nueva materia').props.value).toBe('');
    await pulsar('Editar materia Matemáticas');
    expect(screen.getByLabelText('Nombre de la materia').props.value).toBe('Matemáticas');
  });
});
