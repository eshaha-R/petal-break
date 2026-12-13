import { describe, expect, it } from 'vitest'
import { ANSWERS } from '../games/fivePetals/answers'
import { dailyAnswer, isValidWord, keyboardMarks, scoreGuess } from '../games/fivePetals/logic'

describe('scoreGuess', () => {
  it('marks exact, misplaced and absent letters', () => {
    expect(scoreGuess('crane', 'react')).toEqual(['present', 'present', 'correct', 'absent', 'present'])
    expect(scoreGuess('peach', 'peach')).toEqual(Array(5).fill('correct'))
    expect(scoreGuess('fuzzy', 'bloom')).toEqual(Array(5).fill('absent'))
  })

  it('does not over-count repeated letters in the guess', () => {
    // "bloom" has one L, already claimed by the exact match, so the first L is absent
    expect(scoreGuess('llama', 'bloom')).toEqual(['absent', 'correct', 'absent', 'present', 'absent'])
    expect(scoreGuess('sleep', 'peach')).toEqual(['absent', 'absent', 'present', 'absent', 'present'])
  })

  it('lets exact matches claim a letter before misplaced ones', () => {
    // answer "melon" has one E at index 1; the guess E at index 1 is correct, the one at 4 is absent
    expect(scoreGuess('reeve', 'melon')).toEqual(['absent', 'correct', 'absent', 'absent', 'absent'])
  })
})

describe('word lists', () => {
  it('every answer is a valid, unique, lowercase five-letter word', () => {
    expect(new Set(ANSWERS).size).toBe(ANSWERS.length)
    for (const w of ANSWERS) {
      expect(w).toMatch(/^[a-z]{5}$/)
      expect(isValidWord(w)).toBe(true)
    }
  })

  it('rejects non-words', () => {
    expect(isValidWord('zzzzz')).toBe(false)
    expect(isValidWord('PEACH')).toBe(true)
  })
})

describe('dailyAnswer', () => {
  it('is deterministic per date and break, and does not repeat within a cycle', () => {
    expect(dailyAnswer('2026-12-13', 1)).toBe(dailyAnswer('2026-12-13', 1))
    const seen = new Set<string>()
    const start = new Date(2026, 0, 1)
    const days = Math.floor(ANSWERS.length / 3)
    for (let i = 0; i < days; i++) {
      const d = new Date(start)
      d.setDate(start.getDate() + i)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      for (const round of [0, 1, 2]) seen.add(dailyAnswer(key, round))
    }
    expect(seen.size).toBe(days * 3)
  })

  it('gives each break of a day a different word', () => {
    const words = [0, 1, 2].map((r) => dailyAnswer('2026-12-13', r))
    expect(new Set(words).size).toBe(3)
  })
})

describe('keyboardMarks', () => {
  it('keeps the best mark seen for each letter', () => {
    const marks = keyboardMarks(['lemon', 'melon'], 'melon')
    expect(marks.m).toBe('correct')
    expect(marks.l).toBe('correct')
  })
})
