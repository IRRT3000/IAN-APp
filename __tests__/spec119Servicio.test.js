/**
 * Spec 119 (CA-4, B6): informe y CSV en el teléfono (expo-print + expo-sharing) y en la web (iframe y enlace).
 */
import { Platform } from 'react-native';
import { fixtureInforme } from '../test-utils/fixtureInforme119';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(() => ({ play: jest.fn(), seekTo: jest.fn(), volume: 1 })),
  setAudioModeAsync: jest.fn(async () => {}),
}));

const mockArchivos = new Map();
const mockEstado = { moverFalla: false };
jest.mock('expo-file-system', () => {
  const unir = (partes) =>
    partes
      .map((p) => (typeof p === 'string' ? p : p.uri))
      .reduce((acc, p) => (acc ? `${acc.replace(/\/$/, '')}/${p.replace(/^\//, '')}` : p), '');
  class File {
    constructor(...partes) {
      this.uri = unir(partes);
      this.name = this.uri.split('/').pop();
    }
    get exists() {
      return mockArchivos.has(this.uri);
    }
    delete() {
      mockArchivos.delete(this.uri);
    }
    async write(contenido) {
      mockArchivos.set(this.uri, contenido);
    }
    async move(destino) {
      if (mockEstado.moverFalla) throw new Error('no se pudo mover');
      mockArchivos.set(destino.uri, mockArchivos.get(this.uri));
      mockArchivos.delete(this.uri);
      this.uri = destino.uri;
    }
  }
  class Directory {
    constructor(...partes) {
      this.uri = unir(partes);
    }
    list() {
      return [...mockArchivos.keys()]
        .filter((k) => k.startsWith(`${this.uri}/`) && !k.slice(this.uri.length + 1).includes('/'))
        .map((k) => new File(k));
    }
  }
  return { File, Directory, Paths: { document: new Directory('file:///doc'), cache: new Directory('file:///cache') } };
});
jest.mock('expo-sharing', () => ({ shareAsync: jest.fn(async () => {}) }));
jest.mock('expo-print', () => ({ printToFileAsync: jest.fn() }));

jest.mock('../src/services/storage', () => ({
  ...jest.requireActual('../src/services/storage'),
  cargarEntrenamientos: jest.fn(),
  cargarComidas: jest.fn(),
  cargarAgua: jest.fn(),
  cargarCambiosFisicos: jest.fn(),
  cargarMetaNutricion: jest.fn(async () => null),
  cargarPerfilUsuario: jest.fn(async () => ({})),
}));
jest.mock('../src/services/checkin', () => ({ ...jest.requireActual('../src/services/checkin'), cargarCheckins: jest.fn() }));
jest.mock('../src/services/estudioStorage', () => ({
  ...jest.requireActual('../src/services/estudioStorage'),
  cargarSesionesEstudio: jest.fn(),
  cargarMaterias: jest.fn(),
}));
jest.mock('../src/services/metasMapaCalor', () => ({
  cargarMetasMapaCalor: jest.fn(async () => ({ metaKcal: 2000, metaAgua: 2000 })),
}));

const storage = require('../src/services/storage');
const checkin = require('../src/services/checkin');
const estudio = require('../src/services/estudioStorage');
const Print = require('expo-print');
const Sharing = require('expo-sharing');
const informe = require('../src/services/informe');

const sembrar = (f = fixtureInforme()) => {
  storage.cargarEntrenamientos.mockResolvedValue(f.entrenamientos);
  storage.cargarComidas.mockResolvedValue(f.comidas);
  storage.cargarAgua.mockResolvedValue(f.agua);
  storage.cargarCambiosFisicos.mockResolvedValue(f.cambiosFisicos);
  checkin.cargarCheckins.mockResolvedValue(f.checkins);
  estudio.cargarSesionesEstudio.mockResolvedValue(f.sesionesEstudio);
  estudio.cargarMaterias.mockResolvedValue(f.materias);
};

const plataforma = Platform.OS;
beforeEach(() => {
  Platform.OS = 'android';
  mockArchivos.clear();
  mockEstado.moverFalla = false;
  jest.clearAllMocks();
  Print.printToFileAsync.mockImplementation(async () => {
    const uri = 'file:///cache/Print/abc.pdf';
    mockArchivos.set(uri, '%PDF');
    return { uri };
  });
  sembrar();
});
afterAll(() => {
  Platform.OS = plataforma;
});

