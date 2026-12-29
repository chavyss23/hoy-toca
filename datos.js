// Datos de la app: alimentos, recetas y ejercicios. Valores por 100 g, aproximados (tablas USDA / etiquetas típicas).
// g: grupos para excluir · u: [gramos por pieza, singular, plural] · r: [mín, máx] g cuando es ingrediente principal
// b: [factor a peso de compra, nota] · a: pasillo del súper · fr: fresco, no aguanta 15 días
const FOODS = {
  pollo:   {n:'pechuga de pollo cocida', k:165,p:31,c:0,f:3.6, g:['pollo'], r:[60,330], b:[1.35,'cruda'], a:'Carnes y pescado', sn:'Pechuga de pollo'},
  res:     {n:'bistec de res magro cocido', k:190,p:29,c:0,f:8, g:['res'], r:[60,300], b:[1.35,'crudo'], a:'Carnes y pescado', sn:'Bistec de res magro'},
  molida:  {n:'carne molida 95/5 cocida', k:170,p:26,c:0,f:7, g:['res'], r:[60,300], b:[1.35,'cruda'], a:'Carnes y pescado', sn:'Carne molida 95/5'},
  atun:    {n:'atún en agua, drenado', k:116,p:26,c:0,f:1, g:['pescado'], r:[60,280], b:[1,'drenado'], a:'Despensa', sn:'Atún en agua'},
  tilapia: {n:'tilapia cocida', k:128,p:26,c:0,f:2.7, g:['pescado'], r:[60,350], b:[1.3,'cruda'], a:'Carnes y pescado', sn:'Filete de tilapia'},
  salmon:  {n:'salmón cocido', k:206,p:22,c:0,f:12, g:['pescado'], r:[60,260], b:[1.25,'crudo'], a:'Carnes y pescado', sn:'Salmón'},
  camaron: {n:'camarón cocido', k:99,p:24,c:0,f:.3, g:['marisco'], r:[60,330], b:[1.3,'crudo'], a:'Carnes y pescado', sn:'Camarón limpio'},
  huevo:   {n:'huevo', k:143,p:12.6,c:.7,f:9.5, g:['huevo'], u:[50,'pieza','piezas'], a:'Huevo y lácteos', sn:'Huevo'},
  claras:  {n:'claras de huevo', k:52,p:11,c:.7,f:.2, g:['huevo'], r:[60,420], a:'Huevo y lácteos', sn:'Claras'},
  panela:  {n:'queso panela', k:210,p:18,c:4,f:13, g:['lacteo'], a:'Huevo y lácteos', sn:'Queso panela'},
  yogur:   {n:'yogur griego natural sin grasa', k:59,p:10,c:3.6,f:.4, g:['lacteo'], r:[100,450], a:'Huevo y lácteos', sn:'Yogur griego sin grasa'},
  cottage: {n:'queso cottage bajo en grasa', k:82,p:11,c:4.3,f:2.3, g:['lacteo'], r:[80,400], a:'Huevo y lácteos', sn:'Queso cottage'},
  leche:   {n:'leche descremada', k:35,p:3.4,c:5,f:.1, g:['lacteo'], a:'Huevo y lácteos', sn:'Leche descremada'},
  whey:    {n:'proteína en polvo (suero)', k:390,p:78,c:8,f:5, g:['lacteo'], r:[15,60], st:5, a:'Despensa', sn:'Proteína en polvo'},
  pveg:    {n:'proteína vegetal en polvo', k:380,p:75,c:8,f:5, g:[], r:[15,65], st:5, a:'Despensa', sn:'Proteína vegetal en polvo'},
  tofu:    {n:'tofu firme', k:144,p:17,c:2.8,f:8.7, g:['soya'], r:[80,330], a:'Frutas y verduras', sn:'Tofu firme'},
  soya:    {n:'soya texturizada, en seco', k:330,p:50,c:30,f:1.5, g:['soya'], r:[25,100], st:5, a:'Despensa', sn:'Soya texturizada'},
  frijol:  {n:'frijoles cocidos', k:132,p:8.9,c:23.7,f:.5, g:['legumbre'], b:[.42,'en seco'], a:'Despensa', sn:'Frijol'},
  lenteja: {n:'lentejas cocidas', k:116,p:9,c:20,f:.4, g:['legumbre'], r:[60,400], b:[.42,'en seco'], a:'Despensa', sn:'Lenteja'},
  arroz:   {n:'arroz cocido', k:130,p:2.7,c:28,f:.3, g:[], r:[40,420], b:[.36,'crudo'], a:'Despensa', sn:'Arroz'},
  papa:    {n:'papa cocida', k:87,p:1.9,c:20,f:.1, g:[], r:[60,550], b:[1.05,'cruda'], a:'Frutas y verduras', sn:'Papa'},
  camote:  {n:'camote cocido', k:90,p:2,c:20.7,f:.2, g:[], r:[60,500], b:[1.1,'crudo'], a:'Frutas y verduras', sn:'Camote'},
  pasta:   {n:'pasta cocida', k:158,p:5.8,c:31,f:.9, g:['gluten'], r:[40,360], b:[.43,'seca'], a:'Despensa', sn:'Pasta'},
  avena:   {n:'avena en hojuelas', k:379,p:13,c:67,f:6.5, g:['gluten'], r:[15,130], st:5, a:'Despensa', sn:'Avena'},
  tortilla:{n:'tortilla de maíz', k:218,p:5.7,c:45,f:2.9, g:[], r:[28,252], u:[28,'pieza','piezas'], a:'Tortillas y pan', sn:'Tortilla de maíz'},
  tostada: {n:'tostada horneada', k:390,p:9,c:78,f:5, g:[], r:[10,110], u:[10,'pieza','piezas'], a:'Tortillas y pan', sn:'Tostadas horneadas'},
  pan:     {n:'pan integral', k:250,p:12,c:43,f:3.5, g:['gluten'], r:[30,210], u:[30,'rebanada','rebanadas'], a:'Tortillas y pan', sn:'Pan integral'},
  platano: {fr:1,n:'plátano', k:89,p:1.1,c:23,f:.3, g:[], r:[55,330], u:[110,'pieza','piezas',.5], a:'Frutas y verduras', sn:'Plátano'},
  manzana: {n:'manzana', k:52,p:.3,c:14,f:.2, g:[], r:[85,510], u:[170,'pieza','piezas',.5], a:'Frutas y verduras', sn:'Manzana'},
  fresa:   {fr:1,n:'fresas o frutos rojos', k:35,p:.7,c:8,f:.3, g:[], r:[60,450], a:'Frutas y verduras', sn:'Fresas o frutos rojos'},
  papaya:  {fr:1,n:'papaya picada', k:43,p:.5,c:11,f:.3, g:[], r:[80,500], a:'Frutas y verduras', sn:'Papaya'},
  aguacate:{fr:1,n:'aguacate', k:160,p:2,c:8.5,f:14.7, g:[], a:'Frutas y verduras', sn:'Aguacate'},
  aceite:  {n:'aceite de oliva', k:884,p:0,c:0,f:100, g:[], st:1, a:'Despensa', sn:'Aceite de oliva'},
  cacahuate:{n:'crema de cacahuate', k:590,p:24,c:21,f:50, g:['nuez'], st:1, a:'Despensa', sn:'Crema de cacahuate'},
  almendra:{n:'almendras', k:579,p:21,c:22,f:50, g:['nuez'], st:1, a:'Despensa', sn:'Almendras'},
  verdura: {fr:1,n:'verduras al vapor o salteadas', k:30,p:2,c:6,f:.3, g:[], v:1, a:'Frutas y verduras', sn:'Verdura variada'},
  nopal:   {fr:1,n:'nopales', k:16,p:1.3,c:3.3,f:.1, g:[], v:1, a:'Frutas y verduras', sn:'Nopales'},
  ensalada:{fr:1,n:'ensalada de lechuga, pepino y jitomate', k:18,p:1,c:3.6,f:.2, g:[], v:1, a:'Frutas y verduras', sn:'Lechuga, pepino y jitomate'},
  jitomate:{fr:1,n:'jitomate, cebolla y chile', k:22,p:1,c:4.8,f:.2, g:[], v:1, a:'Frutas y verduras', sn:'Jitomate, cebolla y chile'},
  salsa:   {fr:1,n:'salsa casera', k:25,p:1,c:5,f:.2, g:[], v:1, a:'Frutas y verduras', sn:'Jitomate o tomate para salsa'}
};
const GRUPOS = [['res','Carne de res'],['pollo','Pollo'],['pescado','Pescado y atún'],['marisco','Mariscos'],['huevo','Huevo'],['lacteo','Lácteos'],['gluten','Gluten'],['nuez','Nueces y cacahuate'],['soya','Soya'],['legumbre','Legumbres']];

