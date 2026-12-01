/**
 * Spec 152: menos ruido en las pantallas (CA-1 a CA-4 y CA-6). CA-5 (los 6 anillos) no cambia.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import MenuBienvenida from '../src/components/MenuBienvenida';
import MenuOpcionesRegistro from '../src/components/entrenamientos/MenuOpcionesRegistro';
import BotonInfo from '../src/components/base/BotonInfo';
import { NotaPrivacidadIA } from '../src/components/base/BotonIA';
import { PERFIL_USUARIO_BASE, obtenerFechaLocal } from '../src/services/storage';
import { progresoPerfil, siguienteAccion } from '../src/utils/siguienteAccion';
import { textoDuracionAlta } from '../src/components/onboarding/base';
import { NOTA_PRIVACIDAD_IA } from '../src/utils/textosIA';

jest.mock('../src/components/heatmap/MonthBlock', () => () => null);

const HOY = obtenerFechaLocal();
const vaciar = () => act(async () => {});

beforeEach(async () => {
  await AsyncStorage.clear();
  require('../src/services/avisoPrivacidadIA').__reiniciarAvisoPrivacidadParaTests();
});

describe('CA-1: «Completa tu perfil» en un solo lugar, con barra', () => {
  test('progresoPerfil solo cuenta lo que dio el usuario (el perfil por defecto no suma)', () => {
    expect(progresoPerfil()).toEqual({ hechos: 0, total: 4 });
    expect(progresoPerfil({ perfil: { ...PERFIL_USUARIO_BASE } })).toEqual({ hechos: 0, total: 4 });
    expect(progresoPerfil({ perfil: { ...PERFIL_USUARIO_BASE, nombre: 'Ana', objetivoElegido: true }, hayPeso: true })).toEqual({
      hechos: 3,
      total: 4,
    });
    expect(progresoPerfil({ perfil: { nombre: 'Ana', onboardingCompletado: true }, hayPeso: true })).toEqual({ hechos: 4, total: 4 });
  });

  test('la sugerencia «perfil» lleva el progreso solo si se le pasa', () => {
    const d = { perfilCompleto: false, hayMeta: false };
    expect(siguienteAccion(d, 10).progreso).toBeUndefined();
    expect(siguienteAccion({ ...d, progresoPerfil: { hechos: 1, total: 4 } }, 10).progreso).toEqual({ hechos: 1, total: 4 });
  });

  test('Inicio sin perfil: texto, barra «Perfil: 1 de 4 pasos» y botón «Completar perfil»', async () => {
    await render(
      <MenuBienvenida
        fechaHoy={HOY}
        entrenamientos={[]}
        resumenAnual={{}}
        perfilUsuario={{ ...PERFIL_USUARIO_BASE, nombre: 'Ana' }}
        datosCargados
        onAbrirEdicionPerfil={jest.fn()}
      />
    );
    await vaciar();
    expect(screen.getByText('Completa tu perfil para calcular tus metas.')).toBeTruthy();
    expect(screen.getByRole('progressbar', { name: 'Perfil: 1 de 4 pasos' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Completar perfil' })).toBeTruthy();
  });

  test('ningún archivo de src repite «Completa tu perfil» fuera de la Siguiente acción', () => {
    const fs = require('fs');
    const path = require('path');
    const listar = (dir) =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
        const ruta = path.join(dir, e.name);
        return e.isDirectory() ? listar(ruta) : /\.(js|jsx)$/.test(e.name) ? [ruta] : [];
      });
    const con = listar(path.resolve('src'))
      .filter((a) => /['"`]Completa tu perfil/.test(fs.readFileSync(a, 'utf8')))
      .map((a) => path.relative(path.resolve('src'), a).split(path.sep).join('/'));
    expect(con).toEqual(['utils/siguienteAccion.js']);
  });
});

describe('CA-2: bienvenida sin número de preguntas', () => {
  test('el texto es «Unos 2 minutos para ajustar tus metas.»', () => {
    expect(textoDuracionAlta()).toBe('Unos 2 minutos para ajustar tus metas.');
    expect(textoDuracionAlta({ sinEntreno: true })).not.toMatch(/\d+ preguntas/);
  });
});

describe('CA-3 y CA-6: menú «…» de un registro de Entrenos', () => {
  test('cerrado no hay «Borrar» ni «Editar»; abierto los muestra y expone aria-expanded', async () => {
    const onEditar = jest.fn();
    const onBorrar = jest.fn();
    const item = { id: 'e1', ejercicio: 'Remo' };
    await render(<MenuOpcionesRegistro nombre="Remo" item={item} onEditar={onEditar} onBorrar={onBorrar} />);
    const mas = screen.getByRole('button', { name: 'Más opciones de Remo' });
    expect(mas).not.toBeExpanded();
    expect(screen.queryByRole('button', { name: 'Borrar Remo' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Editar Remo' })).toBeNull();

    await fireEvent.press(mas);
    expect(screen.getByRole('button', { name: 'Más opciones de Remo' })).toBeExpanded();
    await fireEvent.press(screen.getByRole('button', { name: 'Borrar Remo' }));
    await vaciar();
    expect(onBorrar).toHaveBeenCalledWith(item);

    await fireEvent.press(screen.getByRole('button', { name: 'Editar Remo' }));
    expect(onEditar).toHaveBeenCalledWith(item);
    // Editar cierra el menú.
    expect(screen.queryByRole('button', { name: 'Editar Remo' })).toBeNull();
  });

  test('sin onEditar, el menú solo trae «Borrar»', async () => {
    await render(<MenuOpcionesRegistro nombre="Remo" item={{ id: 'e1' }} onBorrar={jest.fn()} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Más opciones de Remo' }));
    expect(screen.getByRole('button', { name: 'Borrar Remo' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Editar Remo' })).toBeNull();
  });
});

describe('CA-4: notas técnicas tras un ícono de información', () => {
  test('BotonInfo: rol botón, etiqueta por defecto y el texto completo al tocar', async () => {
    await render(<BotonInfo texto="Texto largo de la nota." />);
    expect(screen.queryByText('Texto largo de la nota.')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Más información' }));
    expect(screen.getByText('Texto largo de la nota.')).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Más información' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Entendido' }));
    expect(screen.queryByText('Texto largo de la nota.')).toBeNull();
  });

  test('privacidad de la IA: la primera vez sale entera (Spec 115) y después queda en el ícono', async () => {
    const primera = await render(<NotaPrivacidadIA apartado="nutricion" />);
    await vaciar();
    expect(screen.getByText(NOTA_PRIVACIDAD_IA)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Más información sobre la privacidad de la IA' })).toBeNull();
    await primera.unmount();

    require('../src/services/avisoPrivacidadIA').__reiniciarAvisoPrivacidadParaTests();
    await render(<NotaPrivacidadIA apartado="nutricion" />);
    await vaciar();
    expect(screen.queryByText(NOTA_PRIVACIDAD_IA)).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Más información sobre la privacidad de la IA' }));
    expect(screen.getByText(NOTA_PRIVACIDAD_IA)).toBeTruthy();
  });

  test('sin activar, ni nota ni ícono', async () => {
    await render(<NotaPrivacidadIA apartado="nutricion" activa={false} />);
    await vaciar();
    expect(screen.queryByText(NOTA_PRIVACIDAD_IA)).toBeNull();
    expect(screen.queryByRole('button', { name: /privacidad de la IA/ })).toBeNull();
  });
});
