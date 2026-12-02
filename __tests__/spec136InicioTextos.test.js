/**
 * Spec 136: Inicio y textos.
 * - CA-1 (I1): «¿Cómo estás hoy?» no se pliega al tocar el ánimo o los ± del sueño; se pliega con «Listo».
 * - CA-2 (I2): «1 registro hoy», «Activo hoy» / «Entrenaste hoy» y «Semana 1 de 4».
 * - CA-3 (I3): la línea «Activo» de Inicio solo cuenta las áreas marcadas, como la meta.
 */
import '../test-utils/setupComponentes';
import React, { useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import TarjetaCheckin from '../src/components/inicio/TarjetaCheckin';
import BarraNavegacionInferior from '../src/components/BarraNavegacionInferior';
import MenuBienvenida from '../src/components/MenuBienvenida';
import { STORAGE_KEY_CHECKIN, guardarCheckin } from '../src/services/checkin';
import { STORAGE_KEY_META_NUTRICION } from '../src/services/storage';
import * as sonidos from '../src/services/sonidos';
import * as alertas from '../src/utils/alertUtils';
import { fechasConActividad, hoyActivoEnAreas, textoVentana, ventanaActividad } from '../src/utils/constancia';
import { hayActividad, hayActividadEnAreas } from '../src/utils/actividadDias';
import { textoSemana } from '../src/utils/motivacionEntrenos';
import { sumarDias } from '../src/utils/tendenciaPeso';

jest.mock('../src/components/heatmap/MonthBlock', () => () => null);

const HOY = '2026-11-30';
const MANANA = '2026-12-01';

const leerCheckins = async () => JSON.parse(await AsyncStorage.getItem(STORAGE_KEY_CHECKIN));

/** La tarjeta con su guardado real y un día que se puede cambiar desde fuera. */
function ConEstado({ fecha = HOY }) {
  const [porFecha, setPorFecha] = useState({});
  return (
    <TarjetaCheckin
      checkinHoy={porFecha[fecha]}
      fechaHoy={fecha}
      onGuardar={async (c) => {
        const nuevo = await guardarCheckin(fecha, c);
        setPorFecha(nuevo);
      }}
    />
  );
}

let espiaSonido;
let espiaAlerta;
beforeEach(async () => {
  await AsyncStorage.clear();
  espiaSonido = jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
  espiaAlerta = jest.spyOn(alertas, 'mostrarAlerta').mockImplementation(() => {});
});
afterEach(() => {
  espiaSonido.mockRestore();
  espiaAlerta.mockRestore();
});

describe('CA-1 (I1): la tarjeta de ánimo y sueño no se pliega sola', () => {
  test('ánimo y varios toques en ± quedan abiertos, guardan en cada toque y «Listo» la pliega', async () => {
    await render(<ConEstado />);
    await fireEvent.press(screen.getByRole('radio', { name: 'Ánimo: 4 de 5, Bien' }));
    expect(await screen.findByRole('radio', { name: 'Ánimo: 4 de 5, Bien', checked: true })).toBeTruthy();

    // Desde vacío, el primer toque da 7 h y la tarjeta sigue abierta.
    await fireEvent.press(screen.getByRole('button', { name: 'Dormir media hora más' }));
    expect(await screen.findByText('7 h')).toBeTruthy();
    expect(screen.queryByText(/^Hoy: /)).toBeNull();
    expect(screen.getByRole('button', { name: 'Listo' })).toBeTruthy();
    expect(await leerCheckins()).toEqual({ [HOY]: { animo: 4, suenoHoras: 7 } });

    // Cada toque siguiente suma media hora y se guarda.
    await fireEvent.press(screen.getByRole('button', { name: 'Dormir media hora más' }));
    expect(await screen.findByText('7,5 h')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Dormir media hora más' }));
    expect(await screen.findByText('8 h')).toBeTruthy();
    expect(await leerCheckins()).toEqual({ [HOY]: { animo: 4, suenoHoras: 8 } });
    await fireEvent.press(screen.getByRole('button', { name: 'Dormir media hora menos' }));
    expect(await screen.findByText('7,5 h')).toBeTruthy();
    expect(await leerCheckins()).toEqual({ [HOY]: { animo: 4, suenoHoras: 7.5 } });

    // Cambiar el ánimo con todo registrado tampoco la pliega.
    await fireEvent.press(screen.getByRole('radio', { name: 'Ánimo: 5 de 5, Muy bien' }));
    expect(await screen.findByRole('radio', { name: 'Ánimo: 5 de 5, Muy bien', checked: true })).toBeTruthy();
    expect(screen.queryByText(/^Hoy: /)).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Listo' }));
    expect(await screen.findByText('Hoy: Muy bien · 7,5 h de sueño')).toBeTruthy();
    expect(await leerCheckins()).toEqual({ [HOY]: { animo: 5, suenoHoras: 7.5 } });
  });

  test('sueño primero y ánimo después: sigue abierta hasta «Listo»', async () => {
    await render(<ConEstado />);
    await fireEvent.press(screen.getByRole('button', { name: 'Dormir media hora más' }));
    expect(await screen.findByText('7 h')).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: 'Ánimo: 3 de 5, Normal' }));
    expect(await screen.findByRole('radio', { name: 'Ánimo: 3 de 5, Normal', checked: true })).toBeTruthy();
    expect(screen.queryByText(/^Hoy: /)).toBeNull();
    expect(screen.getByRole('button', { name: 'Listo' })).toBeTruthy();
  });

  test('con datos guardados empieza plegada; «Cambiar» la abre y sigue abierta tras ±', async () => {
    await render(<TarjetaCheckin checkinHoy={{ animo: 2, suenoHoras: 6 }} fechaHoy={HOY} onGuardar={jest.fn()} />);
    expect(screen.getByText('Hoy: Mal · 6 h de sueño')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Cambiar ánimo y sueño de hoy' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Dormir media hora más' }));
    expect(screen.queryByText(/^Hoy: /)).toBeNull();
    expect(screen.getByRole('button', { name: 'Listo' })).toBeTruthy();
  });

  test('al cambiar de día con la tarjeta abierta vuelve a plegarse', async () => {
    const datos = { animo: 4, suenoHoras: 7 };
    const { rerender } = await render(<TarjetaCheckin checkinHoy={datos} fechaHoy={HOY} onGuardar={jest.fn()} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Cambiar ánimo y sueño de hoy' }));
    expect(screen.getByRole('button', { name: 'Listo' })).toBeTruthy();
    // Nuevo día con datos ya registrados (por ejemplo, desde otro dispositivo): plegada.
    await rerender(<TarjetaCheckin checkinHoy={datos} fechaHoy={MANANA} onGuardar={jest.fn()} />);
    expect(screen.getByText('Hoy: Bien · 7 h de sueño')).toBeTruthy();
  });
});