// s: tipo de comida (d desayuno, c comida, n cena, x colación) · p/c: ingrediente que se ajusta para proteína / energía · x: acompañantes
const RECIPES = [
  {id:'d1',s:'d',n:'Huevos a la mexicana con frijoles',p:'claras',c:'tortilla',x:{huevo:100,jitomate:100,frijol:80,aceite:4},h:'Sofríe jitomate, cebolla y chile. Agrega huevo y claras. Sirve con frijoles y tortillas.'},
  {id:'d2',s:'d',n:'Avena con proteína y plátano',p:'whey',c:'avena',x:{platano:110,cacahuate:10},h:'Cuece la avena en agua. Apaga, espera un minuto y mezcla la proteína. Termina con plátano y crema de cacahuate.'},
  {id:'d3',s:'d',n:'Yogur griego con fruta y avena',p:'yogur',c:'avena',x:{fresa:150,almendra:12},h:'Sirve el yogur con avena, fruta y almendras. Puedes dejarlo listo desde la noche.'},
  {id:'d4',s:'d',n:'Chilaquiles horneados con pollo',p:'pollo',c:'tortilla',x:{salsa:180,panela:30,aceite:4},h:'Hornea la tortilla en triángulos a 200 °C, 12 min. Baña con salsa caliente y cubre con pollo deshebrado y panela.'},
  {id:'d5',s:'d',n:'Sándwich de huevo y panela',p:'claras',c:'pan',x:{huevo:50,panela:30,jitomate:80},h:'Haz una tortilla delgada de huevo con claras. Arma el sándwich con panela y jitomate.'},
  {id:'d6',s:'d',n:'Tofu revuelto con nopales',p:'tofu',c:'tortilla',x:{nopal:150,jitomate:80},h:'Desmorona el tofu y dóralo con cúrcuma, sal y pimienta. Agrega nopales y jitomate.'},
  {id:'d7',s:'d',n:'Licuado de avena y proteína vegetal',p:'pveg',c:'avena',x:{platano:110,fresa:80},h:'Licúa todo con agua fría y hielo.'},
  {id:'d8',s:'d',n:'Papas con huevo y claras',p:'claras',c:'papa',x:{huevo:100,jitomate:80,aceite:4},h:'Dora la papa cocida en cubos. Agrega el huevo con las claras y sirve con salsa.'},
  {id:'c1',s:'c',n:'Pollo asado con arroz y aguacate',p:'pollo',c:'arroz',x:{ensalada:200,aguacate:50,aceite:4},h:'Asa el pollo con limón y ajo. Sirve con arroz, ensalada y aguacate.'},
  {id:'c2',s:'c',n:'Bistec con papa y nopales',p:'res',c:'papa',x:{nopal:200,salsa:60,aceite:4},h:'Asa el bistec y los nopales a fuego alto. La papa va al horno o hervida.'},
  {id:'c3',s:'c',n:'Tacos de pescado con col',p:'tilapia',c:'tortilla',x:{ensalada:150,aguacate:60,salsa:50},h:'Sella la tilapia con chile en polvo y limón. Arma los tacos con col, aguacate y salsa.'},
  {id:'c4',s:'c',n:'Pasta con carne molida',p:'molida',c:'pasta',x:{salsa:180,verdura:150,aceite:4},h:'Dora la carne, agrega la salsa de jitomate y cocina 10 min. Mezcla con la pasta y la verdura.'},
  {id:'c5',s:'c',n:'Bowl de atún con arroz',p:'atun',c:'arroz',x:{ensalada:180,aguacate:60},h:'Mezcla el atún con limón y salsa de soya. Sirve sobre arroz con pepino y aguacate.'},
  {id:'c6',s:'c',n:'Tinga de pollo con frijoles',p:'pollo',c:'tortilla',x:{jitomate:180,frijol:100,aceite:5},h:'Cocina cebolla y jitomate con chipotle. Agrega pollo deshebrado y sirve con frijoles y tortillas.'},
  {id:'c7',s:'c',n:'Picadillo de soya con arroz',p:'soya',c:'arroz',x:{jitomate:180,verdura:120,aguacate:50,aceite:5},h:'Hidrata la soya 10 min y exprímela. Sofríe con jitomate y verdura; sirve con arroz.'},
  {id:'c8',s:'c',n:'Lentejas con tofu dorado',p:'tofu',c:'lenteja',x:{verdura:180},h:'Dora el tofu en cubos. Sirve sobre lentejas guisadas con verdura.'},
  {id:'c9',s:'c',n:'Camarones al ajillo con arroz',p:'camaron',c:'arroz',x:{verdura:200,aguacate:50,aceite:6},h:'Saltea los camarones con ajo y chile guajillo, 3 min. Sirve con arroz y verdura.'},
  {id:'n1',s:'n',n:'Salmón con camote y verdura',p:'salmon',c:'camote',x:{verdura:200},h:'Hornea el salmón y el camote a 200 °C. El camote tarda 30 min; el salmón, 12.'},
  {id:'n2',s:'n',n:'Tostadas de pollo',p:'pollo',c:'tostada',x:{ensalada:180,frijol:60,aguacate:40,salsa:50},h:'Unta frijoles en las tostadas y cubre con pollo, lechuga, aguacate y salsa.'},
  {id:'n3',s:'n',n:'Ensalada de atún con papa',p:'atun',c:'papa',x:{ensalada:220,aceite:8},h:'Mezcla atún, papa en cubos y ensalada. Adereza con aceite, limón y mostaza.'},
  {id:'n4',s:'n',n:'Tacos de bistec',p:'res',c:'tortilla',x:{jitomate:100,salsa:60,nopal:120},h:'Pica el bistec, ásalo a fuego alto y arma los tacos con nopales y salsa.'},
  {id:'n5',s:'n',n:'Omelette de claras con verdura',p:'claras',c:'pan',x:{huevo:100,verdura:180,aceite:3},h:'Saltea la verdura, agrega huevo con claras y dobla. Acompaña con pan tostado.'},
  {id:'n6',s:'n',n:'Tilapia empapelada con papa',p:'tilapia',c:'papa',x:{verdura:200,aceite:8},h:'Envuelve la tilapia con verdura y limón en aluminio. Hornea 15 min a 200 °C.'},
  {id:'n7',s:'n',n:'Tofu salteado con arroz',p:'tofu',c:'arroz',x:{verdura:220},h:'Dora el tofu, agrega verdura y salsa de soya. Sirve con arroz.'},
  {id:'n8',s:'n',n:'Tacos de soya con nopales',p:'soya',c:'tortilla',x:{nopal:150,salsa:80,aguacate:40,aceite:4},h:'Guisa la soya hidratada con adobo. Sirve en tortilla con nopales y salsa.'},
  {id:'x1',s:'x',n:'Yogur griego con fruta',p:'yogur',c:'avena',x:{fresa:150,almendra:6},h:'Mezcla y listo.'},
  {id:'x2',s:'x',n:'Licuado de proteína con plátano',p:'whey',c:'platano',x:{leche:200},h:'Licúa con hielo.'},
  {id:'x3',s:'x',n:'Cottage con papaya',p:'cottage',c:'papaya',x:{almendra:5},h:'Sirve frío, con canela si quieres.'},
  {id:'x4',s:'x',n:'Tostadas de atún',p:'atun',c:'tostada',x:{jitomate:60,aguacate:20},h:'Mezcla el atún con jitomate y limón. Sirve en tostadas.'},
  {id:'x5',s:'x',n:'Licuado vegetal con manzana',p:'pveg',c:'manzana',x:{fresa:80},h:'Licúa con agua fría y hielo.'},
  {id:'x6',s:'x',n:'Rollitos de pollo con manzana',p:'pollo',c:'manzana',x:{almendra:8},h:'Enrolla el pollo frío con mostaza y hojas de lechuga. La manzana va aparte.'}
];

