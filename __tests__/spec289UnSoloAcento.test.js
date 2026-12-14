/**
 * Spec 289: un solo acento en los datos (CA-1 a CA-4).
 */
import '../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { render, screen } from '@testing-library/react-native';

const leer = (ruta) => fs.readFileSync(path.join(process.cwd(), ruta), 'utf8');
const barras = (codigo) => codigo.match(/<Barra(?:Progreso|MetaNutricion)[\s\S]*?\/>/g) || [];

const ARCHIVOS_BARRAS = ['src/components/NutricionView.jsx', 'src/components/nutricion/TarjetaAgua.jsx'];

describe('CA-1: calorías en arena, agua en azul niebla y macros con su tono (Spec 328)', () => {
  test('NutricionView toma el acento arena para kcal y la paleta de macros para cada barra', () => {
    const codigo = leer('src/components/NutricionView.jsx');
    const lista = barras(codigo);
    const kcal = lista.find((b) => b.includes('totalesDia.calorias'));
    expect(kcal).toBeDefined();
    expect(kcal).toMatch(/color=\{acento\}/);
    expect(codigo).toMatch(/const acento = paleta\.areas\.nutricion\.acento/);
    lista.forEach((b) => expect(b).not.toMatch(/dato\.(calorias|agua)/));
    const conColor = lista.filter((b) => /color=/.test(b));
    expect(conColor).toHaveLength(2);
    const barraMacro = conColor.find((b) => b.includes('metaMostrada[clave]'));
    expect(barraMacro).toMatch(/color=\{color\}/);
    const macros = codigo.match(/const macrosDia = \[[\s\S]*?\n  \}\);/)[0];
    expect(macros).toMatch(/'proteina'\]/);
    expect(macros).toMatch(/'carbohidratos'\]/);
    expect(macros).toMatch(/'grasa'\]/);
    expect(macros).toMatch(/paleta\.macros\[tono\]/);
  });

  test('TarjetaAgua toma el azul niebla en la maqueta y la barra original conserva su color', () => {
    const codigo = leer('src/components/nutricion/TarjetaAgua.jsx');
    const lista = barras(codigo);
    expect(lista).toHaveLength(2);
    expect(codigo).toMatch(/const acento = paleta\.areas\.agua\.acento/);
    expect(lista.find((b) => b.startsWith('<BarraMetaNutricion'))).toMatch(/color=\{acento\}/);
    expect(lista.find((b) => b.startsWith('<BarraProgreso'))).not.toMatch(/color=/);
  });
});

describe('CA-3: la hoja de registro de Inicio no usa dato.agua', () => {
  test('sin dato.agua', () => {
    expect(leer('src/components/inicio/HojaRegistro.jsx')).not.toMatch(/dato\.agua/);
  });
});

describe('CA-4: ningún color de peligro en las barras de Nutrición', () => {
  test.each(ARCHIVOS_BARRAS)('%s', (ruta) => {
    barras(leer(ruta)).forEach((b) => expect(b).not.toMatch(/danger|error/));
  });
});

describe('CA-2: macro por encima muestra «+N g»', () => {
  test('grasa 87 g con meta 70 g', async () => {
    const { STORAGE_KEY_COMIDAS, STORAGE_KEY_META_NUTRICION, obtenerFechaLocal } = require('../src/services/storage');
    const NutricionView = require('../src/components/NutricionView').default;
    await AsyncStorage.clear();
    await AsyncStorage.setItem(
      STORAGE_KEY_META_NUTRICION,
      JSON.stringify({ modo: 'manual', calorias: 2000, proteinas: 100, carbohidratos: 200, grasas: 70 })
    );
    await AsyncStorage.setItem(
      STORAGE_KEY_COMIDAS,
      JSON.stringify([
        { id: 'c1', fecha: obtenerFechaLocal(), tipo: 'Comida', nombre: 'Pollo', calorias: 1500, proteinas: 80, carbohidratos: 150, grasas: 87, uriFoto: '' },
      ])
    );
    const perfil = { sexo: 'Hombre', pesoKgActual: 80, alturaCm: 180, fechaNacimiento: '1996-01-01', objetivo: 'Mantenimiento', onboardingCompletado: true };
    const { unmount } = await render(<NutricionView perfilUsuario={perfil} />);
    // Spec 302 (CA-6): las columnas se leen con la etiqueta del contenedor, así que su texto va oculto.
    expect(await screen.findByText('+17 g', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByText('Por encima de la meta')).toBeNull();
    // Spec 293 (CA-2): sin barra de grasas; el exceso va en la etiqueta de la línea de macros.
    expect(screen.getByTestId('linea-macros').props.accessibilityLabel).toMatch(/Grasa 87 de 70 g, 17 g por encima de la meta/);
    await unmount();
  });
});
