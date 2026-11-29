import { Alert, Platform } from 'react-native';
import { mostrarAlerta } from '../src/utils/alertUtils';
import { reiniciarDialogoParaTests, suscribirDialogo } from '../src/utils/dialogoApp';

describe('alertUtils - mostrarAlerta', () => {
  const osOriginal = Platform.OS;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    Platform.OS = osOriginal;
  });

  describe('comportamiento en Móvil Nativo (iOS / Android)', () => {
    beforeEach(() => {
      Platform.OS = 'android';
      jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    });

    test('delega directamente a Alert.alert con todos los parámetros', () => {
      const onPressMock = jest.fn();
      const botones = [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: onPressMock },
      ];

      mostrarAlerta('Título Prueba', 'Mensaje de prueba', botones);

      expect(Alert.alert).toHaveBeenCalledWith(
        'Título Prueba',
        'Mensaje de prueba',
        botones
      );
    });

    test('soporta botones null o undefined asignando default defensivo', () => {
      mostrarAlerta('Aviso', 'Texto informativo', null);
      expect(Alert.alert).toHaveBeenCalledWith(
        'Aviso',
        'Texto informativo',
        [{ text: 'OK' }]
      );
    });
  });

  // Spec 096: en la web ya no se usan window.confirm ni window.alert; se pide el diálogo de la app.
  describe('comportamiento en Web (Platform.OS === web)', () => {
    let recibidos;
    let quitar;

    beforeEach(() => {
      Platform.OS = 'web';
      reiniciarDialogoParaTests();
      recibidos = [];
      quitar = suscribirDialogo((d) => recibidos.push(d));
      jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    });

    afterEach(() => {
      quitar();
      reiniciarDialogoParaTests();
    });

    test('pide el diálogo de la app con título, mensaje y todos los botones, sin ejecutar ninguno', () => {
      const onEliminar = jest.fn();
      const onCancelar = jest.fn();
      const botones = [
        { text: 'Cancelar', style: 'cancel', onPress: onCancelar },
        { text: 'Eliminar', style: 'destructive', onPress: onEliminar },
      ];

      mostrarAlerta('Eliminar', '¿Deseas eliminar?', botones);

      expect(recibidos).toHaveLength(1);
      expect(recibidos[0]).toMatchObject({ titulo: 'Eliminar', mensaje: '¿Deseas eliminar?', botones });
      expect(onEliminar).not.toHaveBeenCalled();
      expect(onCancelar).not.toHaveBeenCalled();
      expect(Alert.alert).not.toHaveBeenCalled();
    });

    test('un aviso informativo no ejecuta su onPress hasta que se pulse', () => {
      const onOk = jest.fn();
      mostrarAlerta('Éxito', 'Operación completada', [{ text: 'Aceptar', onPress: onOk }]);
      expect(recibidos[0].botones).toHaveLength(1);
      expect(onOk).not.toHaveBeenCalled();
    });

    test('sin botones usa «OK»', () => {
      mostrarAlerta('Aviso', 'Texto', null);
      expect(recibidos[0].botones).toEqual([{ text: 'OK' }]);
    });
  });
});