// pt patrón · e dónde se puede (x box o gym funcional, g gimnasio, m mancuernas o kettlebells en casa, c peso corporal)
// w carga: bar, kb, db, maq, bal (balón), pc (peso corporal, lastre opcional), seg (solo tiempo) · m:1 se mide en metros · x:1 explosivo
// inc salto de peso en kg · av molestias que lo descartan
const EX = [
  // Levantamientos olímpicos
  {id:'pcl',n:'Power Clean',pt:'oly',e:'xg',w:'bar',x:1,inc:2.5,av:['espalda'],q:'Barra pegada, extiende la cadera por completo antes de jalar con los brazos. Codos rápidos.'},
  {id:'hpc',n:'Hang Power Clean',pt:'oly',e:'xg',w:'bar',x:1,inc:2.5,av:['espalda'],q:'Desde arriba de la rodilla. Paciencia: hombros sobre la barra hasta que explote la cadera.'},
  {id:'hps',n:'Hang Power Snatch',pt:'oly',e:'xg',w:'bar',x:1,inc:2.5,av:['hombro','espalda'],q:'Agarre ancho, barra cerca y recibe con brazos firmes.'},
  {id:'psn',n:'Power Snatch',pt:'oly',e:'xg',w:'bar',x:1,inc:2.5,av:['hombro','espalda'],q:'Sal del piso con control y acelera al pasar la rodilla.'},
  {id:'cpu',n:'Clean Pull',pt:'oly',e:'xg',w:'bar',x:1,inc:5,av:['espalda'],q:'Extiende tobillo, rodilla y cadera, y encoge hombros. No dobles los brazos.'},
  {id:'pjk',n:'Push Jerk',pt:'oly',e:'xg',w:'bar',x:1,inc:2.5,av:['hombro'],q:'Baja corto, empuja con las piernas y métete debajo de la barra.'},
  {id:'dbs',n:'Dumbbell Snatch',pt:'oly',e:'xgm',w:'db',x:1,inc:2,av:['hombro'],q:'Una sola línea recta, del piso a arriba de la cabeza.'},
  // Kettlebell
  {id:'sw2',n:'Kettlebell Swing',pt:'kb',e:'xgm',w:'kb',x:1,inc:4,av:['espalda'],q:'Es bisagra, no sentadilla. La cadera la lanza; los brazos solo guían.'},
  {id:'sw1',n:'Single-Arm Kettlebell Swing',pt:'kb',e:'xgm',w:'kb',x:1,inc:4,av:['espalda'],q:'No dejes que el torso gire. Reps por lado.'},
  {id:'kcp',n:'Kettlebell Clean & Press',pt:'kb',e:'xgm',w:'kb',x:1,inc:4,av:['hombro'],q:'Recíbela suave en el antebrazo, aprieta el glúteo y presiona. Reps por lado.'},
  {id:'ksn',n:'Kettlebell Snatch',pt:'kb',e:'xgm',w:'kb',x:1,inc:4,av:['hombro','espalda'],q:'Súbela cerca del cuerpo y mete la mano antes de que caiga. Reps por lado.'},
  {id:'kcl',n:'Double Kettlebell Clean',pt:'kb',e:'xgm',w:'kb',x:1,inc:4,av:['espalda'],q:'Codos pegados y muñecas rectas al recibir. Anota el peso de cada una.'},
  // Saltos y lanzamientos
  {id:'cajs',n:'Box Jump',pt:'jump',e:'xg',w:'pc',x:1,inc:0,av:['rodilla'],q:'Aterriza suave y completo. Baja caminando, no saltando.'},
  {id:'long',n:'Broad Jump',pt:'jump',e:'xgmc',w:'pc',x:1,inc:0,av:['rodilla'],q:'Brazos atrás y afuera. Sostén el aterrizaje dos segundos.'},
  {id:'cmj',n:'Vertical Jump',pt:'jump',e:'xgmc',w:'pc',x:1,inc:0,av:['rodilla'],q:'Cada salto al máximo, con pausa entre reps.'},
  {id:'lats',n:'Lateral Bound',pt:'jump',e:'xgmc',w:'pc',x:1,inc:0,av:['rodilla'],q:'De un pie al otro. Frena con la cadera, no con la rodilla. Reps por lado.'},
  {id:'mbr',n:'Rotational Med Ball Throw',pt:'throw',e:'xg',w:'bal',x:1,inc:1,av:['espalda'],q:'La cadera gira primero y el brazo llega al final. Reps por lado.'},
  {id:'mbo',n:'Overhead Med Ball Throw',pt:'throw',e:'xg',w:'bal',x:1,inc:1,av:['hombro'],q:'Paso al frente, pecho por delante y latigazo desde el core.'},
  {id:'mbb',n:'Backward Overhead Med Ball Toss',pt:'throw',e:'xg',w:'bal',x:1,inc:1,av:['espalda'],q:'Carga la cadera y extiende todo de golpe. Busca distancia.'},
  {id:'mbs',n:'Med Ball Slam',pt:'throw',e:'xg',w:'bal',x:1,inc:1,av:[],q:'Estírate arriba y azota con el abdomen, no solo con los brazos.'},
  {id:'plyo',n:'Plyo Push-Up',pt:'throw',e:'mc',w:'pc',x:1,inc:0,av:['hombro'],q:'Despega las manos del piso. Corta la serie cuando pierdas altura.'},
  // Sentadilla
  {id:'sent',n:'Back Squat',pt:'sq',e:'xg',w:'bar',inc:5,av:['espalda','rodilla'],q:'Toma aire y aprieta el abdomen antes de bajar. Rodillas en línea con los pies.'},
  {id:'fron',n:'Front Squat',pt:'sq',e:'xg',w:'bar',inc:2.5,av:['rodilla'],q:'Codos altos y torso vertical. Si se caen los codos, ahí termina la serie.'},
  {id:'kbf',n:'Double Kettlebell Front Squat',pt:'sq',e:'xgm',w:'kb',inc:4,av:['rodilla'],q:'Kettlebells en el pecho, costillas abajo. Anota el peso de cada una.'},
  {id:'goblet',n:'Goblet Squat',pt:'sq',e:'xgm',w:'kb',inc:4,av:[],q:'Peso pegado al pecho, torso alto y codos entre las rodillas.'},
  {id:'prensa',n:'Leg Press',pt:'sq',e:'xg',w:'maq',inc:10,av:['rodilla'],q:'Baja hasta donde la cadera no se despegue del respaldo.'},
  {id:'cajon',n:'Box Squat',pt:'sq',e:'xgmc',w:'pc',inc:2,av:[],q:'Lleva la cadera atrás, toca el cajón sin soltarte y sube.'},
  {id:'pausa',n:'Pause Squat',pt:'sq',e:'mc',w:'pc',inc:2,av:['rodilla'],q:'Tres segundos abajo, sin rebotar.'},
  // Bisagra
  {id:'pm',n:'Deadlift',pt:'hinge',e:'xg',w:'bar',inc:5,av:['espalda'],q:'Quita la holgura de la barra antes de jalar. Empuja el piso.'},
  {id:'rdl',n:'Romanian Deadlift',pt:'hinge',e:'xg',w:'bar',inc:5,av:['espalda'],q:'Cadera atrás y barra pegada a las piernas. Para cuando sientas el estiramiento atrás.'},
  {id:'trap',n:'Trap Bar Deadlift',pt:'hinge',e:'xg',w:'bar',inc:5,av:['espalda'],q:'Empuja con las piernas y acelera hasta arriba. Si no hay barra hexagonal, usa la convencional.'},
  {id:'ht',n:'Barbell Hip Thrust',pt:'hinge',e:'xg',w:'bar',inc:5,av:[],q:'Barbilla abajo y costillas cerradas. Aprieta un segundo arriba.'},
  {id:'rdl1',n:'Single-Leg Romanian Deadlift',pt:'hinge',e:'xgmc',w:'kb',inc:4,av:[],q:'Cadera cuadrada al piso, rodilla de apoyo suave. Reps por lado.'},
  {id:'rdlm',n:'Dumbbell Romanian Deadlift',pt:'hinge',e:'xgm',w:'db',inc:2,av:['espalda'],q:'Mancuernas cerca de las piernas, espalda larga.'},
  {id:'puente',n:'Single-Leg Glute Bridge',pt:'hinge',e:'mc',w:'pc',inc:2,av:[],q:'Empuja con el talón y mantén la cadera nivelada.'},
  // Una pierna
  {id:'bulg',n:'Bulgarian Split Squat',pt:'lunge',e:'xgmc',w:'db',inc:2,av:['rodilla'],q:'Casi todo el peso va en la pierna de adelante. Reps por lado.'},
  {id:'desp',n:'Reverse Lunge',pt:'lunge',e:'xgmc',w:'kb',inc:4,av:[],q:'Paso largo atrás y sube empujando con el talón de adelante. Reps por lado.'},
  {id:'walk',n:'Kettlebell Walking Lunge',pt:'lunge',e:'xgm',w:'kb',inc:4,av:['rodilla'],q:'Pasos firmes, sin perder el torso. Reps por lado.'},
  {id:'step',n:'Step-Up',pt:'lunge',e:'xgmc',w:'kb',inc:4,av:['rodilla'],q:'No te impulses con la pierna de abajo. Reps por lado.'},
  {id:'coss',n:'Cossack Squat',pt:'lunge',e:'xgmc',w:'kb',inc:4,av:['rodilla'],q:'Baja a un lado con el talón pegado. Reps por lado.'},
  {id:'nord',n:'Nordic Curl',pt:'curl',e:'xgmc',w:'pc',inc:0,av:[],q:'Baja lo más lento que puedas y ayúdate con las manos al subir. Protege tus femorales para correr.'},
  {id:'femac',n:'Machine Leg Curl',pt:'curl',e:'xg',w:'maq',inc:2.5,av:[],q:'Baja en 3 segundos, sin levantar la cadera.'},
  {id:'femto',n:'Sliding Leg Curl',pt:'curl',e:'xgmc',w:'pc',inc:0,av:[],q:'Talones sobre una toalla o discos, cadera arriba todo el tiempo.'},
  {id:'pant1',n:'Single-Leg Calf Raise',pt:'calf',e:'xgmc',w:'kb',inc:4,av:[],q:'En un escalón, con todo el recorrido. Reps por lado.'},
  {id:'pant',n:'Machine Calf Raise',pt:'calf',e:'xg',w:'maq',inc:5,av:[],q:'Un segundo de pausa abajo y otro arriba.'},
  // Empuje
  {id:'banca',n:'Bench Press',pt:'hpush',e:'xg',w:'bar',inc:2.5,av:['hombro'],q:'Escápulas juntas y pies firmes. Baja controlado a la parte media del pecho.'},
  {id:'incm',n:'Incline Dumbbell Press',pt:'hpush',e:'xgm',w:'db',inc:2,av:[],q:'Banco a 30°. Codos a unos 45° del torso.'},
  {id:'planm',n:'Dumbbell Bench Press',pt:'hpush',e:'xgm',w:'db',inc:2,av:[],q:'Baja hasta sentir estiramiento, sin perder las escápulas.'},
  {id:'fond',n:'Dip',pt:'hpush',e:'xg',w:'pc',inc:2.5,av:['hombro'],q:'Hombros lejos de las orejas. Baja hasta donde lo controles.'},
  {id:'pmaq',n:'Machine Chest Press',pt:'hpush',e:'g',w:'maq',inc:5,av:[],q:'Asiento a la altura para que las manos queden a medio pecho.'},
  {id:'laga',n:'Feet-Elevated Push-Up',pt:'hpush',e:'xmc',w:'pc',inc:2,av:[],q:'Cuerpo en una línea. Si llegas al tope de reps, agrega mochila o chaleco.'},
  {id:'lagp',n:'Pause Push-Up',pt:'hpush',e:'c',w:'pc',inc:2,av:[],q:'Dos segundos cerca del piso, sin apoyar.'},
  {id:'mil',n:'Strict Press',pt:'vpush',e:'xg',w:'bar',inc:2.5,av:['hombro','espalda'],q:'Glúteos y abdomen apretados. La cabeza pasa al frente al subir.'},
  {id:'pp',n:'Push Press',pt:'vpush',e:'xg',w:'bar',inc:2.5,av:['hombro'],q:'Baja corto y vertical; las piernas lanzan la barra y los brazos terminan.'},
  {id:'kbp',n:'Single-Arm Kettlebell Press',pt:'vpush',e:'xgm',w:'kb',inc:4,av:['hombro'],q:'Aprieta el puño libre y el glúteo. Reps por lado.'},
  {id:'land',n:'Landmine Press',pt:'vpush',e:'xg',w:'maq',inc:2.5,av:[],q:'Empuja al frente y arriba; deja que la escápula acompañe. Reps por lado.'},
  {id:'phm',n:'Dumbbell Shoulder Press',pt:'vpush',e:'gm',w:'db',inc:2,av:['hombro'],q:'Codos un poco al frente del cuerpo.'},
  {id:'pike',n:'Pike Push-Up',pt:'vpush',e:'mc',w:'pc',inc:2,av:['hombro'],q:'Cadera alta, la cabeza baja por delante de las manos.'},
  // Tirón
  {id:'dom',n:'Pull-Up',pt:'vpull',e:'xg',w:'pc',inc:2.5,av:[],q:'Estrictas, sin balanceo. Empieza bajando los hombros.'},
  {id:'chin',n:'Chin-Up',pt:'vpull',e:'xg',w:'pc',inc:2.5,av:[],q:'Palmas hacia ti y pecho a la barra. Si pasas del tope, agrega lastre.'},
  {id:'jal',n:'Lat Pulldown',pt:'vpull',e:'xg',w:'maq',inc:5,av:[],q:'Lleva los codos hacia los bolsillos.'},
  {id:'domc',n:'Doorway or Park Pull-Up',pt:'vpull',e:'mc',w:'pc',inc:2.5,av:[],q:'Si no completas las reps, usa banda o baja lento en 5 segundos.'},
  {id:'remb',n:'Barbell Row',pt:'hpull',e:'xg',w:'bar',inc:2.5,av:['espalda'],q:'Torso fijo; jala hacia el ombligo.'},
  {id:'rem1',n:'Single-Arm Row',pt:'hpull',e:'xgm',w:'kb',inc:4,av:[],q:'Con kettlebell o mancuerna. Jala hacia la cadera, sin girar el torso. Reps por lado.'},
  {id:'remin',n:'Inverted Row',pt:'hpull',e:'xgc',w:'pc',inc:2,av:[],q:'Cuerpo recto como tabla, pecho a las manos.'},
  {id:'reneg',n:'Renegade Row',pt:'hpull',e:'xgm',w:'kb',inc:4,av:[],q:'En plancha, pies abiertos y cadera quieta. Reps por lado.'},
  {id:'remp',n:'Seated Cable Row',pt:'hpull',e:'xg',w:'maq',inc:5,av:[],q:'Pausa de un segundo con las escápulas juntas.'},
  {id:'remmo',n:'Backpack Row',pt:'hpull',e:'c',w:'db',inc:2,av:[],q:'Carga la mochila con libros y apóyate en una silla.'},
  // Hombro sano y accesorios
  {id:'face',n:'Face Pull',pt:'rear',e:'xg',w:'maq',inc:2.5,av:[],q:'Con polea o banda. Jala hacia la frente y abre las manos al final.'},
  {id:'rext',n:'Band External Rotation',pt:'rear',e:'xgmc',w:'pc',inc:0,av:[],q:'Codo pegado al costado, sin prisa. Reps por lado.'},
  {id:'halo',n:'Kettlebell Halo',pt:'rear',e:'xgm',w:'kb',inc:2,av:[],q:'Dale la vuelta a la cabeza con peso ligero, costillas abajo.'},
  {id:'ytw',n:'Prone Y-T-W',pt:'rear',e:'mc',w:'pc',inc:0,av:[],q:'Boca abajo, pulgares al techo.'},
  {id:'latm',n:'Lateral Raise',pt:'side',e:'xgm',w:'db',inc:1,av:[],q:'Sube hasta la altura del hombro, sin impulso.'},
  {id:'latc',n:'Water Bottle Lateral Raise',pt:'side',e:'c',w:'db',inc:.5,av:[],q:'Baja en 3 segundos para que rinda más.'},
  {id:'curlb',n:'Barbell Curl',pt:'bi',e:'xg',w:'maq',inc:2.5,av:[],q:'Codos fijos a los costados.'},
  {id:'mart',n:'Hammer Curl',pt:'bi',e:'xgm',w:'db',inc:1,av:[],q:'Palmas de frente una a otra.'},
  {id:'curlm',n:'Backpack Curl',pt:'bi',e:'c',w:'db',inc:1,av:[],q:'Agarra la mochila por el asa y baja lento.'},
  {id:'trip',n:'Triceps Pushdown',pt:'tri',e:'xg',w:'maq',inc:2.5,av:[],q:'En polea o con banda. Codos pegados; extiende completo.'},
  {id:'lagc',n:'Close-Grip Push-Up',pt:'tri',e:'xgmc',w:'pc',inc:2,av:[],q:'Manos al ancho de los hombros, codos pegados.'},
  // Core: no dejarse extender, rotar o resistir la rotación, flexionar, cargar
  {id:'rueda',n:'Ab Wheel Rollout',pt:'cant',e:'xgm',w:'pc',inc:0,av:['espalda','hombro'],q:'Costillas abajo. Llega solo hasta donde no se arquee la espalda.'},
  {id:'arra',n:'Kettlebell Plank Drag',pt:'cant',e:'xgm',w:'kb',inc:4,av:[],q:'Pasa la kettlebell de lado a lado sin mover la cadera. Reps por lado.'},
  {id:'holl',n:'Hollow Hold',pt:'cant',e:'xgmc',w:'seg',inc:0,av:['espalda'],q:'Espalda baja pegada al piso. Si se despega, sube las piernas.'},
  {id:'dead',n:'Dead Bug',pt:'cant',e:'xgmc',w:'pc',inc:0,av:[],q:'Lento, soltando el aire al extender. Reps por lado.'},
  {id:'tgu',n:'Turkish Get-Up',pt:'crot',e:'xgm',w:'kb',inc:4,av:['hombro'],q:'Mirada en la kettlebell y una posición a la vez. Reps por lado.'},
  {id:'lrot',n:'Landmine Rotation',pt:'crot',e:'xg',w:'maq',inc:2.5,av:['espalda'],q:'Brazos largos; gira desde la cadera y los pies. Reps por lado.'},
  {id:'pall',n:'Pallof Press',pt:'crot',e:'xg',w:'maq',inc:2.5,av:[],q:'Polea o banda a la altura del pecho. No dejes que te gire. Reps por lado.'},
  {id:'wind',n:'Kettlebell Windmill',pt:'crot',e:'xgm',w:'kb',inc:4,av:['hombro','espalda'],q:'Cadera hacia el lado de la kettlebell, brazo vertical. Reps por lado.'},
  {id:'plan',n:'Side Plank',pt:'crot',e:'xgmc',w:'seg',inc:0,av:[],q:'Cadera alta. Anota segundos por lado.'},
  {id:'t2b',n:'Toes-to-Bar',pt:'cflex',e:'xg',w:'pc',inc:0,av:['espalda','hombro'],q:'Estrictos y controlados. Si no llegas, sube rodillas al pecho.'},
  {id:'colg',n:'Hanging Knee Raise',pt:'cflex',e:'xg',w:'pc',inc:0,av:['hombro'],q:'Enrolla la pelvis; no solo subas las piernas.'},
  {id:'situ',n:'Weighted Sit-Up',pt:'cflex',e:'xgmc',w:'kb',inc:4,av:['espalda'],q:'Peso en el pecho o brazos arriba. Baja vértebra por vértebra.'},
  {id:'vup',n:'V-Up',pt:'cflex',e:'mc',w:'pc',inc:0,av:['espalda'],q:'Manos y pies se juntan arriba. Sin impulso.'},
  // Acarreos
  {id:'farm',n:"Farmer's Carry",pt:'carry',e:'xgm',w:'kb',m:1,inc:4,av:[],q:'Pesado, alto y con pasos cortos. Anota el peso de cada mano.'},
  {id:'suit',n:'Suitcase Carry',pt:'carry',e:'xgm',w:'kb',m:1,inc:4,av:[],q:'No te inclines hacia el peso. Metros por lado.'},
  {id:'rack',n:'Front Rack Carry',pt:'carry',e:'xgm',w:'kb',m:1,inc:4,av:[],q:'Kettlebells en el pecho, costillas abajo. Anota el peso de cada una.'},
  {id:'ohc',n:'Overhead Carry',pt:'carry',e:'xgm',w:'kb',m:1,inc:4,av:['hombro'],q:'Brazo pegado a la oreja y abdomen firme. Metros por lado.'},
  {id:'sled',n:'Sled Push',pt:'carry',e:'x',w:'maq',m:1,inc:10,av:[],q:'Cuerpo inclinado y pasos potentes. Casi no deja dolor al día siguiente.'},
  {id:'oso',n:'Bear Crawl',pt:'carry',e:'xmc',w:'pc',m:1,inc:0,av:[],q:'Rodillas a cinco centímetros del piso, cadera quieta.'}
];
const AFIN = {oly:['oly','kb','jump','throw'],kb:['kb','oly'],jump:['jump','throw','kb'],throw:['throw','jump','kb'],cant:['cant','crot','cflex'],crot:['crot','cant','cflex'],cflex:['cflex','cant','crot'],carry:['carry','cant']};

