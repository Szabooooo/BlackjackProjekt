import type { DrawResponse, ShuffleResponse } from '../types'

const BASE = 'https://deckofcardsapi.com/api/deck'

export async function shuffleDeck(deckCount = 6): Promise<ShuffleResponse> {
  const res = await fetch(`${BASE}/new/shuffle/?deck_count=${deckCount}`)
  if (!res.ok) throw new Error('Failed to shuffle deck')
  return res.json()
}

export async function drawCards(
  deckId: string,
  count: number,
): Promise<DrawResponse> {
  const res = await fetch(`${BASE}/${deckId}/draw/?count=${count}`)
  if (!res.ok) throw new Error('Failed to draw cards')
  return res.json()
}
