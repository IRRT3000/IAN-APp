import { etiquetaPerfil, textoEdadCorto, textoEntrenoCorto, textoPesoCorto } from '../src/utils/textosPerfil';
import { calcularTiempoEntrenando } from '../src/services/storage';
jest.mock('@react-native-async-storage/async-storage', () =>  require('@react-native-async-storage/async-storage/jest/async-storage-mock'));

describe('textosPerfil (Spec 068, CA-1)', () => {
  test('edad en singular y plural', () => {
    expect(textoEdadCorto(1)).toEqual({ valor: '1', unidad: 'año' });
    expect(textoEdadCorto(16)).toEqual({ valor: '16', unidad: 'años' });
  });

  test('entrenando: Empiezas (Spec 103), días, meses y años', () => {
    expect(textoEntrenoCorto({ mesesTotales: 0, dias: 0 })).toEqual({ valor: 'Empiezas', unidad: '' });
    expect(textoEntrenoCorto({ mesesTotales: 0, dias: 1 })).toEqual({ valor: '1', unidad: 'día' });
    expect(textoEntrenoCorto({ mesesTotales: 0, dias: 27 })).toEqual({ valor: '27', unidad: 'días' });
    expect(textoEntrenoCorto({ mesesTotales: 1, dias: 3 })).toEqual({ valor: '1', unidad: 'mes' });
    expect(textoEntrenoCorto({ mesesTotales: 13, dias: 27 })).toEqual({ valor: '1', unidad: 'año' });
    expect(textoEntrenoCorto({ mesesTotales: 24, dias: 0 })).toEqual({ valor: '2', unidad: 'años' });
  });

  test('entrenando con el resultado real de calcularTiempoEntrenando', () => {
    const info = calcularTiempoEntrenando(new Date(2026, 10, 28), '2025-11-01');
    expect(textoEntrenoCorto(info)).toEqual({ valor: '1', unidad: 'año' });
    expect(textoEntrenoCorto(calcularTiempoEntrenando(new Date(2026, 10, 28), '2026-11-28'))).toEqual({
      valor: 'Empiezas',
      unidad: '',
    });
  });

  test('peso con decimal solo si no es entero', () => {
    expect(textoPesoCorto(74)).toBe('74');
    expect(textoPesoCorto(74.0)).toBe('74');
    expect(textoPesoCorto(74.5)).toBe('74,5');
    expect(textoPesoCorto(74.46)).toBe('74,5');
    expect(textoPesoCorto(NaN)).toBe('—');
    expect(textoPesoCorto(0)).toBe('—');
  });

  test('etiquetas accesibles con el pie', () => {
    expect(etiquetaPerfil('Entrenando', { valor: '27', unidad: 'días' }, 'desde el 01/11/2025')).toBe(
      'Entrenando: 27 días, desde el 01/11/2025'
    );
    expect(etiquetaPerfil('Experiencia', { valor: 'Empiezas', unidad: '' }, 'desde el 28/11/2026')).toBe(
      'Experiencia: empiezas, desde el 28/11/2026'
    );
    expect(etiquetaPerfil('Estatura', { valor: '182', unidad: 'cm' }, 'Hombre')).toBe('Estatura: 182 centímetros, Hombre');
    expect(etiquetaPerfil('Peso', { valor: '74,5', unidad: 'kg' })).toBe('Peso: 74,5 kilogramos');
    expect(etiquetaPerfil('Peso', { valor: '—', unidad: 'kg' }, 'del perfil')).toBe('Peso: sin dato, del perfil');
  });
});
