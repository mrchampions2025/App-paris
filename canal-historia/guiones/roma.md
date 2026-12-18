# ¿Cómo cayó Roma?

Guion completo, unas 2.400 palabras, entre 18 y 20 minutos de locución.
Cada escena tiene un bloque `mapa` (instrucciones para el generador de mapas) y debajo el texto que se lee en voz alta.

Reglas de estilo del canal:
- Frases cortas. Una idea por frase. Así se entiende y se dobla bien a otros idiomas.
- Siempre en orden cronológico. El mapa manda: cada frase se refiere a algo que se ve.
- Cifras dudosas: se dice "unos", "quizá" o se da un rango. Lo discutido se explica en la descripción.

```proyecto
{
  "titulo": "¿Cómo cayó Roma?",
  "region": [-14, 16, 64, 60],
  "palabras_por_segundo": 2.1,
  "nombres": {
    "Roman Empire": "Imperio romano",
    "Western Roman Empire": "Imperio romano de Occidente",
    "Eastern Roman Empire": "Imperio romano de Oriente",
    "Parthian Empire": "Imperio parto",
    "Sasanian Empire": "Imperio sasánida",
    "Gallic Empire": "Imperio galo",
    "Palmyrene Empire": "Imperio de Palmira",
    "Gothia": "Godos",
    "Huns": "Hunos",
    "Hunnic Empire": "Imperio huno",
    "Vandals": "Vándalos",
    "Vandal Kingdom": "Reino vándalo",
    "Visigothic Kingdom": "Reino visigodo",
    "Ostrogoths": "Ostrogodos",
    "Kingdom of the Suebi": "Reino suevo",
    "Burgundian Kingdom": "Reino burgundio",
    "Kingdom of Soissons": "Reino de Soissons",
    "Salian Franks": "Francos",
    "Ripuarian Franks": "Francos ripuarios",
    "Kingdom of Armenia": "Armenia",
    "Lakhmid Kingdom": "Lájmidas"
  },
  "colores": {
    "Roman Empire": "#b3262e",
    "Western Roman Empire": "#b3262e",
    "Eastern Roman Empire": "#7b3fa0",
    "Parthian Empire": "#d39a2c",
    "Sasanian Empire": "#d39a2c",
    "Gallic Empire": "#e0702f",
    "Palmyrene Empire": "#c9b02a",
    "Gothia": "#2f6db5",
    "Huns": "#5b6b2a",
    "Hunnic Empire": "#5b6b2a",
    "Vandals": "#1f8a8a",
    "Vandal Kingdom": "#1f8a8a",
    "Visigothic Kingdom": "#2f6db5",
    "Ostrogoths": "#5fa8d3",
    "Kingdom of the Suebi": "#8c6bb1",
    "Burgundian Kingdom": "#b07aa1",
    "Kingdom of Soissons": "#c0392b",
    "Salian Franks": "#3c8d3c",
    "Ripuarian Franks": "#3c8d3c"
  }
}
```

---

## Escena 01 · Gancho: el imperio en su apogeo

```mapa
{"año": 117, "vista": [21, 39, 66], "vista_final": [20, 40, 60], "resaltar": ["Roman Empire", "Parthian Empire"],
 "imagen": {"archivo": "trajano.png", "lado": "derecha"}}
```

Esto es el Imperio romano en el año 117. Va desde Escocia hasta el desierto de Arabia. Y desde el Rin hasta el Sáhara. Viven en él unos sesenta millones de personas. Quizá una cuarta parte de toda la humanidad.

## Escena 02 · Gancho: el final sin batalla

```mapa
{"año": 476, "año_mapa": 475, "vista": [12, 43, 16], "resaltar": ["Western Roman Empire", "Vandal Kingdom"],
 "puntos": [{"texto": "Rávena", "lon": 12.2, "lat": 44.42, "icono": "ciudad"}],
 "imagen": {"archivo": "romulo_augustulo.png", "lado": "izquierda"}}
```

Trescientos cincuenta años después, en el 476, un general germano llamado Odoacro depone a un emperador niño, Rómulo Augústulo. No hay una gran batalla final. Odoacro ni siquiera se proclama emperador. Envía las insignias imperiales a Constantinopla. Y el Imperio romano de Occidente deja de existir.