// Etapas del ciclo, en semanas. La última de cada una es de descarga.
const ETAPAS = [
  {id:'h',n:'Hipertrofia',sem:5,d:'Más series y reps medias para sostener músculo y preparar tendones. Aquí se construye la base.'},
  {id:'f',n:'Fuerza máxima',sem:5,d:'Pocas reps con más peso y descansos largos. Menos accesorios para que recuperes bien.'},
  {id:'p',n:'Potencia',sem:4,d:'Pesos moderados movidos lo más rápido posible, saltos, lanzamientos y levantamientos. Si pierdes velocidad, termina la serie.'}
];
// Qué se hace según el papel del ejercicio y la etapa: [series, mín, máx, descanso s, reps en reserva]
const ROL_RX = {
  X:{h:[3,3,5,90,3],f:[4,2,3,120,3],p:[5,2,3,150,3]},      // explosivo
  M:{h:[4,6,10,150,2],f:[5,3,5,210,2],p:[4,2,4,180,3]},    // principal
  S:{h:[3,8,12,105,2],f:[3,5,8,135,2],p:[3,4,6,120,3]},    // secundario
  A:{h:[3,10,15,60,1],f:[2,8,12,60,2],p:[2,8,12,60,2]},    // accesorio
  K:{h:[3,8,12,60,2],f:[3,6,10,75,2],p:[3,6,8,75,2]},      // core
  C:{h:[3,30,40,75,2],f:[3,20,30,90,2],p:[3,20,30,90,3]},  // acarreo, en metros
  B:{h:[4,12,15,75,3],f:[4,8,10,90,3],p:[5,5,8,90,3]}      // balístico con kettlebell
};
const ROLN = {X:'Explosivo',M:'Fuerza',S:'Fuerza',A:'Accesorio',K:'Core',C:'Carry',B:'Kettlebell'};
// Sesiones: [patrón (o uno por etapa), papel, ejercicio preferido por etapa, prioridad si falta tiempo]
const SES = {
  A:{n:'Squat y tirón',l:[[['jump','oly','jump'],'X',['cajs','hps','long'],3],['sq','M',['fron','sent','sent'],1],['hpull','S',['rem1','remb','rem1'],2],['hinge','S',['rdl1','rdl1','rdl1'],6],['cant','K',['rueda','arra','rueda'],4],['carry','C',['farm','farm','sled'],5]]},
  B:{n:'Press y core',l:[['throw','X',['mbs','mbr','mbo'],3],['hpush','M',['incm','banca','banca'],1],['vpull','S',['dom','chin','dom'],2],['vpush','S',['kbp','mil','pp'],6],['crot','K',['pall','lrot','lrot'],4],['rear','A',['face','rext','face'],5]]},
  C:{n:'Clean y cadena posterior',l:[['oly','X',['hpc','pcl','pcl'],1],['hinge','M',['rdl','pm','trap'],2],['lunge','S',['bulg','desp','step'],4],['hpull','S',['remin','rem1','remin'],6],['cflex','K',['colg','t2b','t2b'],3],['curl','A',['nord','nord','nord'],5]]},
  D:{n:'Kettlebell y carries',l:[['kb','B',['sw2','sw1','ksn'],1],['vpush','M',['mil','mil','pp'],2],['lunge','S',['walk','bulg','coss'],5],['vpull','S',['chin','dom','chin'],4],['crot','K',['tgu','tgu','tgu'],3],['carry','C',['suit','rack','suit'],6]]},
  E:{n:'Torso y brazos',l:[['throw','X',['mbb','mbs','mbr'],5],['vpull','M',['dom','dom','dom'],1],['hpush','S',['planm','incm','fond'],2],['hpull','S',['rem1','reneg','remb'],3],['cant','K',['holl','rueda','arra'],4],['side','A',['latm','latm','latm'],8],['bi','A',['curlb','mart','curlb'],6],['tri','A',['trip','lagc','trip'],7]]},
  F:{n:'Saltos, lanzamientos y core',l:[['jump','X',['long','cajs','lats'],1],['throw','X',['mbr','mbo','mbb'],2],['kb','B',['kcp','kcl','kcp'],3],['lunge','S',['coss','step','desp'],5],['cant','K',['arra','holl','arra'],4],['cflex','K',['situ','colg','colg'],6],['carry','C',['ohc','suit','rack'],7]]},
  U:{n:'Cuerpo completo 1',l:[['jump','X',['cajs','long','cajs'],5],['sq','M',['fron','sent','sent'],1],['hpush','S',['incm','banca','banca'],2],['hpull','S',['rem1','remb','rem1'],3],['crot','K',['tgu','lrot','lrot'],4],['carry','C',['farm','suit','farm'],6]]},
  V:{n:'Cuerpo completo 2',l:[['oly','X',['hpc','pcl','pcl'],1],['hinge','M',['rdl','pm','trap'],2],['vpush','S',['kbp','mil','pp'],4],['vpull','S',['dom','chin','dom'],3],['cflex','K',['colg','t2b','t2b'],5],['kb','B',['sw2','sw1','ksn'],6]]}
};
SES.Z = {n:'Rutina del entrenador',l:[]}; // la escribe tu entrenador; ver entrenador.js
const SPLIT = {2:['U','V'],3:['A','B','C'],4:['A','B','C','D'],5:['A','B','C','D','E'],6:['A','B','C','D','E','F']};
const CALENT = {
  x:['3 minutos de remo, bici o cuerda, subiendo el ritmo','10 hip circles y 10 T-spine rotations por lado','10 kettlebell swings ligeros o hip hinges con palo','15 band pull-aparts y 10 band external rotations por lado','2 series de 3 saltos suaves'],
  c:['3 minutos de marcha rápida o jumping jacks','10 hip circles y 10 T-spine rotations por lado','10 air squats y 10 hip hinges lentos','10 incline push-ups','2 series de 3 saltos suaves']
};

