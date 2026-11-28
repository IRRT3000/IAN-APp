# Spec 087: Recordatorio diario local, solo si el día está vacío

> Redactada por Claude Code el 2026-11-28. Primera idea M del documento de ideas: «notificaciones locales inteligentes: a la hora habitual del usuario, solo si el área está pendiente, máximo 1 al día». Sin servidor: `expo-notifications` local.

## 1. Problema
IXN no avisa nunca. Sin un recordatorio, la gente olvida registrar y la racha se corta. Un aviso que llega aunque ya registraste molesta y se desactiva.

## 2. Requerimientos
- **RF-1. Opt-in.** En Configuración, sección «Recordatorios» con un interruptor «Recordatorio diario» (apagado por defecto) y la hora. Al encenderlo se pide el permiso del sistema; si se niega, el interruptor vuelve a apagado y se avisa con `mostrarAlerta` de que se puede activar en los ajustes del teléfono. No se muestra en la web.
- **RF-2. Hora.** «Automática» por defecto: la hora habitual es la mediana de las horas locales (`creadoEn`) de los entrenos y comidas de los últimos 14 días, con 5 registros o más; si no, 20:00. Se acota a 8–22. El usuario puede fijar una hora entre 6 y 23 con «−»/«+» o volver a «Automática». Se guarda en las preferencias compartidas (`recordatorioDiario: { activo, hora }`, `hora: null` = automática), que ya viajan en el respaldo.
- **RF-3. Solo si hace falta, máximo 1 al día.** Se programan avisos de fecha concreta para los próximos 7 días a esa hora (en punto). El de hoy solo si la hora no pasó y hoy no hay actividad (entreno, comida, agua o estudio, como en la Spec 082). Al registrar algo hoy, al abrir la app y al cambiar la configuración se reprograman: se cancelan solo los avisos de IXN (identificador `ixn-recordatorio-AAAA-MM-DD`) y se vuelven a crear.
- **RF-4. Tono sin culpa.** Título «IXN» (constante `NOMBRE_APP`) y un texto de una lista fija de 7 frases, elegido por la fecha (siempre el mismo para el mismo día), p. ej. «¿Cómo fue tu día? Un registro rápido basta.». Nunca nombra rachas perdidas.
- **RF-5. Expo Go.** `expo-notifications` se carga con `require` solo cuando el recordatorio está activo (evita sus avisos de consola al arrancar); los avisos conocidos de Expo Go se silencian con `LogBox.ignoreLogs`. Canal Android «Recordatorios» (importancia por defecto).
- **RF-6. Apagar.** Al apagar se cancelan los avisos de IXN.

## 3. Fuera de alcance
Avisos por área (agua cada 2 h, proteína), notificaciones remotas, horas por día de la semana.

## 4. Criterios de Aceptación
- **CA-1:** Tests puros de `horaHabitual` (mediana, mínimo de 5, ventana de 14 días, acotado, sin datos → 20) y `planRecordatorios` (7 avisos, hoy fuera si hay actividad o ya pasó la hora, identificadores y fechas locales, mismo texto para la misma fecha).
- **CA-2:** Tests del servicio con `expo-notifications` simulado: activar pide permiso; denegado → no programa y devuelve `false`; reprogramar cancela solo los avisos `ixn-recordatorio-*`; apagar los cancela.
- **CA-3:** Test de UI: el interruptor y la hora en Configuración (nativo); en web no aparece la sección.
- **CA-4:** `npm run gate` en verde; snapshots sin cambios o justificados.