## Escena 03 · Gancho: la pregunta

```mapa
{"año": 476, "vista": [24, 40, 60], "resaltar": ["Eastern Roman Empire"],
 "puntos": [{"texto": "Constantinopla", "lon": 28.98, "lat": 41.01, "icono": "capital"}],
 "rotulo": "¿Cómo cayó Roma?"}
```

Pero aquí está lo extraño. La otra mitad del imperio, la oriental, sigue en pie. Y durará casi mil años más, hasta 1453. ¿Cómo se derrumba un imperio así? ¿Y por qué cayó solo una mitad? Vamos a verlo en el mapa, desde el principio.

## Escena 04 · Trajano

```mapa
{"año": 117, "vista": [24, 40, 50], "resaltar": ["Roman Empire"],
 "rotulo": "I. El apogeo",
 "flechas": [{"de": [21, 43.5], "a": [24, 46], "color": "#b3262e"}, {"de": [38, 37], "a": [45, 32], "color": "#b3262e"}],
 "etiquetas": [{"texto": "Dacia", "lon": 24.5, "lat": 46.2}, {"texto": "Mesopotamia", "lon": 44, "lat": 33.5}]}
```

Empecemos en el año 117. El emperador es Trajano. Hace unos años conquistó la Dacia, la actual Rumanía, rica en oro. Y acaba de llegar hasta Mesopotamia, casi hasta el golfo Pérsico. Roma nunca ha sido tan grande. Ocupa unos cinco millones de kilómetros cuadrados.

## Escena 05 · El Mediterráneo

```mapa
{"año": 117, "vista": [13, 38, 46], "resaltar": ["Roman Empire"],
 "flechas": [{"de": [29.9, 31.2], "a": [12.3, 41.7], "color": "#f2d27a", "curva": 0.25},
             {"de": [10.2, 36.9], "a": [12.3, 41.7], "color": "#f2d27a", "curva": -0.2},
             {"de": [-6.0, 37.4], "a": [12.3, 41.7], "color": "#f2d27a", "curva": 0.15}],
 "puntos": [{"texto": "Roma", "lon": 12.48, "lat": 41.9, "icono": "capital"},
            {"texto": "Alejandría", "lon": 29.92, "lat": 31.2, "icono": "ciudad"},
            {"texto": "Cartago", "lon": 10.32, "lat": 36.85, "icono": "ciudad"}]}
```

El centro de todo es el mar. Los romanos lo llaman Mare Nostrum, nuestro mar. Por él viajan el trigo de Egipto y del norte de África, el aceite de Hispania, el vino y los metales. Un barco de carga va de Alejandría a Roma en unas pocas semanas. Por tierra, una red de más de ochenta mil kilómetros de calzadas une las provincias.

## Escena 06 · La frontera

```mapa
{"año": 117, "vista": [16, 48, 34], "resaltar": ["Roman Empire", "Huns"],
 "etiquetas": [{"texto": "Rin", "lon": 7.2, "lat": 50.6}, {"texto": "Danubio", "lon": 17.5, "lat": 48.3},
               {"texto": "Germanos", "lon": 11, "lat": 52.5}, {"texto": "Sármatas", "lon": 30, "lat": 48.5}]}
```

Pero un imperio tan grande tiene una frontera enorme. Al norte, el Rin y el Danubio. Al otro lado viven pueblos que los romanos llaman bárbaros: germanos, godos, sármatas. Para vigilarlo todo, Roma tiene quizá entre trescientos y cuatrocientos mil soldados. Parecen muchos, pero se reparten a lo largo de miles de kilómetros.

## Escena 07 · Adriano se detiene

```mapa
{"año": 130, "vista": [20, 42, 66], "resaltar": ["Roman Empire", "Parthian Empire"],
 "puntos": [{"texto": "Muro de Adriano", "lon": -2.3, "lat": 55.0, "icono": "fortaleza"}],
 "imagen": {"archivo": "adriano.png", "lado": "izquierda"}}
```

Al este está el otro gran imperio de la época, el de los partos. El sucesor de Trajano, Adriano, entiende que Roma no puede con todo. Devuelve Mesopotamia. Y en Britania manda construir un muro de costa a costa. El mensaje es claro: Roma ya no quiere crecer. Quiere defender lo que tiene.

