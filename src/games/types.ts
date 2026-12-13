export type GameId = 'fivePetals' | 'leafHunt' | 'twinBlooms'

export interface GameSummary {
  won: boolean
  /** Short headline, e.g. "Bloomed in 4/6". */
  headline: string
  /** Optional extra line shown on the result card. */
  detail?: string
}

export interface GameProps<S> {
  dateKey: string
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
  /** CSS custom property names live in styles/tokens.css. */
  colorVar: string
  howTo: string[]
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
  },
  leafHunt: {
    id: 'leafHunt',
    name: 'Leaf Hunt',
    plant: 'Mint',
    tagline: 'Find six hidden words on today’s theme.',
    minutes: '~2 min',
    colorVar: '--mint',
    howTo: [
      'Six words on today’s theme are hidden in the grid.',
      'Drag across a word to circle it, or tap its first and last letters.',
      'Words run across, down or diagonally. The vine fills over three minutes.',
    ],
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
  },
}

export const ALL_GAMES: GameId[] = ['fivePetals', 'leafHunt', 'twinBlooms']
