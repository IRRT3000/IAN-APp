/**
 * Medición en Jest (optimización): monta la App con el respaldo de 6 meses, recorre las 5 pestañas
 * y apunta el tiempo de render de React (Profiler) y cuántas veces se renderiza cada componente vigilado.
 * No es un test de la puerta de calidad: se ejecuta a mano con
 *   npx jest --rootDir . --testRegex "scripts/medicion/.*\.gen\.js$"
 * Los números de Node no son los de un celular; sirven para comparar antes y después de cada spec.
 */
import '../../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import React, { Profiler } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

jest.mock('../../src/components/SeccionRespaldo', () => () => null);
jest.mock('react-native-gesture-handler', () => {
  const R = require('react');
  const encadenable = () => new Proxy({}, { get: () => () => encadenable() });
  return {
    GestureHandlerRootView: ({ children, style }) => R.createElement(require('react-native').View, { style }, children),
    GestureDetector: ({ children }) => children,
    Gesture: { Pan: encadenable, Tap: encadenable },
  };
});

// Rutas relativas a src/components. Con PERFIL_VIGILAR="a,b/c" se cambia la lista.
const VIGILADOS = (process.env.PERFIL_VIGILAR ||
  'PanelConfiguracionLateral,OnboardingBienvenidaModal,BarraNavegacionInferior,LiveModeModal,CatalogoEjerciciosModal,' +
    'EntrenamientosView,NutricionView,CambioFisicoView,EstudioView,MenuBienvenida'
).split(',');
const renders = Object.fromEntries(VIGILADOS.map((n) => [n, 0]));
const tiempos = Object.fromEntries(VIGILADOS.map((n) => [n, 0]));
VIGILADOS.forEach((nombre) => {
  const ruta = `../../src/components/${nombre}`;
  jest.doMock(ruta, () => {
    const real = jest.requireActual(ruta);
    const Componente = real.default;
    const Envuelto = (props) => {
      renders[nombre] += 1;
      return React.createElement(
        React.Profiler,
        { id: nombre, onRender: (_i, _f, d) => { tiempos[nombre] += d; } },
        React.createElement(Componente, props)
      );
    };
    // Si el componente real usa memo, el contador también: así cuenta los renders del componente, no los de App.
    const esMemo = Componente && Componente.$$typeof === Symbol.for('react.memo');
    return { __esModule: true, ...real, default: esMemo ? React.memo(Envuelto) : Envuelto };
  });
});

const PESTANAS = ['Entrenos', 'Nutrición', 'Físico', 'Estudio', 'Inicio'];
const VUELTAS = 3;
// Espera entre toques (el recorrido de la Spec 127 usa 1,5 s). Solo cuentan para el cambio los primeros 30 ms; el
// resto (p. ej. la pestaña que se prepara oculta, Spec 129) se suma aparte como trabajo en segundo plano.
const ESPERA_MS = Number(process.env.PERFIL_ESPERA_MS || 30);
const VENTANA_CAMBIO_MS = 30;
jest.setTimeout(600000);

test('perfil de cambio de pestaña con 6 meses de datos', async () => {

  const respaldo = JSON.parse(
    fs.readFileSync(path.join(__dirname, '../datos-prueba/respaldo-6-meses.json'), 'utf8')
  );
  await AsyncStorage.multiSet(Object.entries(respaldo.datos));
  const App = require('../../App').default;
  let acumulado = 0;
  const alRender = (_id, _fase, duracion) => {
    acumulado += duracion;
  };
  await render(
    <Profiler id="app" onRender={alRender}>
      <App />
    </Profiler>
  );
  await act(async () => {
    await new Promise((r) => setTimeout(r, 50));
  });
  const arranque = acumulado;
  const porPestana = Object.fromEntries(PESTANAS.map((p) => [p, []]));
  let fondo = 0;
  VIGILADOS.forEach((n) => {
    renders[n] = 0;
    tiempos[n] = 0;
  });
  for (let v = 0; v < VUELTAS; v += 1) {
    for (const p of PESTANAS) {
      const boton = screen.getAllByRole('tab').find((t) => (t.props.accessibilityLabel || '').startsWith(p));
      acumulado = 0;
      await fireEvent.press(boton);
      await act(async () => {
        await new Promise((r) => setTimeout(r, VENTANA_CAMBIO_MS));
      });
      porPestana[p].push(Math.round(acumulado));
      if (ESPERA_MS > VENTANA_CAMBIO_MS) {
        acumulado = 0;
        await act(async () => {
          await new Promise((r) => setTimeout(r, ESPERA_MS - VENTANA_CAMBIO_MS));
        });
        fondo += acumulado;
      }
    }
  }
  const media = (l) => Math.round(l.reduce((a, b) => a + b, 0) / l.length);
  const resultado = {
    arranqueMs: Math.round(arranque),
    esperaMs: ESPERA_MS,
    cambioPestanaMs: Object.fromEntries(PESTANAS.map((p) => [p, media(porPestana[p])])),
    // Por vuelta: la primera es la primera visita; las demás, a pestañas ya visitadas.
    cambioPestanaPorVueltaMs: porPestana,
    segundoPlanoMs: Math.round(fondo),
    rendersEnRecorrido: renders,
    msPorComponenteEnRecorrido: Object.fromEntries(VIGILADOS.map((n) => [n, Math.round(tiempos[n])])),
  };
  console.log(JSON.stringify(resultado, null, 2));
  fs.writeFileSync(path.join(__dirname, 'ultimo-perfil.json'), JSON.stringify(resultado, null, 2));
});