## Escena 08 · Las dos debilidades

```mapa
{"año": 180, "vista": [20, 41, 58], "resaltar": ["Roman Empire"],
 "rotulo": "Dos debilidades"}
```

Bajo tanta grandeza hay dos debilidades. La primera: no existe una regla clara para elegir emperador. En la práctica, manda quien tiene el apoyo del ejército. La segunda: defender esta frontera cuesta muchísimo dinero. Mientras haya paz y dinero, todo funciona. Pero en el año 165 llega una epidemia, la peste antonina. Muere una parte de la población que los historiadores todavía discuten. Y la paz empieza a resquebrajarse.

## Escena 09 · Empieza el caos

```mapa
{"año": 235, "vista": [10, 48, 24], "resaltar": ["Roman Empire"],
 "rotulo": "II. La crisis del siglo III",
 "puntos": [{"texto": "Moguntiacum, 235", "lon": 8.27, "lat": 50.0, "icono": "batalla"}]}
```

En el año 235, sus propios soldados asesinan al emperador Alejandro Severo, junto al Rin. Empieza medio siglo de caos. En unos cincuenta años, Roma tiene más de veinte emperadores. Casi todos mueren asesinados o en batalla.

## Escena 10 · Los sasánidas

```mapa
{"año": 250, "vista": [44, 35, 32], "resaltar": ["Sasanian Empire", "Roman Empire"],
 "flechas": [{"de": [44.6, 33.1], "a": [38.5, 36.0], "color": "#d39a2c"}],
 "puntos": [{"texto": "Ctesifonte", "lon": 44.58, "lat": 33.09, "icono": "capital"}]}
```

Al mismo tiempo, en el este nace un enemigo más peligroso. En el año 224 una nueva dinastía persa, los sasánidas, derroca a los partos. Los sasánidas quieren recuperar las tierras del antiguo imperio persa. Y atacan las provincias romanas de Siria y Mesopotamia.

## Escena 11 · Un emperador prisionero

```mapa
{"año": 260, "vista": [39, 37, 16], "resaltar": ["Sasanian Empire", "Roman Empire"],
 "puntos": [{"texto": "Edesa, 260", "lon": 38.79, "lat": 37.16, "icono": "batalla"}],
 "imagen": {"archivo": "valeriano_sapor.png", "lado": "derecha"}}
```

En el año 260 ocurre algo nunca visto. Cerca de Edesa, el rey persa Sapor primero captura al emperador Valeriano. Es la primera vez que un emperador romano cae prisionero del enemigo. Valeriano morirá en cautividad.

## Escena 12 · El imperio se rompe en tres

```mapa
{"año": 265, "vista": [18, 41, 62], "resaltar": ["Gallic Empire", "Palmyrene Empire", "Roman Empire", "Sasanian Empire"]}
```

Y entonces el imperio se rompe en tres. En el oeste, un general crea su propio estado, el Imperio galo, con la Galia, Britania y durante unos años Hispania. En el este, la ciudad caravanera de Palmira toma el control de las provincias orientales. Pocos años después, su reina, Zenobia, llegará a conquistar Egipto. A Roma solo le queda el centro.

## Escena 13 · Monedas sin plata

```mapa
{"año": 265, "vista": [16, 42, 30], "resaltar": ["Roman Empire"],
 "rotulo": "Monedas sin plata"}
```

Para pagar a los soldados, los emperadores fabrican monedas con cada vez menos plata. Hacia el año 270, una moneda de plata apenas tiene un pequeño porcentaje de plata. Los precios se disparan. Y por si fuera poco, otra epidemia, la peste de Cipriano, recorre el imperio.

## Escena 14 · Aureliano

```mapa
{"año": 280, "vista": [18, 41, 62], "resaltar": ["Roman Empire"],
 "flechas": [{"de": [14, 44], "a": [3, 47.5], "color": "#b3262e"}, {"de": [22, 42], "a": [37.5, 34.6], "color": "#b3262e", "curva": 0.15}],
 "puntos": [{"texto": "Roma", "lon": 12.48, "lat": 41.9, "icono": "fortaleza"},
            {"texto": "Palmira", "lon": 38.27, "lat": 34.55, "icono": "batalla"}],
 "imagen": {"archivo": "aureliano.png", "lado": "izquierda"}}
```

