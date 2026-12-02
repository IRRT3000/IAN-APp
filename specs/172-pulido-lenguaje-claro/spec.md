# Spec 172 — Pulido y lenguaje claro

Origen: testers del 2 dic 2026 (Sofía, Valeria y Nico: B6, B7, B8, P4 y el alta con «No entreno»). Aprobada por diseño y marketing.

## Criterios de aceptación
- **CA-1:** el calendario del mes en Inicio alinea la última fila corta bajo sus columnas (28 bajo L, 29 bajo M…), igual que la primera.
- **CA-2:** el contador del alta dice «Paso N», sin el total, que cambiaba según las respuestas (11 → 12 → 10); la barra de pasos sigue igual. Los anuncios del lector de pantalla también.
- **CA-3:** con «No entreno», la tarjeta final del alta dice «Empiezas ahora» (como Ajustes), no «Recién iniciado».
- **CA-4:** el objetivo «Definición» se muestra como «Bajar de peso» (lo guardado no cambia; la IA recibe la etiqueta nueva).
- **CA-5:** a 360 px no se cortan «Nueva sesión» (Estudio pasa el cronómetro a solo ícono por debajo de 340 px de barra, antes 312, por la fuente nueva de la 169) ni el botón de cardio de Entrenos (texto «Cardio»; el nombre accesible sigue siendo «Registrar cardio»).
- **CA-6:** tests y snapshots actualizados; suite en verde.

Fuera (decisión): «PC», «Carbos» y «Volumen» se quedan por espacio y por lo mucho que tocaría; las barritas de los vacíos son de la Spec 166 que aprobó Ian.