// ---- Cardio. met: gasto aproximado · z: para qué tipos sirve · km: se puede anotar distancia
const MODOS = [
  {id:'cam',n:'Caminar',met:4.5,z:['z2'],km:1,av:[]},
  {id:'inc',n:'Caminadora inclinada',met:6.5,z:['z2','tem'],km:1,av:[]},
  {id:'cor',n:'Correr',met:9.5,z:['z2','tem','int','spr'],km:1,av:['rodilla']},
  {id:'bic',n:'Bici estacionaria',met:7,z:['z2','tem','int','spr'],km:1,av:[]},
  {id:'air',n:'Bici de aire',l:'Bici de aire (Assault, Echo)',met:9,z:['z2','int','spr'],av:[]},
  {id:'rem',n:'Remo',met:7.5,z:['z2','tem','int','spr'],km:1,av:['espalda']},
  {id:'ski',n:'SkiErg',met:7.5,z:['z2','tem','int','spr'],km:1,av:['hombro']},
  {id:'cue',n:'Saltar la cuerda',met:10,z:['int'],av:['rodilla']},
  {id:'esc',n:'Escaladora',met:8.5,z:['z2','tem','int'],av:['rodilla']},
  {id:'eli',n:'Elíptica',met:5.5,z:['z2','tem','int'],av:[]},
  {id:'sen',n:'Senderismo',met:6,z:['z2'],km:1,av:['rodilla']},
  {id:'nad',n:'Nadar',met:7,z:['z2','tem','int'],km:1,av:['hombro']}
];
const TIPOS = {
  z2:{n:'Zona 2',suave:1,d:'Ritmo en el que puedes platicar en frases completas. Construye tu base aeróbica y casi no estorba a las pesas.'},
  tem:{n:'Ritmo sostenido',d:'Fuerte pero parejo: puedes decir unas pocas palabras. Todos los bloques deben salir igual.'},
  int:{n:'Intervalos',d:'Duro en cada repetición, a 8 o 9 de 10. La última debe salir igual que la primera.'},
  spr:{n:'Sprints cortos',d:'Todo lo que tengas por unos segundos, con descanso completo. Es potencia, no resistencia.'},
  cir:{n:'Circuito',d:'Movimiento continuo a 7 de 10. La técnica manda: baja el ritmo antes que la calidad.'}
};
const CARDIO_ET = {h:['z2','cir','z2','int','z2'],f:['z2','spr','z2','z2','cir'],p:['z2','spr','int','z2','cir']};
const CIRCUITOS = [
  {n:'Remo y kettlebell',e:'xg',min:12,av:['espalda'],l:['200 m de remo','12 kettlebell swings','8 goblet squats'],t:'Todas las rondas que puedas en 12 minutos'},
  {n:'Escalera de swings',e:'xgm',min:10,av:['espalda'],l:['Minuto impar: 15 kettlebell swings','Minuto par: 8 reverse lunges por lado'],t:'Cada minuto, durante 10 minutos'},
  {n:'Bici, balón y core',e:'xg',min:14,av:[],l:['12 calorías en bici de aire','10 med ball slams','10 plank shoulder taps por lado'],t:'Todas las rondas que puedas en 14 minutos'},
  {n:'Complejo con kettlebells',e:'xgm',min:12,av:['hombro','espalda'],l:['6 cleans','6 presses','6 front squats','30 m de front rack carry'],t:'Una ronda cada 2 minutos, 6 rondas'},
  {n:'Carries y step-ups',e:'xgm',min:12,av:['rodilla'],l:["40 m de farmer's carry",'10 step-ups por lado','20 m de bear crawl'],t:'Rondas a ritmo parejo por 12 minutos'},
  {n:'Sin equipo',e:'xgmc',min:12,av:[],l:['10 push-ups','15 air squats','20 m de bear crawl','30 s de marcha rápida en su lugar'],t:'Rondas a ritmo parejo por 12 minutos'}
];

