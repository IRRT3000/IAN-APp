/**
 * Platos comunes de España y Latinoamérica (Spec 122, RF-2).
 * Valores aproximados por porción típica. No sustituyen una etiqueta nutricional.
 *
 * Escritos a mano con valores de referencia generales y redondeados (kcal a 10, macros a 1 g); no se copia
 * ninguna base de datos. `spec122Platos.test.js` comprueba que 4·P + 4·C + 9·G quede a ±20 % de las kcal.
 * Grupos: desayuno, plato, sopa, guarnicion, bocadillo, rapida, fruta, lacteo, bebida, snack, postre.
 */

export const GRUPOS_PLATO = Object.freeze([
  'desayuno',
  'plato',
  'sopa',
  'guarnicion',
  'bocadillo',
  'rapida',
  'fruta',
  'lacteo',
  'bebida',
  'snack',
  'postre',
]);

const slug = (texto) =>
  String(texto)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

// nombre, porción, kcal, proteínas, carbohidratos, grasas, grupo, sinónimos
const p = (nombre, porcion, kcal, proteinas, carbohidratos, grasas, grupo, sinonimos = []) =>
  Object.freeze({
    id: slug(nombre),
    nombre,
    porcion,
    kcal,
    proteinas,
    carbohidratos,
    grasas,
    grupo,
    sinonimos: Object.freeze(sinonimos),
  });

