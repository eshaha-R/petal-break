import { dayNumber } from '../../lib/date'
import { mulberry32, shuffle } from '../../lib/rng'
import { ANSWERS } from './answers'
import { VALID_WORDS_PACKED } from './validWords'

export type Mark = 'correct' | 'present' | 'absent'

export const WORD_LENGTH = 5
export const MAX_GUESSES = 6

let validSet: Set<string> | null = null
function valid(): Set<string> {
  if (!validSet) {
    validSet = new Set(ANSWERS)
    for (let i = 0; i < VALID_WORDS_PACKED.length; i += WORD_LENGTH) {
      validSet.add(VALID_WORDS_PACKED.slice(i, i + WORD_LENGTH))
    }
  }
  return validSet
}

export function isValidWord(word: string): boolean {
  return valid().has(word.toLowerCase())
}

// A fixed shuffle of the answer list. Each day has three slots (one per break), so
// day N, break k takes entry 3N + k and no word repeats until the whole list has
// been used (621 words, about 200 days even if you play Five Petals every break).
const CYCLE = shuffle(ANSWERS, mulberry32(0x5eed_f10e))

export function dailyAnswer(dateKey: string, round = 0): string {
  const n = dayNumber(dateKey) * 3 + round
  return CYCLE[((n % CYCLE.length) + CYCLE.length) % CYCLE.length]
}

/**
 * Two-pass scoring that handles repeated letters correctly: exact matches claim
 * their letters first, then remaining letters are matched left to right.
 */
export function scoreGuess(guess: string, answer: string): Mark[] {
  const g = guess.toLowerCase()
  const a = answer.toLowerCase()
  const marks: Mark[] = Array(WORD_LENGTH).fill('absent')
  const remaining = new Map<string, number>()

  for (let i = 0; i < WORD_LENGTH; i++) {
    if (g[i] === a[i]) marks[i] = 'correct'
    else remaining.set(a[i], (remaining.get(a[i]) ?? 0) + 1)
  }
  for (let i = 0; i < WORD_LENGTH; i++) {
    if (marks[i] === 'correct') continue
    const left = remaining.get(g[i]) ?? 0
    if (left > 0) {
      marks[i] = 'present'
      remaining.set(g[i], left - 1)
    }
  }
  return marks
}

const RANK: Record<Mark, number> = { absent: 0, present: 1, correct: 2 }

/** Best known mark for each letter, used to tint the on-screen keyboard. */
export function keyboardMarks(guesses: string[], answer: string): Record<string, Mark> {
  const out: Record<string, Mark> = {}
  for (const guess of guesses) {
    scoreGuess(guess, answer).forEach((mark, i) => {
      const letter = guess[i]
      if (!out[letter] || RANK[mark] > RANK[out[letter]]) out[letter] = mark
    })
  }
  return out
}
