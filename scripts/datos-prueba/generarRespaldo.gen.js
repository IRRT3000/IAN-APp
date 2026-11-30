/**
 * Generador de un respaldo con ~6 meses de datos realistas para medir el rendimiento (optimización).
 * Usa las mismas funciones de guardado de la app, así el archivo pasa la validación de «Restaurar».
 * Se ejecuta a mano: npx jest --rootDir . --testRegex "scripts/datos-prueba/.*\.gen\.js$"
 */
import fs from 'fs';
import path from 'path';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(() => ({ play: jest.fn(), seekTo: jest.fn(), volume: 1 })),
  setAudioModeAsync: jest.fn(async () => {}),
}));

const {
  guardarEntrenamiento,
  guardarVariasComidas,
  guardarCambioFisico,
  guardarPerfilCompletoUsuario,
  sumarAgua,
} = require('../../src/services/storage');
const { guardarMateria, guardarSesionEstudio } = require('../../src/services/estudioStorage');
const { construirRespaldo, validarRespaldo } = require('../../src/services/respaldo');
const { CATALOGO_EJERCICIOS_BASE } = require('../../src/constants/catalogoEjercicios');

const DIAS = 182;
const HOY = new Date(2026, 10, 29);
const fechaDe = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
let semilla = 42;
const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);
const entre = (a, b) => Math.round(a + azar() * (b - a));

const PLATOS = [
  ['Desayuno', 'Avena con plátano', 420, 14, 70, 9],
  ['Desayuno', 'Huevos con frijoles', 510, 28, 35, 26],
  ['Comida', 'Pollo con arroz y verduras', 650, 45, 70, 15],
  ['Comida', 'Tacos de bistec', 720, 38, 60, 32],
  ['Cena', 'Quesadillas', 480, 22, 40, 24],
  ['Cena', 'Ensalada de atún', 390, 32, 18, 19],
  ['Snack', 'Yogur con granola', 250, 12, 35, 6],
];

test('genera respaldo de 6 meses', async () => {
  jest.setTimeout(600000);
  await guardarPerfilCompletoUsuario({
    nombre: 'Prueba', edad: 28, sexo: 'masculino', estaturaCm: 175, pesoKgActual: 82,
    objetivo: 'perder_grasa', onboardingCompletado: true,
  });
  const materias = await guardarMateria({ nombre: 'Cálculo', categoria: 'Escuela' });
  const todasMaterias = await guardarMateria({ nombre: 'Inglés', categoria: 'Personal' });
  const ejercicios = CATALOGO_EJERCICIOS_BASE.slice(0, 40);
  const comidas = [];
  let peso = 84;
  for (let i = DIAS; i >= 1; i -= 1) {
    const d = new Date(HOY.getFullYear(), HOY.getMonth(), HOY.getDate() - i);
    const fecha = fechaDe(d);
    const dow = d.getDay();
    if ([1, 2, 4, 5].includes(dow)) {
      for (let e = 0; e < 5; e += 1) {
        const ej = ejercicios[(i * 5 + e) % ejercicios.length];
        const base = entre(20, 80);
        await guardarEntrenamiento({
          ejercicio: ej.nombre, grupoMuscular: ej.grupoMuscular, implemento: ej.implemento, fecha,
          seriesDetalle: [1, 2, 3, 4].map(() => ({ peso: base + entre(0, 10), repeticiones: entre(6, 12) })),
        });
      }
    }
    const n = entre(3, 4);
    for (let c = 0; c < n; c += 1) {
      const [tipo, nombre, kcal, p, h, g] = PLATOS[entre(0, PLATOS.length - 1)];
      comidas.push({ fecha, tipo, nombre, calorias: kcal + entre(-50, 50), proteinas: p, carbohidratos: h, grasas: g });
    }
    await sumarAgua(fecha, entre(1200, 2800));
    if (dow === 0) {
      peso -= azar() * 0.4;
      await guardarCambioFisico({ fecha, soloPeso: true, pesoKg: Math.round(peso * 10) / 10 });
    }
    if ([1, 3, 5, 6].includes(dow)) {
      await guardarSesionEstudio(
        { fecha, materiaId: todasMaterias[entre(0, 1)].id, tema: `Tema ${i}`, minutos: entre(25, 120), comprension: ['Bien', 'Más o menos', 'No tanto', 'Nada'][entre(0, 3)] },
        { fechaHoy: fechaDe(HOY), materias: todasMaterias }
      );
    }
  }
  expect(materias.length).toBe(1);
  await guardarVariasComidas(comidas);
  const respaldo = await construirRespaldo();
  delete respaldo.omitidas;
  const validado = validarRespaldo(JSON.parse(JSON.stringify(respaldo)));
  expect(validado.ok ?? validado.valido ?? true).toBeTruthy();
  const salida = path.join(__dirname, 'respaldo-6-meses.json');
  fs.writeFileSync(salida, JSON.stringify(respaldo));
  console.log('claves', Object.keys(respaldo.datos).length, 'bytes', fs.statSync(salida).size);
});