// Video de TikTok que explica cada ejercicio: [cuenta, id, idioma si no es español]. Sin video aquí, la app abre la búsqueda de TikTok.
const VIDEOS = {
  hpc:['tori.vfit','7467262073773247775','en'], psn:['coach.ender','7282360129729695008'], sw2:['squatuniversity','7172939297124027694','en'], ksn:['lauren_kanski','7492097053129067822','en'], kcp:['markwildmantrainer','7482114534824627486','en'],
  cajs:['a_carrasscosa','7551264443846397206'], long:['steve_haggerty','7534782952509590839','en'], mbr:['boxingscience','7205342854279908613','en'], mbs:['sacrificetraining','7234643227142376746','en'],
  sent:['_medinatomyy','7341533611226696966'], fron:['lavikingaoficial','7304461362934140165'], kbf:['fptistrong','7213057793295650091','en'],
  pm:['manuelasalamanca','7494042884895739142'], rdl:['vicmonasterios','7613142545782082834'], rdlm:['klei.coach','7325867305655635206'], trap:['human_kinetics','7273896759305325867','en'], rdl1:['baumovment','7611601503232494870'],
  bulg:['coachandresbermudez','7547857494597504261'], desp:['yaeloviedofit','7374828028095991045'], coss:['squatuniversity','7173014180285386027','en'], femto:['burnbootcamp','7247234156197924138','en'],
  banca:['allabres94','7138094089190329606'], incm:['coachandresbermudez','7504445007751875845'], fond:['tomas_moli','7242473664115903750'], mil:['allabres94','7125527087728823557'], pp:['coachmalek','7357015714634681646','en'], land:['cuerpofuncional_','7377664661346323744'],
  dom:['hurricane_gh1','7358642667443604779','en'], chin:['soffit.hn','7147475908935404806'], remb:['obelius.fit','7345678367397645573'], rem1:['powerexplosive','7304963001986190624'], reneg:['brandonspfit','7244205272560946475','en'],
  face:['albertotuya','7456162862998768928'], latm:['albertotuya','7438002205593963808'],
  rueda:['pa.suarez','7362144103343181061'], arra:['kellynstone35','7200464175905213739','en'], holl:['coachjuanky','7452999796119342369'], tgu:['bustostraining','7457591163026050350','en'], lrot:['michaeljoos22','7482997926906694942','en'], pall:['martin_pleitel','7375173492939001094'],
  t2b:['crossfitespana','7382889495617621280'], colg:['piarobles_fit','7338461204815432966'],
  farm:['entrenar.hyrox','7503268998541217046'], suit:['squatuniversity','7492636150218165535','en'], rack:['blakesteller','7254316330776562986','en'], sled:['247represent','7318345880048848160','en']
};

