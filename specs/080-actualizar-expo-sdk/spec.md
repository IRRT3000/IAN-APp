# Spec 080 (pendiente): Alinear los paquetes de Expo con el SDK

> Redactada por Claude Code el 2026-11-28, al lanzar la 3.0.0. El pulido por pestaña pasa a la 081 y siguientes.

## 1. Problema
`npx expo-doctor` falla 1 de sus 20 comprobaciones: hay paquetes que no coinciden con lo que espera el SDK 58.
- `expo` está en 58.0.26 y el SDK espera ~58.1.0 (versión menor).
- Hay un parche de diferencia en `expo-file-system` (58.0.14 frente a 58.0.15), `expo-sharing` (58.0.23 frente a 58.0.24) y `jest-expo` (58.0.15 frente a 58.0.16).

El proyecto se quedó a propósito en `expo` 58.0.26 (Spec 020, enmienda de CA-4). La 3.0.0 salió con este aviso como deuda conocida.

## 2. Requerimientos
- **RF-1.** Ejecutar `npx expo install --fix` en un commit propio, sin otros cambios.
- **RF-2.** Revisar el changelog de `expo` 58.1 en busca de cambios que afecten a `expo-audio`, `expo-file-system` (fotos permanentes y respaldo) y `expo-sharing`.

## 3. Criterios de Aceptación
- **CA-1:** `npx expo-doctor` termina con 20 de 20 comprobaciones.
- **CA-2:** `npm run gate` en verde.
- **CA-3:** En el emulador, la app arranca y se comprueba lo siguiente:
  - se puede exportar un respaldo;
  - las fotos de Físico se ven tras reiniciar la app;
  - los sonidos se oyen.
