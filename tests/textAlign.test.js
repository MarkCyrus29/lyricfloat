import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  DEFAULT_TEXT_ALIGN,
  TEXT_ALIGN_ORDER,
  normalizeTextAlign,
  getNextTextAlign,
  getTextAlignMeta,
  isSingleLineJustifyCandidate,
  tokenizeForFlip
} from '../src/renderer/utils/textAlign.js'

describe('textAlign', () => {
  it('defaults to left and normalizes unknown values to left', () => {
    assert.equal(DEFAULT_TEXT_ALIGN, 'left')
    assert.equal(normalizeTextAlign('left'), 'left')
    assert.equal(normalizeTextAlign('center'), 'center')
    assert.equal(normalizeTextAlign('right'), 'right')
    assert.equal(normalizeTextAlign('justify'), 'justify')
    assert.equal(normalizeTextAlign('invalid'), 'left')
    assert.equal(normalizeTextAlign(undefined), 'left')
    assert.equal(normalizeTextAlign(null), 'left')
  })

  it('cycles left -> center -> right -> justify -> left in Instagram Stories order', () => {
    assert.deepEqual(TEXT_ALIGN_ORDER, ['left', 'center', 'right', 'justify'])
    assert.equal(getNextTextAlign('left'), 'center')
    assert.equal(getNextTextAlign('center'), 'right')
    assert.equal(getNextTextAlign('right'), 'justify')
    assert.equal(getNextTextAlign('justify'), 'left')
    // Unknown values treat current as default 'left' and advance to 'center'
    assert.equal(getNextTextAlign('unknown'), 'center')
  })

  it('returns valid metadata classes for all alignments', () => {
    assert.equal(getTextAlignMeta('left').textClass, 'text-left')
    assert.equal(getTextAlignMeta('center').textClass, 'text-center')
    assert.equal(getTextAlignMeta('right').textClass, 'text-right')
    assert.equal(getTextAlignMeta('justify').textClass, 'text-justify')
    assert.equal(getTextAlignMeta('bogus').lineClass, 'lyric-align-left')
  })

  it('flags lines with 4 or more words as single-line justify candidates', () => {
    assert.equal(isSingleLineJustifyCandidate(''), false)
    assert.equal(isSingleLineJustifyCandidate('Oh yeah'), false)
    assert.equal(isSingleLineJustifyCandidate('Baby come on'), false)
    assert.equal(isSingleLineJustifyCandidate('Do you ever feel'), true)
    assert.equal(isSingleLineJustifyCandidate('  One   two   three   four  '), true)
  })

  it('tokenizes spaced Latin and Korean lyrics into word tokens and spaces', () => {
    assert.deepEqual(tokenizeForFlip("Cause baby you're a firework"), [
      { type: 'token', value: 'Cause' },
      { type: 'space', value: ' ' },
      { type: 'token', value: 'baby' },
      { type: 'space', value: ' ' },
      { type: 'token', value: "you're" },
      { type: 'space', value: ' ' },
      { type: 'token', value: 'a' },
      { type: 'space', value: ' ' },
      { type: 'token', value: 'firework' }
    ])

    assert.deepEqual(tokenizeForFlip('사랑해 너를'), [
      { type: 'token', value: '사랑해' },
      { type: 'space', value: ' ' },
      { type: 'token', value: '너를' }
    ])
  })

  it('tokenizes CJK lyrics cleanly while keeping punctuation and Latin runs intact', () => {
    const tokens = tokenizeForFlip('「君の名は。」OKだー')
    assert.deepEqual(
      tokens.map((t) => t.value),
      ['「君', 'の', '名', 'は。」', 'OK', 'だー']
    )
    assert.ok(tokens.every((t) => t.type === 'token'))
  })

  it('returns empty array for blank or non-string inputs', () => {
    assert.deepEqual(tokenizeForFlip(''), [])
    assert.deepEqual(tokenizeForFlip('   '), [])
    assert.deepEqual(tokenizeForFlip(null), [])
  })
})
