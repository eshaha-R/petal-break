export type GameId = 'fivePetals' | 'leafHunt' | 'twinBlooms' | 'peekABloom'

export interface GameSummary {
  won: boolean
  /** Short headline, e.g. "Bloomed in 4/6". */
  headline: string
  /** Optional extra line shown on the result card. */
  detail?: string
  /** A top score. The first perfect game of the day earns a fertiliser. */
  perfect?: boolean
  /** How the perfect score is described on the result card. */
  perfectNote?: string
}

export interface GameProps<S> {
  dateKey: string
  /** Which break of the day (0, 1, 2). Each break gets a different puzzle. */
  round: number
  saved: S | undefined
  onSave: (state: S) => void
  onFinish: (summary: GameSummary) => void
}

export interface GameMeta {
  id: GameId
  name: string
  plant: string
  tagline: string
  minutes: string
  /** CSS custom property names live in styles/base.css. */
  colorVar: string
  howTo: string[]
  /** What counts as a perfect game (earns fertiliser). */
  perfect: string
}

export const GAMES: Record<GameId, GameMeta> = {
  fivePetals: {
    id: 'fivePetals',
    name: 'Five Petals',
    plant: 'Lavender',
    tagline: 'Guess the hidden five-letter word.',
    minutes: '~2 min',
    colorVar: '--lavender',
    howTo: [
      'Guess the hidden five-letter word. You have six hearts.',
      'A petal ✿ means the letter is in the right spot.',
      'A dot • means the letter is in the word, somewhere else.',
      'A plain tile means the letter is not in the word.',
    ],
    perfect: 'Solve it in 3 guesses or fewer.',
  },
  leafHunt: {
    id: 'leafHunt',
    name: 'Leaf Hunt',
    plant: 'Mint',
    tagline: 'Find eight hidden words on a theme.',
    minutes: '~3 min',
    colorVar: '--mint',
    howTo: [
      'Eight themed words are hidden in a 10×10 grid.',
      'They run in all eight directions: across, down, diagonally, and backwards too.',
      'Watch out for decoys: half-words that start right and then stop.',
      'Drag across a word to circle it, or tap its first and last letters. The vine fills over four minutes.',
    ],
    perfect: 'Find all eight words before the vine fills.',
  },
  twinBlooms: {
    id: 'twinBlooms',
    name: 'Twin Blooms',
    plant: 'Tulips',
    tagline: 'Flip cards and find the matching pairs.',
    minutes: '~1 min',
    colorVar: '--pink',
    howTo: [
      'Flip two cards at a time to find the eight matching pairs.',
      'Fewer moves is better, but there is no timer. Take it slow.',
    ],
    perfect: 'Match every pair in 12 moves or fewer.',
  },
  peekABloom: {
    id: 'peekABloom',
    name: 'Peek-a-Bloom',
    plant: 'Sunflowers',
    tagline: 'Spot the hidden objects in a cosy pixel scene.',
    minutes: '~2 min',
    colorVar: '--butter',
    howTo: [
      'A cluttered little pixel scene is drawn just for this break.',
      'Find the six objects shown at the bottom. Colour matters: a pink teacup is not a blue one.',
      'Tap an object when you spot it. Wrong taps are counted, so look before you tap.',
      'Stuck? A hint circles the area where one is hiding.',
    ],
    perfect: 'Find all six with no hints and at most two wrong taps.',
  },
}

export const ALL_GAMES: GameId[] = ['fivePetals', 'leafHunt', 'peekABloom', 'twinBlooms']
