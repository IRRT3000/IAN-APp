# Plan 217
1. `src/components/MenuBienvenida.jsx`: subir el `useState`/`useEffect` de `entrenoEnCurso` (Spec 202) antes de `const anillos` (hoy se declara después y no se puede usar ahí).
2. En el anillo `entreno`: `cifra: entrenoEnCurso ? 'En curso' : textoCifraAnillo(...)`, `cumplida: entrenoEnCurso ? false : undefined`, `etiquetaAccesible` con «en curso, » delante del texto cuando lo hay.
3. Test en `__tests__/spec217a221.test.js`.