describe('teléfono', () => {
  test('el informe llama a printToFileAsync({ html }) y comparte informe-ixn-2026-11.pdf', async () => {
    await informe.compartirInforme('2026-11');
    expect(Print.printToFileAsync).toHaveBeenCalledTimes(1);
    const { html } = Print.printToFileAsync.mock.calls[0][0];
    expect(html).toContain('Informe de noviembre de 2026');
    expect(Sharing.shareAsync).toHaveBeenCalledWith('file:///cache/informe-ixn-2026-11.pdf', {
      mimeType: 'application/pdf',
      dialogTitle: 'Compartir informe',
      UTI: 'com.adobe.pdf',
    });
    expect(mockArchivos.has('file:///cache/informe-ixn-2026-11.pdf')).toBe(true);
  });

  test('si File.move falla, se comparte con el uri de expo-print y se borra en la siguiente exportación', async () => {
    mockEstado.moverFalla = true;
    await informe.compartirInforme('2026-11');
    expect(Sharing.shareAsync.mock.calls[0][0]).toBe('file:///cache/Print/abc.pdf');
    // INC-020: no se borra justo tras compartir (Android lo lee después).
    expect(mockArchivos.has('file:///cache/Print/abc.pdf')).toBe(true);
    await informe.compartirCsv('2026-11');
    expect(mockArchivos.has('file:///cache/Print/abc.pdf')).toBe(false);
  });

  test('un destino que ya existe se borra antes de mover', async () => {
    mockArchivos.set('file:///cache/informe-ixn-2026-11.pdf', 'viejo');
    await informe.compartirInforme('2026-11');
    expect(mockArchivos.get('file:///cache/informe-ixn-2026-11.pdf')).toBe('%PDF');
  });

  test('el CSV se escribe en ixn-mes-2026-11.csv y se comparte como text/csv', async () => {
    await informe.compartirCsv('2026-11');
    const uri = 'file:///cache/ixn-mes-2026-11.csv';
    expect(mockArchivos.get(uri).startsWith('﻿fecha,area,detalle,valor,unidad\r\n')).toBe(true);
    expect(Sharing.shareAsync).toHaveBeenCalledWith(uri, {
      mimeType: 'text/csv',
      dialogTitle: 'Compartir hoja de cálculo',
      UTI: 'public.comma-separated-values-text',
    });
  });

  test('la siguiente exportación borra solo los temporales propios de la anterior', async () => {
    mockArchivos.set('file:///cache/informe-ixn-2026-10.pdf', 'a');
    mockArchivos.set('file:///cache/ixn-mes-2026-10.csv', 'b');
    mockArchivos.set('file:///cache/ixn-mes-2026-10.txt', 'c');
    mockArchivos.set('file:///cache/respaldo-fitness-2026-11-01.json', 'd');
    mockArchivos.set('file:///cache/respaldo-ixn-2026-11-01.json', 'e');
    await informe.compartirCsv('2026-11');
    expect(mockArchivos.has('file:///cache/informe-ixn-2026-10.pdf')).toBe(false);
    expect(mockArchivos.has('file:///cache/ixn-mes-2026-10.csv')).toBe(false);
    expect(mockArchivos.has('file:///cache/ixn-mes-2026-10.txt')).toBe(true);
    expect(mockArchivos.has('file:///cache/respaldo-fitness-2026-11-01.json')).toBe(true);
    expect(mockArchivos.has('file:///cache/respaldo-ixn-2026-11-01.json')).toBe(true);
    expect(mockArchivos.has('file:///cache/ixn-mes-2026-11.csv')).toBe(true);
  });

  test('un mes vacío lanza ErrorMesVacio y hace 0 llamadas', async () => {
    await expect(informe.compartirInforme('2026-09')).rejects.toBeInstanceOf(informe.ErrorMesVacio);
    await expect(informe.compartirCsv('2026-09')).rejects.toBeInstanceOf(informe.ErrorMesVacio);
    expect(Print.printToFileAsync).not.toHaveBeenCalled();
    expect(Sharing.shareAsync).not.toHaveBeenCalled();
    expect(mockArchivos.size).toBe(0);
  });

  test('meta de proteína del perfil o meta manual', async () => {
    storage.cargarMetaNutricion.mockResolvedValueOnce({ modo: 'manual', calorias: 2000, proteinas: 130, carbohidratos: 200, grasas: 60 });
    const { datos } = await informe.cargarDatosMes('2026-11');
    expect(datos.nutricion.metaProt).toBe(130);
    expect(datos.nutricion.metaKcal).toBe(2000);
    const sinMeta = await informe.cargarDatosMes('2026-11');
    expect(sinMeta.datos.nutricion.metaProt).toBeNull();
  });
});