Entonces llega Aureliano. Entre el año 270 y el 275 derrota a Palmira y recupera la Galia. El imperio vuelve a estar unido. Pero hay un detalle que lo dice todo. Aureliano rodea la propia Roma con una muralla nueva. La capital del mundo vuelve a necesitar murallas.

## Escena 15 · Diocleciano y la tetrarquía

```mapa
{"año": 300, "vista": [18, 45, 36], "resaltar": ["Roman Empire"],
 "rotulo": "III. Un imperio más caro",
 "puntos": [{"texto": "Nicomedia", "lon": 29.92, "lat": 40.77, "icono": "capital"},
            {"texto": "Sirmio", "lon": 19.61, "lat": 44.97, "icono": "capital"},
            {"texto": "Mediolanum", "lon": 9.19, "lat": 45.46, "icono": "capital"},
            {"texto": "Augusta Treverorum", "lon": 6.64, "lat": 49.75, "icono": "capital"}],
 "imagen": {"archivo": "diocleciano.png", "lado": "derecha"}}
```

En el año 284 llega al poder Diocleciano. Su idea es sencilla: un imperio tan grande no lo puede gobernar un solo hombre. Lo reparte entre cuatro gobernantes, dos principales y dos ayudantes. Es la tetrarquía. Además aumenta el ejército, divide las provincias y crea muchos más funcionarios. El imperio se salva. Pero se vuelve mucho más caro. Y los impuestos suben.

## Escena 16 · Constantino

```mapa
{"año": 330, "vista": [12.5, 42, 8], "vista_final": [22, 41, 30], "resaltar": ["Roman Empire"],
 "puntos": [{"texto": "Puente Milvio, 312", "lon": 12.47, "lat": 41.93, "icono": "batalla"},
            {"texto": "Constantinopla, 330", "lon": 28.98, "lat": 41.01, "icono": "capital"}],
 "imagen": {"archivo": "constantino.png", "lado": "derecha"}}
```

Tras Diocleciano vuelven las guerras civiles. Las gana Constantino. En el 312 vence a su rival junto al puente Milvio, a las puertas de Roma. Al año siguiente se permite el cristianismo en todo el imperio. Y en el 330, Constantino inaugura una nueva capital junto al estrecho del Bósforo: Constantinopla.

## Escena 17 · El centro se mueve al este

```mapa
{"año": 330, "vista": [29, 41, 12], "resaltar": ["Roman Empire"],
 "puntos": [{"texto": "Constantinopla", "lon": 28.98, "lat": 41.01, "icono": "capital"}],
 "etiquetas": [{"texto": "Europa", "lon": 26.5, "lat": 42.6}, {"texto": "Asia", "lon": 31.5, "lat": 40.0}, {"texto": "Bósforo", "lon": 29.6, "lat": 41.5}]}
```

Fíjate dónde está Constantinopla. Entre Europa y Asia. Cerca de las dos fronteras peligrosas, el Danubio y Persia. Y rodeada de agua. El centro de gravedad del imperio se mueve hacia el este. Más tarde, eso lo cambiará todo.

## Escena 18 · Llegan los hunos

```mapa
{"año": 375, "vista": [36, 47, 40], "resaltar": ["Hunnic Empire", "Gothia", "Roman Empire"],
 "rotulo": "IV. Hunos y godos",
 "flechas": [{"de": [58, 48], "a": [38, 47.5], "color": "#5b6b2a"}, {"de": [38, 47.5], "a": [30, 46.5], "color": "#5b6b2a"}]}
```

Hacia el año 370 llega desde las estepas un pueblo de jinetes: los hunos. Todavía se discute de dónde venían exactamente. Lo que sí sabemos es lo que hicieron. Atacan a los godos que viven al norte del mar Negro.

## Escena 19 · Los godos cruzan el Danubio

```mapa
{"año": 376, "vista": [27, 44.5, 14], "resaltar": ["Gothia", "Roman Empire"],
 "flechas": [{"de": [28.5, 46.8], "a": [27.2, 43.6], "color": "#2f6db5"}],
 "etiquetas": [{"texto": "Danubio", "lon": 25.5, "lat": 43.9}]}
```

