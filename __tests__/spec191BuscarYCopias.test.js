/**
 * Spec 191: buscar ejercicios sin «de» y aviso de series copiadas (CA-1 a CA-3).
 */
import { coincideBusquedaEjercicio } from '../src/utils/nombresEjercicio';
import { avisoCopiasAlGuardar } from '../src/utils/copiaSerie';
import { varianteDeBoton } from '../src/components/base/DialogoApp';

const BANCA = { nombre: 'Press de banca', implemento: 'Barra', sinonimos: [] };

describe('CA-1: búsqueda', () => {
  test('ignora de/del/con; todas las palabras en un mismo campo', () => {
    expect(coincideBusquedaEjercicio(BANCA, 'press banca')).toBe(true);
    expect(coincideBusquedaEjercicio(BANCA, 'Press de banca')).toBe(true);
    expect(coincideBusquedaEjercicio(BANCA, 'banca barra')).toBe(false);
    expect(coincideBusquedaEjercicio(BANCA, 'de')).toBe(true);
    expect(coincideBusquedaEjercicio({ nombre: 'Remo' }, 'de con')).toBe(false);
  });
});

describe('CA-2 y CA-3: aviso', () => {
  const s = (peso, reps) => ({ peso, repeticiones: reps });
  const f = (peso, reps, extra = {}) => ({ peso: String(peso), repeticiones: String(reps), ...extra });
  test('más de dos copias usa «a» y cuenta las escritas', () => {
    const filas = [f(50, 10), f(50, 10), f(50, 10, { copiaAuto: true }), f(50, 10, { copiaAuto: true }), f(50, 10, { copiaAuto: true })];
    const prep = filas.map(() => s(50, 10));
    const aviso = avisoCopiasAlGuardar(filas, prep);
    expect(aviso.titulo).toBe('¿Hiciste las series 3 a 5?');
    expect(aviso.mensaje).toBe('Las copió la app de la serie 2 (50 kg × 10).');
    expect(aviso.botonTodas).toBe('Sí, guardar 5 series');
    expect(aviso.botonSin).toBe('Guardar solo 2 series');
  });
  test('el diálogo pinta `secundario` como secundario', () => {
    expect(varianteDeBoton({ text: 'Guardar solo la serie 1', secundario: true })).toBe('secundario');
    expect(varianteDeBoton({ text: 'Sí, guardar 3 series' })).toBe('primario');
    expect(varianteDeBoton({ text: 'Cancelar', style: 'cancel' })).toBe('secundario');
  });
});