describe('web', () => {
  let anadidos;
  let iframe;
  let enlace;
  const documentoOriginal = global.document;
  const crearObjetoOriginal = URL.createObjectURL;
  const revocarOriginal = URL.revokeObjectURL;

  beforeEach(() => {
    Platform.OS = 'web';
    anadidos = [];
    const ventana = { print: jest.fn(), focus: jest.fn(), addEventListener: jest.fn() };
    iframe = { tagName: 'IFRAME', style: {}, setAttribute: jest.fn(), remove: jest.fn(), contentWindow: ventana };
    enlace = { tagName: 'A', click: jest.fn(), remove: jest.fn() };
    global.document = {
      createElement: jest.fn((tipo) => (tipo === 'iframe' ? iframe : enlace)),
      body: {
        appendChild: jest.fn((el) => {
          anadidos.push(el);
          if (el === iframe) setTimeout(() => el.onload(), 0);
        }),
      },
    };
    URL.createObjectURL = jest.fn(() => 'blob:csv');
    URL.revokeObjectURL = jest.fn();
  });
  afterEach(() => {
    global.document = documentoOriginal;
    URL.createObjectURL = crearObjetoOriginal;
    URL.revokeObjectURL = revocarOriginal;
  });

  test('el informe usa un iframe y su print() tras onload, y se quita con afterprint', async () => {
    await informe.compartirInforme('2026-11');
    expect(iframe.srcdoc).toContain('Informe de noviembre de 2026');
    expect(iframe.contentWindow.print).toHaveBeenCalledTimes(1);
    expect(Print.printToFileAsync).not.toHaveBeenCalled();
    const [evento, quitar] = iframe.contentWindow.addEventListener.mock.calls[0];
    expect(evento).toBe('afterprint');
    quitar();
    expect(iframe.remove).toHaveBeenCalledTimes(1);
  });

  test('un segundo load o el about:blank inicial no vuelven a imprimir', async () => {
    const ventana = iframe.contentWindow;
    ventana.location = { href: 'about:blank' };
    global.document.body.appendChild = jest.fn((el) => {
      setTimeout(() => {
        el.onload();
        ventana.location.href = 'about:srcdoc';
        el.onload();
        el.onload();
      }, 0);
    });
    await informe.compartirInforme('2026-11');
    expect(ventana.print).toHaveBeenCalledTimes(1);
  });

  test('si nunca carga, a los 60 s se rechaza y se quita el iframe', async () => {
    jest.useFakeTimers();
    try {
      global.document.body.appendChild = jest.fn();
      const promesa = informe.imprimirEnWeb('<p>x</p>');
      const resultado = expect(promesa).rejects.toThrow('El informe no llegó a cargarse');
      jest.advanceTimersByTime(informe.ESPERA_QUITAR_IFRAME_MS);
      await resultado;
      expect(iframe.remove).toHaveBeenCalledTimes(1);
      expect(iframe.contentWindow.print).not.toHaveBeenCalled();
    } finally {
      jest.useRealTimers();
    }
  });

  test('sin contentWindow.print se rechaza y se quita el iframe', async () => {
    iframe.contentWindow = {};
    await expect(informe.compartirInforme('2026-11')).rejects.toThrow();
    expect(iframe.remove).toHaveBeenCalled();
  });

  test('el CSV se descarga con un enlace y un Blob text/csv', async () => {
    await informe.compartirCsv('2026-11');
    const blob = URL.createObjectURL.mock.calls[0][0];
    expect(blob.type).toBe('text/csv;charset=utf-8');
    expect(enlace.download).toBe('ixn-mes-2026-11.csv');
    expect(enlace.click).toHaveBeenCalledTimes(1);
    expect(Sharing.shareAsync).not.toHaveBeenCalled();
  });
});
