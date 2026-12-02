# Spec 191: buscar ejercicios sin «de» y aviso de series copiadas más claro

Origen: ronda 4 (Andrés, quejas 5 y 6).

## Criterios
- CA-1: el buscador de ejercicios ignora las palabras «de», «del» y «con» de la consulta. «press banca» encuentra «Press de banca». Los nombres guardados no cambian. Una consulta formada solo por esas palabras se busca tal cual.
- CA-2: el aviso de series copiadas pregunta si se hicieron:
  - Varias: «¿Hiciste las series 2 y 3?» (con «a» si son más de dos: «2 a 4»). Mensaje: «Las copió la app de la serie 1 (50 kg × 10).»
  - Una: «¿Hiciste la serie 3?». Mensaje: «La copió la app de la serie 2 (…).»
- CA-3: los botones son Cancelar, «Sí, guardar 3 series» (primario) y «Guardar solo la serie 1» o «Guardar solo 2 series» (secundario), en ese orden. En la web, el secundario se ve como secundario y Escape sigue siendo Cancelar.