En el año 376, decenas de miles de godos huyen de los hunos y piden entrar en el imperio. El emperador de Oriente, Valente, acepta. Los necesita como soldados. Pero los funcionarios romanos los tratan mal y los dejan pasar hambre. Y los godos se rebelan.

## Escena 20 · Adrianópolis

```mapa
{"año": 378, "vista": [26.5, 42.2, 9], "resaltar": ["Roman Empire"],
 "puntos": [{"texto": "Adrianópolis, 378", "lon": 26.56, "lat": 41.68, "icono": "batalla"}],
 "imagen": {"archivo": "adrianopolis.png", "lado": "derecha"}}
```

El 9 de agosto del año 378, cerca de Adrianópolis, los godos aplastan al ejército romano. Muere el propio emperador Valente. Según un historiador de la época, cayeron dos tercios de su ejército.

## Escena 21 · Un pueblo dentro del imperio

```mapa
{"año": 382, "vista": [24, 44, 22], "resaltar": ["Roman Empire"],
 "etiquetas": [{"texto": "Godos federados", "lon": 25.0, "lat": 43.0}],
 "imagen": {"archivo": "teodosio.png", "lado": "izquierda"}}
```

Roma ya no puede expulsar a los godos. En el 382, el nuevo emperador, Teodosio, firma un acuerdo con ellos. Pueden vivir dentro del imperio, con sus propios jefes, a cambio de luchar para Roma. Por primera vez, un pueblo entero vive en tierra romana sin ser romano.

## Escena 22 · La división del 395

```mapa
{"año": 395, "vista": [20, 41, 60], "resaltar": ["Western Roman Empire", "Eastern Roman Empire"],
 "rotulo": "V. Dos imperios",
 "puntos": [{"texto": "Rávena", "lon": 12.2, "lat": 44.42, "icono": "capital"},
            {"texto": "Constantinopla", "lon": 28.98, "lat": 41.01, "icono": "capital"}]}
```

Teodosio es el último emperador que gobierna todo el imperio. Cuando muere, en el año 395, lo reparte entre sus dos hijos. Arcadio se queda con Oriente, con capital en Constantinopla. Honorio, que tiene diez años, se queda con Occidente. Los dos son débiles. En realidad mandan sus generales. Y esta división ya no se va a deshacer.

## Escena 23 · Dos mitades desiguales

```mapa
{"año": 395, "vista": [20, 40, 60], "resaltar": ["Western Roman Empire", "Eastern Roman Empire"],
 "etiquetas": [{"texto": "Egipto", "lon": 30.8, "lat": 27.5}, {"texto": "Siria", "lon": 37.5, "lat": 35.0},
               {"texto": "Asia Menor", "lon": 32.5, "lat": 39.0}, {"texto": "Rin", "lon": 7.2, "lat": 50.6},
               {"texto": "Danubio", "lon": 17.5, "lat": 48.3}]}
```

Y las dos mitades no son iguales. Oriente tiene las provincias más ricas y más pobladas: Egipto, Siria, Asia Menor. Occidente tiene la frontera más larga y expuesta, a lo largo del Rin y del alto Danubio. Y tiene menos dinero para defenderla.

## Escena 24 · Cruzan el Rin

```mapa
{"año": 407, "vista": [3, 46, 26], "resaltar": ["Western Roman Empire", "Vandals"],
 "rotulo": "VI. El derrumbe de Occidente",
 "flechas": [{"de": [8.4, 50.2], "a": [2.5, 47.5], "color": "#1f8a8a"}, {"de": [2.5, 47.5], "a": [-3.5, 41.0], "color": "#1f8a8a", "curva": 0.2}],
 "etiquetas": [{"texto": "Vándalos, alanos y suevos", "lon": 9.5, "lat": 51.8}]}
```

El último día del año 406, según la fecha tradicional, vándalos, alanos y suevos cruzan el Rin. La Galia queda abierta. En pocos años llegan hasta Hispania.

## Escena 25 · El saqueo del 410

```mapa
{"año": 410, "vista": [12, 44, 24], "resaltar": ["Western Roman Empire", "Eastern Roman Empire"],
 "flechas": [{"de": [20, 44.5], "a": [13.5, 45.8], "color": "#2f6db5"}, {"de": [13.5, 45.8], "a": [12.6, 42.1], "color": "#2f6db5", "curva": -0.3}],
 "puntos": [{"texto": "Roma, 410", "lon": 12.48, "lat": 41.9, "icono": "batalla"}],
 "imagen": {"archivo": "alarico.png", "lado": "derecha"}}
```

