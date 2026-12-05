export const DEFAULT_TEXT_ALIGN = 'left'

export const TEXT_ALIGN_ORDER = ['left', 'center', 'right', 'justify']

export const TEXT_ALIGN_META = {
  left: {
    label: 'Left',
    textClass: 'text-left',
    lineClass: 'lyric-align-left'
  },
  center: {
    label: 'Center',
    textClass: 'text-center',
    lineClass: 'lyric-align-center'
  },
  right: {
    label: 'Right',
    textClass: 'text-right',
    lineClass: 'lyric-align-right'
  },
  justify: {
    label: 'Justify',
    textClass: 'text-justify',
    lineClass: 'lyric-align-justify'
  }
}

export function normalizeTextAlign(value) {
  return TEXT_ALIGN_ORDER.includes(value) ? value : DEFAULT_TEXT_ALIGN
}

export function getNextTextAlign(current) {
  const normalized = normalizeTextAlign(current)
  const index = TEXT_ALIGN_ORDER.indexOf(normalized)
  return TEXT_ALIGN_ORDER[(index + 1) % TEXT_ALIGN_ORDER.length]
}

export function getTextAlignMeta(value) {
  return TEXT_ALIGN_META[normalizeTextAlign(value)]
}

/**
 * Determines whether a lyric/translation string has enough whitespace-separated words
 * to justify cleanly on a single visual line without creating awkward wide gaps.
 */
export function isSingleLineJustifyCandidate(text) {
  if (!text || typeof text !== 'string') return false
  const words = text.trim().split(/\s+/).filter(Boolean)
  return words.length >= 4
}

const CJK_SCRIPT_RE = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/
const CJK_OPENING_PUNCT_RE = /^[（「『【〈《〔([{"'“‘]$/
const CJK_CLOSING_PUNCT_RE =
  /^[、。！？，．：；）」』】〉》〕.,!?;:)\]}"'”’ーっッゃゅょャュョぁぃぅぇぉァィゥェォ]$/
const LATIN_WORD_CHAR_RE = /^[A-Za-z0-9'’_-]$/

function splitCjkSegment(segment) {
  const chars = Array.from(segment)
  const tokens = []
  let pendingPrefix = ''
  let i = 0

  while (i < chars.length) {
    const ch = chars[i]

    // Keep opening quotes/brackets attached to the following token
    if (CJK_OPENING_PUNCT_RE.test(ch)) {
      pendingPrefix += ch
      i += 1
      continue
    }

    // Keep contiguous Latin/numeric runs intact inside mixed CJK text
    if (LATIN_WORD_CHAR_RE.test(ch)) {
      let run = pendingPrefix + ch
      pendingPrefix = ''
      i += 1
      while (i < chars.length && LATIN_WORD_CHAR_RE.test(chars[i])) {
        run += chars[i]
        i += 1
      }
      while (i < chars.length && CJK_CLOSING_PUNCT_RE.test(chars[i])) {
        run += chars[i]
        i += 1
      }
      tokens.push(run)
      continue
    }

    // Keep closing punctuation / small kana attached to the preceding token when possible
    if (CJK_CLOSING_PUNCT_RE.test(ch) && !pendingPrefix && tokens.length > 0) {
      tokens[tokens.length - 1] += ch
      i += 1
      continue
    }

    let unit = pendingPrefix + ch
    pendingPrefix = ''
    i += 1
    while (i < chars.length && CJK_CLOSING_PUNCT_RE.test(chars[i])) {
      unit += chars[i]
      i += 1
    }
    tokens.push(unit)
  }

  if (pendingPrefix) {
    if (tokens.length > 0) {
      tokens[tokens.length - 1] += pendingPrefix
    } else {
      tokens.push(pendingPrefix)
    }
  }

  return tokens
}

/**
 * Splits a trimmed lyric line into animatable inline tokens and literal space separators
 * so FLIP transitions smoothly glide words and wrapped lines between alignments.
 */
export function tokenizeForFlip(text) {
  if (!text || typeof text !== 'string') return []
  const trimmed = text.trim()
  if (!trimmed) return []

  const parts = trimmed.split(/(\s+)/)
  const result = []

  for (const part of parts) {
    if (!part) continue
    if (/^\s+$/.test(part)) {
      result.push({ type: 'space', value: ' ' })
    } else if (CJK_SCRIPT_RE.test(part) && Array.from(part).length > 1) {
      const cjkTokens = splitCjkSegment(part)
      for (const token of cjkTokens) {
        result.push({ type: 'token', value: token })
      }
    } else {
      result.push({ type: 'token', value: part })
    }
  }

  return result
}
