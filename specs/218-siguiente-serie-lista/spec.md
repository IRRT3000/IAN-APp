# Spec 218: al marcar una serie, la siguiente queda lista
Origen: ronda 9 (Daniela). El peso de la serie 1 no pasaba a la 2 y los ±2,5 kg de la web seguían cambiando la serie 1 ya hecha.
## Criterios
- CA-1: al marcar como hecha la serie N (válida), si la N+1 existe, no está hecha, lleva `copiaAuto` (la rellenó la app y nadie la tocó, Spec 134/139) y su peso está vacío, toma el peso de la N. Nunca se pisa un peso escrito ni se toca una fila sin `copiaAuto`. No aplica sin columna de peso, en peso corporal ni en segundos.
- CA-2: al guardar, esa fila se comporta igual que una fila de rutina que nació con el peso de la última vez (Spec 134: se pregunta por las copias del final sin tocar). Una fila sin `copiaAuto` nunca recibe peso, así que no aparece ningún error nuevo al terminar.
- CA-3: si el campo activo de los ± era de la fila N, pasa a la misma columna de la N+1; sin fila siguiente queda sin campo activo.
- CA-4: desmarcar no cambia la fila siguiente.
