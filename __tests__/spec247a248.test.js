/** Specs 247 y 248. */
import { ejemploProteina } from '../src/utils/siguienteAccion';
import { PILARES_HERO } from '../src/components/onboarding/base';

test('Spec 247 CA-1: la proteína en comida real', () => {
  expect(ejemploProteina(5)).toBe('un huevo (6 g)');
  expect(ejemploProteina(11)).toBe('un yogur griego (10 g)');
  expect(ejemploProteina(30)).toBe('una lata de atún (25 g)');
  expect(ejemploProteina(40)).toBe('una pechuga de pollo (30 g)');
  expect(ejemploProteina(92)).toBe('3 pechugas de pollo (30 g cada una)');
});

test('Spec 248 CA-3 y CA-4: pilares en lenguaje llano, mismos ids', () => {
  expect(PILARES_HERO.map((p) => [p.id, p.titulo])).toEqual([
    ['fuerza', 'Entrena a tu ritmo'],
    ['nutricion', 'Come con un plan'],
    ['analisis', 'Mira tu cambio'],
    ['habitos', 'Cuida tus hábitos'],
  ]);
});
