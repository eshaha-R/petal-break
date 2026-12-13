export interface Theme {
  name: string
  emoji: string
  words: string[]
}

// Each theme has more words than a puzzle needs, so the same theme plays differently
// when it comes round again. Words are 3 to 8 letters to fit an 8x8 grid.
export const THEMES: Theme[] = [
  { name: 'In the garden', emoji: '🌷', words: ['TULIP', 'DAISY', 'ROSE', 'FERN', 'POPPY', 'LILAC', 'ORCHID', 'PEONY', 'LOTUS', 'IVY'] },
  { name: 'Bakery', emoji: '🥐', words: ['BREAD', 'SCONE', 'CAKE', 'MUFFIN', 'BAGEL', 'COOKIE', 'DONUT', 'TART', 'PRETZEL', 'BUN'] },
  { name: 'Tea party', emoji: '🫖', words: ['TEAPOT', 'CUP', 'SAUCER', 'KETTLE', 'SUGAR', 'LEMON', 'HONEY', 'SCONE', 'MILK', 'SPOON'] },
  { name: 'Weather', emoji: '⛅', words: ['RAIN', 'CLOUD', 'SUNNY', 'BREEZE', 'FROST', 'SNOW', 'MIST', 'THUNDER', 'STORM', 'RAINBOW'] },
  { name: 'Seaside', emoji: '🐚', words: ['WAVE', 'SHELL', 'CORAL', 'WHALE', 'OTTER', 'TIDE', 'SAND', 'PEARL', 'CRAB', 'KELP'] },
  { name: 'Night sky', emoji: '🌙', words: ['MOON', 'STAR', 'COMET', 'ORBIT', 'PLANET', 'NEBULA', 'GALAXY', 'LUNAR', 'SATURN', 'MARS'] },
  { name: 'Forest walk', emoji: '🌲', words: ['OAK', 'PINE', 'MOSS', 'ACORN', 'BIRCH', 'MAPLE', 'CEDAR', 'FOX', 'OWL', 'DEER'] },
  { name: 'Cozy night in', emoji: '🕯️', words: ['BLANKET', 'QUILT', 'CANDLE', 'SOCKS', 'COCOA', 'PILLOW', 'SLIPPER', 'FIRE', 'BOOK', 'NAP'] },
  { name: 'Fruit bowl', emoji: '🍑', words: ['APPLE', 'PEACH', 'MANGO', 'GRAPE', 'LEMON', 'CHERRY', 'MELON', 'BERRY', 'PLUM', 'KIWI', 'FIG'] },
  { name: 'Music room', emoji: '🎹', words: ['PIANO', 'FLUTE', 'HARP', 'DRUM', 'CELLO', 'VIOLIN', 'SONG', 'CHORD', 'TEMPO', 'BANJO'] },
  { name: 'Craft corner', emoji: '🧶', words: ['YARN', 'KNIT', 'PAINT', 'BRUSH', 'CLAY', 'BEAD', 'THREAD', 'NEEDLE', 'GLUE', 'PAPER'] },
  { name: 'Pet shop', emoji: '🐰', words: ['KITTEN', 'PUPPY', 'BUNNY', 'HAMSTER', 'PARROT', 'GOLDFISH', 'TURTLE', 'FERRET', 'PONY', 'MOUSE'] },
  { name: 'Picnic', emoji: '🧺', words: ['BASKET', 'BLANKET', 'LEMONADE', 'SANDWICH', 'BERRIES', 'GRASS', 'SUNHAT', 'NAPKIN', 'PEAR', 'ANTS'] },
  { name: 'Rainy day', emoji: '☔', words: ['PUDDLE', 'BOOTS', 'UMBRELLA', 'RAINCOAT', 'DRIZZLE', 'SPLASH', 'CLOUD', 'TEA', 'WINDOW', 'CUSHION'] },
]