Mientras tanto, los visigodos de Alarico entran en Italia. En el año 410 saquean Roma. Es la primera vez en unos ochocientos años que un enemigo extranjero toma la ciudad. El golpe es enorme, sobre todo para la moral. Ese mismo año, Roma deja Britania a su suerte.

## Escena 26 · Los vándalos toman África

```mapa
{"año": 440, "vista": [4, 37, 24], "resaltar": ["Western Roman Empire", "Vandal Kingdom"],
 "flechas": [{"de": [-5.6, 36.0], "a": [10.2, 36.8], "color": "#1f8a8a", "curva": -0.15}],
 "puntos": [{"texto": "Cartago, 439", "lon": 10.32, "lat": 36.85, "icono": "batalla"}]}
```

Ahora llega el golpe más duro, aunque se habla mucho menos de él. En el año 429, los vándalos cruzan desde Hispania al norte de África. Y en el 439 toman Cartago. África era la provincia más rica de Occidente. De allí salían el trigo para Roma y buena parte de los impuestos.

## Escena 27 · La espiral

```mapa
{"año": 450, "vista": [6, 42, 36], "resaltar": ["Western Roman Empire"],
 "rotulo": "Menos tierras · menos impuestos · menos soldados"}
```

Aquí empieza una espiral. Menos provincias significan menos impuestos. Menos impuestos, menos soldados. Y menos soldados, más provincias perdidas. Occidente ya casi solo puede pagar a pueblos germanos para que luchen por él.

## Escena 28 · Atila

```mapa
{"año": 451, "vista": [12, 47, 36], "resaltar": ["Hunnic Empire", "Western Roman Empire"],
 "flechas": [{"de": [19, 47], "a": [4.6, 48.8], "color": "#5b6b2a", "curva": 0.1}, {"de": [16, 46.5], "a": [13.4, 45.6], "color": "#5b6b2a"}],
 "puntos": [{"texto": "Campos Cataláunicos, 451", "lon": 4.36, "lat": 48.96, "icono": "batalla"},
            {"texto": "Aquilea, 452", "lon": 13.37, "lat": 45.77, "icono": "batalla"}],
 "imagen": {"archivo": "atila.png", "lado": "derecha"}}
```

Y entonces aparece Atila. Bajo su mando, los hunos dominan desde el Rin hasta las estepas. En el año 451 invade la Galia. El general romano Aecio lo frena en los Campos Cataláunicos. ¿Con qué ejército? Con romanos, sí, pero sobre todo con visigodos y francos. Al año siguiente, Atila arrasa el norte de Italia. En el 453 muere. Y su imperio se deshace en pocos años.

## Escena 29 · Roma se hiere sola

```mapa
{"año": 455, "vista": [11, 39.5, 14], "resaltar": ["Western Roman Empire", "Vandal Kingdom"],
 "flechas": [{"de": [10.3, 37.1], "a": [12.3, 41.7], "color": "#1f8a8a", "curva": 0.2}],
 "puntos": [{"texto": "Roma, 455", "lon": 12.48, "lat": 41.9, "icono": "batalla"}]}
```

Pero Occidente no cae por los hunos. En buena parte, se hiere solo. En el 454, el emperador Valentiniano tercero mata con sus propias manos a Aecio, su mejor general. Meses después, hombres fieles a Aecio matan al emperador. Y en el año 455 los vándalos llegan por mar y saquean Roma durante dos semanas.

## Escena 30 · La última oportunidad

```mapa
{"año": 468, "vista": [19, 38.5, 28], "resaltar": ["Western Roman Empire", "Eastern Roman Empire", "Vandal Kingdom"],
 "flechas": [{"de": [28.9, 40.9], "a": [11.4, 37.2], "color": "#7b3fa0", "curva": 0.15}],
 "puntos": [{"texto": "Cabo Bon, 468", "lon": 11.04, "lat": 37.08, "icono": "batalla"}]}
```

Queda una última oportunidad. En el 468, Oriente y Occidente envían juntos una enorme flota para recuperar África. Cerca de Cartago, los vándalos la destruyen con brulotes, barcos cargados de fuego. Oriente pierde una fortuna. Occidente pierde su última esperanza.

