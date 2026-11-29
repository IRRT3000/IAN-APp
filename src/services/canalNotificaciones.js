/**
 * Canal de Android compartido por los avisos locales de IXN (Spec 087, 118 y 120). Hoja: no importa servicios.
 */
import { Platform } from 'react-native';

export const CANAL_RECORDATORIOS = 'recordatorios';

// Avisos de consola que expo-notifications emite al cargarse en Expo Go (los locales sí funcionan).
export const AVISOS_EXPO_GO = [
  '`expo-notifications` functionality is not fully supported in Expo Go',
  '[expo-notifications] Push notifications (remote notifications) are unavailable in Expo Go',
  '[expo-notifications] Error reading persisted server registration info',
  '[expo-notifications] Error encountered while fetching auto-registration state',
];

/** Crea (o actualiza) el canal. Idempotente; en iOS y la web no hace nada. Lanza si el módulo falla. */
export const prepararCanal = async (N) => {
  if (Platform.OS !== 'android') return;
  await N.setNotificationChannelAsync(CANAL_RECORDATORIOS, {
    name: 'Recordatorios',
    importance: N.AndroidImportance.DEFAULT,
  });
};
