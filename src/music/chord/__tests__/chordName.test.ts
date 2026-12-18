import { describe, expect, test } from 'vitest'
import { chordName, omissionLabel } from '@/music/chord/chordName'
import { ChordQualityEnum, getOptionalIntervals, Interval } from '@/music/chord/types'
import { makeNote } from '../../../test-utils'

describe('chordName', () => {
  test('root and label', () => {
    expect(chordName(makeNote('C'), ChordQualityEnum.DominantSeventh)).toBe('C7')
    expect(chordName(makeNote('B', 'b'), ChordQualityEnum.Major)).toBe('Bb')
  })

  test('a slash bass when the lowest note is not the root', () => {
    expect(chordName(makeNote('C'), ChordQualityEnum.Major, makeNote('E'))).toBe('C/E')
    expect(chordName(makeNote('A'), ChordQualityEnum.MinorSeventh, makeNote('C'))).toBe('Am7/C')
  })

  test('no slash when the bass is the root, whatever its spelling', () => {
    expect(chordName(makeNote('C'), ChordQualityEnum.Major, makeNote('C'))).toBe('C')
    expect(chordName(makeNote('C'), ChordQualityEnum.Major, makeNote('B', '#'))).toBe('C')
  })

  describe('omissionLabel', () => {
    test('names the left-out intervals', () => {
      expect(omissionLabel(ChordQualityEnum.DominantSeventh, [Interval.Fifth])).toBe('no 5th')
      expect(
        omissionLabel(ChordQualityEnum.DominantEleventh, [Interval.Fifth, Interval.MajorNinth]),
      ).toBe('no 5th, no 9th')
      expect(omissionLabel(ChordQualityEnum.Major, [])).toBe('')
    })

    test('a 13th leaves out its 11th unsaid (criterion 7)', () => {
      expect(
        omissionLabel(ChordQualityEnum.DominantThirteenth, [Interval.Fifth, Interval.Eleventh]),
      ).toBe('no 5th')
    })

    test('can name every optional interval', () => {
      for (const quality of Object.values(ChordQualityEnum)) {
        expect(() => omissionLabel(quality, getOptionalIntervals(quality))).not.toThrow()
      }
    })
  })
})