## Escena 31 · El último emperador

```mapa
{"año": 476, "año_mapa": 475, "vista": [10, 43, 24], "resaltar": ["Western Roman Empire", "Visigothic Kingdom", "Vandal Kingdom", "Burgundian Kingdom"],
 "puntos": [{"texto": "Rávena, 476", "lon": 12.2, "lat": 44.42, "icono": "capital"}],
 "imagen": {"archivo": "romulo_augustulo.png", "lado": "izquierda"}}
```

Los últimos emperadores de Occidente son marionetas. En poco más de veinte años hay nueve. Los ponen y los quitan los generales bárbaros del ejército. En el 476, Odoacro depone al joven Rómulo Augústulo. Y, como vimos al principio, devuelve las insignias imperiales a Constantinopla. Occidente ya no necesita un emperador.

## Escena 32 · ¿Por qué resistió Oriente?

```mapa
{"año": 476, "vista": [32, 37, 30], "resaltar": ["Eastern Roman Empire", "Sasanian Empire"],
 "rotulo": "VII. ¿Por qué resistió Oriente?",
 "puntos": [{"texto": "Constantinopla", "lon": 28.98, "lat": 41.01, "icono": "fortaleza"}]}
```

¿Y por qué Oriente sí resistió? Primero, por dinero. Tenía las provincias más ricas. Podía pagar ejércitos, o pagar a los enemigos para que se fueran a otra parte. Muchas veces, hacia el oeste. Segundo, por su capital. Constantinopla tenía agua por tres lados. Y desde el año 413 la protegían las murallas de Teodosio, que por tierra no cayeron hasta 1453. Tercero, por su frontera. La frontera con Persia era más corta. Y Persia era un rival con el que se podía negociar.

## Escena 33 · Primera razón: la guerra civil

```mapa
{"año": 265, "vista": [18, 41, 62], "resaltar": ["Gallic Empire", "Palmyrene Empire", "Roman Empire"],
 "rotulo": "1 · Guerras civiles"}
```

Entonces, ¿por qué cayó Roma? Los historiadores llevan siglos discutiéndolo. En 1984, el historiador alemán Alexander Demandt reunió doscientas diez explicaciones distintas. Pero casi todas caben en tres. La primera, la guerra civil. Durante dos siglos, los ejércitos romanos lucharon una y otra vez entre ellos, en lugar de contra sus enemigos.

## Escena 34 · Segunda razón: el dinero

```mapa
{"año": 440, "vista": [8, 40, 40], "resaltar": ["Western Roman Empire", "Vandal Kingdom"],
 "rotulo": "2 · Dinero"}
```

La segunda, el dinero. Occidente era más pobre. Y fue perdiendo sus provincias más ricas: primero partes de la Galia y de Hispania, después África. Sin impuestos no hay ejército. Y sin ejército no hay imperio.

## Escena 35 · Tercera razón: la presión exterior

```mapa
{"año": 451, "vista": [24, 44, 62], "resaltar": ["Hunnic Empire", "Sasanian Empire", "Western Roman Empire", "Eastern Roman Empire"],
 "rotulo": "3 · Presión exterior"}
```

La tercera, la presión exterior. Persia en el este. Y en el norte, pueblos empujados por los hunos. Ninguna de estas causas, sola, habría bastado. Juntas, en Occidente, fueron mortales.

## Escena 36 · Cierre

```mapa
{"año": 480, "vista": [12, 45, 46], "vista_final": [18, 43, 62],
 "resaltar": ["Visigothic Kingdom", "Vandal Kingdom", "Ostrogoths", "Kingdom of the Suebi", "Burgundian Kingdom", "Salian Franks", "Kingdom of Soissons", "Eastern Roman Empire"]}
```

Algunos historiadores dicen que Roma no cayó, sino que se transformó. Y es verdad que de sus restos nacieron los reinos de los francos, los visigodos o los ostrogodos. Es decir, la Europa que conocemos. Otros responden que para la gente de la época sí fue una caída: las ciudades se vaciaron, el comercio se hundió y la vida se volvió más pobre. ¿Y la otra mitad? Constantinopla siguió siendo romana casi mil años más. Pero esa es otra historia.