export const PLATOS_COMUNES = Object.freeze([
  // Desayunos
  p('Huevos revueltos', '2 huevos', 200, 13, 2, 16, 'desayuno', ['huevo', 'revuelto']),
  p('Tortilla francesa', '1 tortilla de 2 huevos', 190, 13, 1, 15, 'desayuno', ['omelette', 'huevo']),
  p('Huevo cocido', '1 huevo, unos 50 g', 70, 6, 0, 5, 'desayuno', ['huevo duro']),
  p('Huevo frito', '1 huevo', 100, 6, 0, 9, 'desayuno', ['huevo estrellado']),
  p('Huevos rancheros', '2 huevos con tortilla y salsa', 390, 17, 30, 22, 'desayuno', ['huevo', 'tortilla']),
  p('Pan con tomate', '1 rebanada grande con aceite', 200, 5, 28, 8, 'desayuno', ['tostada con tomate', 'pa amb tomaquet']),
  p('Tostada con mantequilla y mermelada', '1 rebanada', 240, 4, 35, 9, 'desayuno', ['pan tostado', 'mermelada']),
  p('Tostada de aguacate', '1 rebanada con ½ aguacate', 240, 5, 22, 15, 'desayuno', ['aguacate', 'palta', 'avocado toast']),
  p('Avena con leche', '1 tazón, 40 g de avena y 250 ml de leche', 290, 13, 40, 9, 'desayuno', ['porridge', 'gachas', 'copos de avena']),
  p('Cereales con leche', '1 tazón, 40 g y 200 ml de leche', 230, 9, 40, 4, 'desayuno', ['corn flakes', 'cereal']),
  p('Yogur con granola y fruta', '1 tazón', 300, 10, 45, 10, 'desayuno', ['granola', 'muesli', 'yogurt']),
  p('Croissant', '1 unidad, unos 60 g', 230, 5, 26, 12, 'desayuno', ['cruasán', 'medialuna', 'cuernito']),
  p('Churros con chocolate', '4 churros y 1 taza de chocolate', 550, 9, 70, 26, 'desayuno', ['churro', 'porras']),
  p('Tortitas con miel', '3 tortitas', 470, 10, 80, 12, 'desayuno', ['hot cakes', 'pancakes', 'panqueques']),
  p('Pan dulce', '1 pieza, unos 80 g', 330, 6, 50, 12, 'desayuno', ['concha', 'bollo']),
  p('Arepa con queso', '1 arepa mediana', 320, 12, 40, 12, 'desayuno', ['arepa']),
  p('Chilaquiles verdes', '1 plato', 490, 15, 50, 25, 'desayuno', ['chilaquiles', 'totopos']),
  p('Molletes', '2 mitades con frijoles y queso', 440, 18, 55, 16, 'desayuno', ['bolillo', 'frijoles']),
  p('Gallo pinto', '1 taza, unos 200 g', 280, 9, 46, 7, 'desayuno', ['arroz con frijoles', 'pinto']),

  // Platos fuertes
  p('Arroz con pollo', '1 plato mediano, unos 350 g', 600, 35, 70, 18, 'plato', ['pollo con arroz']),
  p('Paella valenciana', '1 plato, unos 350 g', 550, 32, 70, 16, 'plato', ['paella', 'arroz']),
  p('Paella de marisco', '1 plato, unos 350 g', 520, 28, 70, 14, 'plato', ['paella', 'arroz', 'mariscos']),
  p('Tortilla de patatas', '1 porción, unos 150 g', 250, 9, 20, 15, 'plato', ['tortilla española', 'tortilla de papas']),
  p('Lentejas estofadas', '1 plato hondo, unos 350 g', 420, 22, 50, 15, 'plato', ['lentejas', 'guiso']),
  p('Cocido madrileño', '1 plato completo', 610, 40, 45, 30, 'plato', ['cocido', 'garbanzos']),
  p('Fabada asturiana', '1 plato hondo', 540, 28, 40, 30, 'plato', ['fabada', 'alubias', 'judias']),
  p('Pollo asado con patatas', '¼ de pollo con patatas', 530, 40, 35, 25, 'plato', ['pollo al horno', 'papas']),
  p('Pechuga de pollo a la plancha', '1 pechuga, unos 150 g', 230, 45, 0, 5, 'plato', ['pollo', 'pechuga']),
  p('Filete de ternera a la plancha', '1 filete, unos 150 g', 260, 38, 0, 12, 'plato', ['bistec', 'carne de res', 'filete']),
  p('Carne asada', '200 g de carne', 470, 50, 0, 30, 'plato', ['churrasco', 'asado', 'parrillada']),
  p('Salmón a la plancha', '1 filete, unos 150 g', 290, 32, 0, 18, 'plato', ['salmon', 'pescado']),
  p('Merluza a la plancha', '1 filete, unos 150 g', 140, 27, 0, 3, 'plato', ['pescado blanco', 'pescado']),
  p('Pescado frito', '1 pieza mediana', 320, 30, 10, 18, 'plato', ['pescado', 'mojarra']),
  p('Albóndigas en salsa', '6 albóndigas con salsa', 410, 25, 15, 28, 'plato', ['albondigas']),
  p('Macarrones con tomate', '1 plato, unos 300 g', 450, 14, 75, 10, 'plato', ['pasta', 'macarrones']),
  p('Espaguetis a la boloñesa', '1 plato, unos 300 g', 560, 25, 75, 18, 'plato', ['pasta', 'spaghetti', 'bolonesa']),
  p('Lasaña', '1 porción, unos 300 g', 500, 28, 40, 25, 'plato', ['lasagna']),
  p('Tacos al pastor', '3 tacos', 460, 24, 45, 20, 'plato', ['tacos', 'pastor']),
  p('Tacos de carne asada', '3 tacos', 440, 27, 42, 18, 'plato', ['tacos', 'asada']),
  p('Enchiladas verdes de pollo', '3 enchiladas', 550, 30, 50, 25, 'plato', ['enchiladas']),
  p('Mole poblano con pollo', '1 plato', 520, 32, 30, 30, 'plato', ['mole', 'pollo']),
  p('Ceviche de pescado', '1 plato, unos 250 g', 210, 30, 15, 3, 'plato', ['cebiche', 'ceviche']),
  p('Lomo saltado', '1 plato con arroz y papas', 650, 35, 70, 25, 'plato', ['carne', 'saltado']),
  p('Ají de gallina', '1 plato con arroz', 590, 30, 60, 25, 'plato', ['aji de gallina', 'pollo']),
  p('Bandeja paisa', '1 bandeja', 1160, 55, 100, 60, 'plato', ['bandeja']),
  p('Pabellón criollo', '1 plato', 660, 35, 80, 22, 'plato', ['pabellon', 'carne mechada']),
  p('Arroz con frijoles', '1 plato, unos 300 g', 370, 12, 70, 5, 'plato', ['arroz con habichuelas', 'moros y cristianos']),
  p('Milanesa de res', '1 milanesa', 400, 30, 20, 22, 'plato', ['milanesa', 'empanizado', 'escalope']),
  p('Arroz chaufa', '1 plato', 540, 20, 75, 18, 'plato', ['arroz frito', 'chaufa']),
  p('Sushi', '8 piezas', 370, 18, 60, 6, 'plato', ['maki', 'nigiri']),
  p('Pupusas de queso y frijol', '2 pupusas', 490, 18, 60, 20, 'plato', ['pupusa', 'pupusas']),
  p('Tamal', '1 tamal', 300, 10, 30, 15, 'plato', ['tamales', 'humita']),
  p('Ensalada César', '1 plato con pollo', 350, 15, 15, 25, 'plato', ['ensalada cesar', 'caesar']),
  p('Ensalada de atún', '1 plato', 250, 22, 10, 14, 'plato', ['ensalada', 'atun']),

  // Sopas
  p('Gazpacho', '1 vaso, unos 250 ml', 120, 2, 10, 8, 'sopa', ['sopa fria']),
  p('Salmorejo', '1 cuenco, unos 250 ml', 240, 5, 20, 15, 'sopa', ['sopa fria']),
  p('Sopa de pollo con fideos', '1 plato hondo', 190, 15, 20, 5, 'sopa', ['caldo de pollo', 'consome']),
  p('Crema de verduras', '1 plato, unos 300 ml', 160, 4, 18, 8, 'sopa', ['pure de verduras']),
  p('Sancocho', '1 plato hondo', 400, 28, 45, 12, 'sopa', ['caldo de res', 'cocido']),
  p('Ajiaco', '1 plato hondo', 420, 28, 50, 12, 'sopa', ['sopa de papa']),
  p('Sopa de tortilla', '1 plato hondo', 270, 10, 25, 14, 'sopa', ['sopa azteca']),
  p('Pozole rojo', '1 plato hondo', 350, 25, 35, 12, 'sopa', ['pozole']),

  // Guarniciones
  p('Arroz blanco', '1 taza cocido, unos 160 g', 210, 4, 45, 1, 'guarnicion', ['arroz']),
  p('Pasta cocida', '1 taza, unos 140 g', 220, 8, 43, 1, 'guarnicion', ['fideos', 'macarrones']),
  p('Frijoles cocidos', '½ taza', 120, 7, 20, 1, 'guarnicion', ['porotos', 'alubias', 'judias', 'habichuelas']),
  p('Puré de patata', '1 taza, unos 200 g', 210, 4, 30, 8, 'guarnicion', ['pure de papa']),
  p('Patata cocida', '1 mediana, unos 150 g', 130, 3, 30, 0, 'guarnicion', ['papa cocida', 'patata hervida']),
  p('Ensalada mixta', '1 plato con aceite', 140, 3, 10, 10, 'guarnicion', ['ensalada', 'lechuga y tomate']),
  p('Verduras al vapor', '1 taza, unos 150 g', 90, 3, 10, 4, 'guarnicion', ['verduras', 'brocoli', 'vegetales']),
  p('Plátano macho frito', '½ plátano', 220, 1, 35, 8, 'guarnicion', ['maduros', 'tajadas', 'platano frito']),
  p('Tostones', '5 piezas', 210, 1, 30, 10, 'guarnicion', ['patacones', 'platano verde']),
  p('Yuca cocida', '1 taza, unos 150 g', 190, 2, 45, 0, 'guarnicion', ['mandioca']),
  p('Mazorca de maíz', '1 mazorca', 140, 4, 27, 2, 'guarnicion', ['elote', 'choclo']),
  p('Pan blanco', '1 rebanada, unos 40 g', 100, 3, 20, 1, 'guarnicion', ['pan', 'barra de pan', 'bolillo']),
  p('Tortilla de maíz', '1 tortilla, unos 30 g', 70, 2, 14, 1, 'guarnicion', ['tortillas']),
  p('Tortilla de trigo', '1 tortilla, unos 45 g', 140, 4, 22, 4, 'guarnicion', ['tortilla de harina', 'wrap']),

  // Bocadillos
  p('Bocadillo de jamón serrano', '1 bocadillo, ½ barra', 400, 22, 55, 10, 'bocadillo', ['bocata', 'sandwich', 'jamon']),
  p('Bocadillo de tortilla', '1 bocadillo, ½ barra', 460, 15, 60, 18, 'bocadillo', ['bocata', 'tortilla de patatas']),
  p('Bocadillo de calamares', '1 bocadillo, ½ barra', 500, 20, 65, 18, 'bocadillo', ['bocata', 'calamares']),
  p('Sándwich mixto', '2 rebanadas con jamón y queso', 310, 17, 28, 14, 'bocadillo', ['sandwich', 'tostado', 'mixto']),
  p('Sándwich de pollo', '1 sándwich', 350, 25, 35, 12, 'bocadillo', ['sandwich']),
  p('Torta de milanesa', '1 torta', 690, 35, 70, 30, 'bocadillo', ['torta', 'milanesa']),
  p('Choripán', '1 choripán', 490, 20, 40, 28, 'bocadillo', ['chorizo', 'choripan']),

  // Comida rápida
  p('Hamburguesa con queso', '1 hamburguesa', 520, 28, 40, 28, 'rapida', ['hamburguesa', 'burger']),
  p('Pizza margarita', '2 porciones', 550, 22, 70, 20, 'rapida', ['pizza']),
  p('Perrito caliente', '1 unidad', 290, 11, 25, 16, 'rapida', ['hot dog', 'pancho', 'completo']),
  p('Nuggets de pollo', '6 piezas', 290, 15, 16, 18, 'rapida', ['nuggets', 'pollo']),
  p('Pollo frito', '2 piezas', 450, 35, 15, 28, 'rapida', ['pollo', 'broaster']),
  p('Patatas fritas', '1 ración, unos 150 g', 420, 5, 50, 22, 'rapida', ['papas fritas', 'french fries']),
  p('Kebab', '1 durum o pan de pita', 590, 30, 60, 25, 'rapida', ['shawarma', 'durum', 'doner']),
  p('Burrito de carne', '1 burrito grande', 670, 32, 80, 25, 'rapida', ['burrito']),
  p('Quesadilla de queso', '1 quesadilla', 320, 15, 30, 16, 'rapida', ['quesadilla']),
  p('Empanada de carne', '1 unidad', 290, 11, 28, 15, 'rapida', ['empanada', 'empanadilla']),

  // Frutas
  p('Plátano', '1 mediano, unos 120 g', 110, 1, 27, 0, 'fruta', ['banana', 'banano', 'guineo']),
  p('Manzana', '1 mediana, unos 180 g', 100, 0, 25, 0, 'fruta', []),
  p('Naranja', '1 mediana, unos 150 g', 70, 1, 18, 0, 'fruta', []),
  p('Pera', '1 mediana', 100, 1, 27, 0, 'fruta', []),
  p('Uvas', '1 taza, unos 150 g', 100, 1, 27, 0, 'fruta', ['uva']),
  p('Fresas', '1 taza, unos 150 g', 50, 1, 12, 0, 'fruta', ['frutillas']),
  p('Sandía', '1 tajada, unos 300 g', 90, 2, 23, 0, 'fruta', ['patilla', 'sandia']),
  p('Melón', '1 tajada, unos 200 g', 70, 2, 16, 0, 'fruta', ['melon']),
  p('Mango', '1 mango, unos 200 g', 120, 1, 30, 1, 'fruta', []),
  p('Piña', '1 taza, unos 165 g', 80, 1, 22, 0, 'fruta', ['ananá', 'pina']),
  p('Papaya', '1 taza, unos 150 g', 60, 1, 16, 0, 'fruta', ['lechosa', 'fruta bomba']),
  p('Kiwi', '2 kiwis', 90, 2, 20, 1, 'fruta', []),
  p('Aguacate', '½ aguacate, unos 70 g', 110, 1, 6, 10, 'fruta', ['palta']),

  // Lácteos
  p('Yogur natural', '1 unidad, 125 g', 80, 4, 6, 4, 'lacteo', ['yogurt']),
  p('Yogur griego', '1 unidad, 125 g', 150, 8, 5, 12, 'lacteo', ['yogurt griego']),
  p('Yogur griego desnatado', '1 unidad, 170 g', 100, 17, 6, 0, 'lacteo', ['yogurt griego', 'yogur 0 %', 'skyr']),
  p('Vaso de leche entera', '1 vaso, 250 ml', 160, 8, 12, 9, 'lacteo', ['leche']),
  p('Vaso de leche desnatada', '1 vaso, 250 ml', 90, 8, 12, 0, 'lacteo', ['leche descremada', 'leche']),
  p('Queso fresco', '50 g', 110, 6, 1, 9, 'lacteo', ['queso blanco', 'queso de burgos']),
  p('Queso curado', '30 g', 120, 8, 0, 10, 'lacteo', ['queso manchego', 'queso']),
  p('Requesón', '½ taza', 110, 13, 4, 5, 'lacteo', ['queso cottage', 'cottage', 'requeson']),

  // Bebidas
  p('Café con leche', '1 taza, 250 ml, sin azúcar', 70, 5, 7, 3, 'bebida', ['cafe', 'latte', 'cortado']),
  p('Café solo', '1 taza, sin azúcar', 0, 0, 0, 0, 'bebida', ['cafe', 'espresso', 'americano', 'tinto']),
  p('Capuchino', '1 taza, unos 240 ml', 90, 6, 8, 4, 'bebida', ['cafe', 'cappuccino']),
  p('Té o infusión', '1 taza, sin azúcar', 0, 0, 0, 0, 'bebida', ['te', 'manzanilla', 'tila']),
  p('Refresco de cola', '1 lata, 330 ml', 140, 0, 35, 0, 'bebida', ['coca cola', 'gaseosa', 'soda', 'refresco']),
  p('Refresco sin azúcar', '1 lata, 330 ml', 0, 0, 0, 0, 'bebida', ['light', 'zero', 'gaseosa', 'refresco']),
  p('Zumo de naranja', '1 vaso, 250 ml', 110, 2, 26, 0, 'bebida', ['jugo de naranja', 'jugo']),
  p('Batido de frutas', '1 vaso, 300 ml', 180, 3, 40, 1, 'bebida', ['smoothie', 'jugo']),
  p('Batido de proteína con agua', '1 cacito, 30 g', 120, 24, 3, 2, 'bebida', ['proteina', 'whey', 'shake']),
  p('Batido de proteína con leche', '1 cacito y 250 ml de leche', 230, 30, 15, 6, 'bebida', ['proteina', 'whey', 'shake']),
  p('Chocolate caliente', '1 taza, 250 ml', 230, 8, 30, 9, 'bebida', ['cacao', 'cola cao']),
  p('Horchata', '1 vaso, 250 ml', 170, 1, 35, 3, 'bebida', ['agua de horchata']),
  p('Agua de jamaica', '1 vaso con azúcar, 250 ml', 80, 0, 20, 0, 'bebida', ['agua fresca', 'hibisco']),
  p('Bebida isotónica', '1 botella, 500 ml', 120, 0, 30, 0, 'bebida', ['isotonica', 'gatorade', 'aquarius']),

  // Snacks
  p('Almendras', '1 puñado, 30 g', 170, 6, 6, 15, 'snack', ['frutos secos']),
  p('Cacahuetes', '1 puñado, 30 g', 170, 7, 5, 15, 'snack', ['mani', 'maní', 'frutos secos']),
  p('Nueces', '1 puñado, 30 g', 200, 5, 4, 20, 'snack', ['frutos secos']),
  p('Barrita de cereales', '1 barrita, 25 g', 100, 2, 17, 3, 'snack', ['barra de granola']),
  p('Barrita de proteína', '1 barrita, 60 g', 220, 20, 22, 7, 'snack', ['barra de proteina']),
  p('Patatas fritas de bolsa', '1 bolsa, 40 g', 210, 3, 21, 14, 'snack', ['papitas', 'chips']),
  p('Palomitas', '1 bol, 30 g', 120, 3, 18, 4, 'snack', ['cotufas', 'pochoclo', 'popcorn', 'canchita']),
  p('Galletas María', '4 galletas, 30 g', 130, 2, 22, 4, 'snack', ['galletas']),
  p('Chocolate negro', '2 onzas, 20 g', 110, 2, 8, 8, 'snack', ['chocolate']),
  p('Guacamole', '½ taza', 180, 2, 9, 15, 'snack', ['aguacate', 'palta']),
  p('Nachos con queso', '1 ración', 540, 12, 55, 30, 'snack', ['nachos', 'totopos']),
  p('Hummus', '½ taza', 180, 6, 16, 10, 'snack', ['humus', 'garbanzos']),
  p('Croquetas de jamón', '4 croquetas', 280, 10, 25, 16, 'snack', ['croquetas', 'tapa']),
  p('Patatas bravas', '1 ración, unos 200 g', 420, 5, 45, 25, 'snack', ['bravas', 'tapa']),
  p('Jamón serrano', '50 g', 120, 15, 0, 7, 'snack', ['jamon', 'embutido']),
  p('Aceitunas', '10 aceitunas', 50, 0, 2, 5, 'snack', ['olivas']),

  // Postres
  p('Flan', '1 flan, unos 100 g', 150, 4, 25, 5, 'postre', ['flan de huevo', 'quesillo']),
  p('Arroz con leche', '1 cuenco, unos 150 g', 200, 5, 35, 5, 'postre', []),
  p('Helado', '2 bolas, unos 100 g', 210, 4, 24, 11, 'postre', ['nieve', 'gelato']),
  p('Tarta de queso', '1 porción, unos 120 g', 380, 7, 30, 25, 'postre', ['cheesecake', 'pastel de queso']),
  p('Tarta de chocolate', '1 porción, unos 100 g', 400, 5, 50, 20, 'postre', ['pastel de chocolate', 'torta']),
  p('Pastel de tres leches', '1 porción', 370, 8, 50, 15, 'postre', ['tres leches', 'torta']),
  p('Bizcocho', '1 porción, unos 60 g', 220, 4, 30, 10, 'postre', ['queque', 'pastel', 'ponque']),
  p('Brownie', '1 porción, unos 60 g', 270, 3, 35, 14, 'postre', []),
  p('Donut', '1 unidad glaseada', 260, 3, 30, 14, 'postre', ['dona', 'rosquilla']),
]);

/** 8 platos que salen sin texto escrito (RF-1). */
export const IDS_DESTACADOS = Object.freeze([
  'arroz-con-pollo',
  'tortilla-de-patatas',
  'cafe-con-leche',
  'huevos-revueltos',
  'platano',
  'ensalada-mixta',
  'pechuga-de-pollo-a-la-plancha',
  'yogur-natural',
]);