describe('CA-2 (I2): plurales y frases', () => {
  test('pestaña con 1 registro, en singular; con 3, en plural', async () => {
    await render(
      <BarraNavegacionInferior
        vistaActiva="bienvenida"
        onCambiarVista={jest.fn()}
        contadorHoy={3}
        contadorFisicoHoy={1}
      />
    );
    expect(screen.getByRole('tab', { name: 'Físico, 1 registro hoy' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Entrenos, 3 registros hoy' })).toBeTruthy();
    expect(screen.queryByRole('tab', { name: /1 registros/ })).toBeNull();
  });

  test('ventana de un solo día: «Activo hoy» y «Entrenaste hoy»', () => {
    const v = ventanaActividad({ fechas: [HOY], hoy: HOY });
    expect(textoVentana(v, 'Activo')).toBe('Activo hoy');
    expect(textoVentana(v, 'Entrenaste')).toBe('Entrenaste hoy');
    expect(textoVentana(v, 'Activo')).not.toMatch(/1 de 1/);
    // Con más días, igual que antes.
    expect(textoVentana(ventanaActividad({ fechas: [sumarDias(HOY, -1), HOY], hoy: HOY }), 'Activo')).toBe(
      'Activo 2 de 2 días desde que empezaste'
    );
  });

  test('«Semana 1 de 4»; el texto leído no cambia', () => {
    expect(textoSemana({ dias: 1, meta: 4 })).toEqual({ visible: '1 de 4 días esta semana', leido: 'Esta semana: 1 de 4 días' });
    expect(textoSemana({ dias: 0, meta: 1 })).toEqual({ visible: '0 de 1 día esta semana', leido: 'Esta semana: 0 de 1 día' });
    expect(textoSemana({ dias: 1, meta: 4 }).visible).not.toMatch(/\//);
  });
});

describe('CA-3 (I3): «Activo» solo con las áreas marcadas', () => {
  const caminata = { entrenamientos: [{ ejercicio: 'Caminata', tipo: 'cardio' }] };

  test('hayActividadEnAreas: ignora las áreas desmarcadas; sin lista, es hayActividad', () => {
    expect(hayActividadEnAreas(caminata, ['comida', 'agua'])).toBe(false);
    expect(hayActividadEnAreas(caminata, ['entreno'])).toBe(true);
    expect(hayActividadEnAreas({ aguaMl: 250 }, ['agua'])).toBe(true);
    expect(hayActividadEnAreas({ aguaMl: 250 }, ['estudio'])).toBe(false);
    expect(hayActividadEnAreas({ animo: 3 }, ['animo'])).toBe(true);
    expect(hayActividadEnAreas({ suenoHoras: 7 }, ['animo'])).toBe(false);
    expect(hayActividadEnAreas({ comidasCount: 1 }, ['comida'])).toBe(true);
    expect(hayActividadEnAreas({ minutosEstudio: 30 }, ['estudio'])).toBe(true);
    expect(hayActividadEnAreas(caminata, undefined)).toBe(hayActividad(caminata));
    expect(hayActividadEnAreas(null, ['entreno'])).toBe(false);
  });

  test('fechasConActividad con { areas } filtra; sin ella, como siempre', () => {
    const resumen = {
      [sumarDias(HOY, -2)]: caminata,
      [sumarDias(HOY, -1)]: { aguaMl: 500 },
    };
    expect(fechasConActividad(resumen, HOY).sort()).toEqual([sumarDias(HOY, -2), sumarDias(HOY, -1)]);
    expect(fechasConActividad(resumen, HOY, { areas: ['agua'] })).toEqual([sumarDias(HOY, -1)]);
    expect(fechasConActividad(resumen, HOY, { areas: ['estudio'] })).toEqual([]);
  });

  test('hoyActivoEnAreas: datos en vivo y resumen de hoy, filtrados por áreas', () => {
    expect(hoyActivoEnAreas({ ejercicios: 1, areas: ['comida'] })).toBe(false);
    expect(hoyActivoEnAreas({ ejercicios: 1, areas: ['entreno'] })).toBe(true);
    expect(hoyActivoEnAreas({ ejercicios: 1 })).toBe(true);
    expect(hoyActivoEnAreas({ kcal: 300, areas: ['comida'] })).toBe(true);
    expect(hoyActivoEnAreas({ aguaMl: 250, areas: ['agua'] })).toBe(true);
    expect(hoyActivoEnAreas({ minutos: 20, areas: ['agua'] })).toBe(false);
    expect(hoyActivoEnAreas({ checkin: { animo: 3 }, areas: ['sueno'] })).toBe(false);
    expect(hoyActivoEnAreas({ checkin: { suenoHoras: 7 }, areas: ['sueno'] })).toBe(true);
    expect(hoyActivoEnAreas({ resumenHoy: caminata, areas: ['agua'] })).toBe(false);
    expect(hoyActivoEnAreas({ resumenHoy: { aguaMl: 300 }, areas: ['agua'] })).toBe(true);
    expect(hoyActivoEnAreas({})).toBe(false);
  });

  describe('Inicio', () => {
    beforeEach(async () => {
      await AsyncStorage.setItem(
        STORAGE_KEY_META_NUTRICION,
        JSON.stringify({ modo: 'manual', calorias: 2000, proteinas: 150, carbohidratos: 200, grasas: 60 })
      );
    });
    const vaciar = async () => {
      await act(async () => {});
      await act(async () => {});
      await act(async () => {});
    };
    const inicio = (props = {}) => (
      <MenuBienvenida
        fechaHoy={HOY}
        entrenamientos={[]}
        resumenAnual={{}}
        datosCargados
        onIrANutricion={jest.fn()}
        onIrAEstudio={jest.fn()}
        onIrAFitnessTracker={jest.fn()}
        onAbrirConfiguracionIA={jest.fn()}
        {...props}
      />
    );

    test('caso de Ramón: Entreno desmarcado y solo caminata hoy → sin «Activo hoy»', async () => {
      await render(
        inicio({
          totalEjerciciosHoy: 1,
          resumenAnual: { [HOY]: caminata },
          areasActivas: ['comida', 'agua', 'estudio', 'animo', 'sueno'],
        })
      );
      await vaciar();
      // Spec 158: la ventana vive en «Tu constancia» (cifra y resumen accesible).
      expect(screen.queryByLabelText(/^Tu constancia\. Activo/)).toBeNull();
      expect(screen.queryByText(/^Activo /)).toBeNull();
    });

    test('con Entreno marcado, la misma caminata da «Activo hoy»', async () => {
      await render(inicio({ totalEjerciciosHoy: 1, resumenAnual: { [HOY]: caminata }, areasActivas: ['entreno', 'agua'] }));
      await vaciar();
      expect(screen.getByLabelText(/^Tu constancia\. Activo hoy,/)).toBeTruthy();
    });

    test('días pasados con solo áreas desmarcadas no cuentan en la ventana', async () => {
      const resumenAnual = {
        [sumarDias(HOY, -3)]: caminata,
        [sumarDias(HOY, -2)]: { aguaMl: 500, entrenamientos: [] },
        [sumarDias(HOY, -1)]: caminata,
      };
      const actividadTotal = { total: 3, primera: sumarDias(HOY, -3), hoyContado: false };
      await render(inicio({ resumenAnual, actividadTotal, areasActivas: ['agua'] }));
      await vaciar();
      expect(screen.getByLabelText(/^Tu constancia\. Activo 1 de 4 días desde que empezaste,/)).toBeTruthy();
    });
  });
});