// Equivalentes: porciones que aportan casi lo mismo. m: nutriente que manda y v: cuánto trae una porción (g).
// l: [alimento de FOODS o datos por 100 g, medida casera, gramos si la pieza manda]
const AJ = (n,k,p,c,f,g) => ({n,k,p,c,f,g:g||[]});
const EQUIV = [
  {n:'Cereales y tubérculos', s:'70 kcal, 15 g de carbohidratos', m:'c', v:15, l:[['tortilla','1 pieza',28],['arroz','1/3 taza'],['papa','1/2 taza'],['camote','1/3 taza'],['pasta','1/3 taza'],['avena','1/4 taza en seco'],['pan','1 rebanada',30],['tostada','2 piezas',20],
    [AJ('bolillo sin migajón',270,9,52,2,['gluten']),'1/2 pieza',30],[AJ('elote cocido',96,3.4,21,1.5),'1/2 taza'],[AJ('quinoa cocida',120,4.4,21.3,1.9),'1/3 taza'],[AJ('palomitas naturales',387,13,78,4.5),'2 1/2 tazas']]},
  {n:'Proteína magra', s:'30 a 50 kcal, 7 g de proteína', m:'p', v:7, l:[['pollo'],[AJ('pavo cocido',147,30,0,2)],['res'],['molida'],[AJ('lomo de cerdo cocido',143,26,0,3.5)],['atun'],['tilapia'],['camaron'],['claras','2 piezas'],[AJ('jamón de pechuga de pavo',104,17,4,1.7),'2 rebanadas'],['yogur','1/4 taza'],['cottage','1/4 taza'],['whey','1/3 de medida'],['pveg','1/3 de medida'],['soya','3 cucharadas']]},
  {n:'Proteína con grasa', s:'60 a 90 kcal, 7 g de proteína, 5 g de grasa', m:'p', v:7, l:[['huevo','1 pieza',50],['panela','1 rebanada'],['salmon'],['tofu'],[AJ('sardina en lata',208,24.6,0,11.5,['pescado'])],[AJ('queso Oaxaca',300,23,3,22,['lacteo'])],[AJ('muslo de pollo sin piel',190,25,0,9.5,['pollo'])]]},
  {n:'Leguminosas', s:'120 kcal, 20 g de carbohidratos, 8 g de proteína', m:'c', v:20, l:[['frijol','1/2 taza'],['lenteja','1/2 taza'],[AJ('garbanzos cocidos',164,8.9,27.4,2.6,['legumbre']),'1/2 taza'],[AJ('habas cocidas',110,7.6,19.7,.4,['legumbre']),'1/2 taza']]},
  {n:'Fruta', s:'60 kcal, 15 g de carbohidratos', m:'c', v:15, l:[['platano','1/2 pieza grande'],['manzana','1 chica'],['fresa','1 taza y 1/4'],['papaya','1 taza'],[AJ('naranja',47,.9,11.8,.1),'1 pieza'],[AJ('mandarina',53,.8,13.3,.3),'2 chicas'],[AJ('melón',34,.8,8.2,.2),'1 taza'],[AJ('sandía',30,.6,7.6,.2),'1 taza y 1/4'],[AJ('piña',50,.5,13.1,.1),'3/4 taza'],[AJ('mango',60,.8,15,.4),'1/2 pieza'],[AJ('pera',57,.4,15.2,.1),'1/2 pieza'],[AJ('uvas',69,.7,18,.2),'17 piezas'],[AJ('guayaba',68,2.6,14.3,1),'3 chicas']]},
  {n:'Grasas', s:'45 a 60 kcal, 5 g de grasa', m:'f', v:5, l:[['aceite','1 cucharadita'],['aguacate','1/3 de pieza chica'],['almendra','8 piezas'],['cacahuate','2 cucharaditas'],[AJ('nueces',654,15,14,65,['nuez']),'4 mitades'],[AJ('cacahuates',567,26,16,49,['nuez']),'10 piezas'],[AJ('mantequilla',717,.9,.1,81,['lacteo']),'1 cucharadita'],[AJ('queso crema',342,6,4,34,['lacteo']),'1 cucharada']]}
];
