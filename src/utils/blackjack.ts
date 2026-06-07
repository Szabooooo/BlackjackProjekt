import type { ApiCard, GameResult } from '../types'

const FACE_VALUES = new Set(['KING', 'QUEEN', 'JACK'])

export function cardPoints(value: string): number {
  if (value === 'ACE') return 11
  if (FACE_VALUES.has(value)) return 10
  return parseInt(value, 10)
}

export function handValue(cards: ApiCard[]): number {
  let total = 0
  let aces = 0

  for (const card of cards) {
    if (card.value === 'ACE') aces++
    total += cardPoints(card.value)
  }

  while (total > 21 && aces > 0) {
    total -= 10
    aces--
  }

  return total
}

export function isBlackjack(cards: ApiCard[]): boolean {
  return cards.length === 2 && handValue(cards) === 21
}

export function resolveResult(
  playerCards: ApiCard[],
  dealerCards: ApiCard[],
): GameResult {
  const player = handValue(playerCards)
  const dealer = handValue(dealerCards)

  if (isBlackjack(playerCards)) {
    return isBlackjack(dealerCards) ? 'push' : 'blackjack'
  }
  if (player > 21) return 'lose'
  if (dealer > 21) return 'win'
  if (player > dealer) return 'win'
  if (player < dealer) return 'lose'
  return 'push'
}

export const RESULT_MESSAGE: Record<NonNullable<GameResult>, string> = {
  win: 'You win!',
  lose: 'Dealer wins.',
  push: 'Push — it\'s a tie.',
  blackjack: 'Blackjack! You win!',
}


export function payout(bet: number, result: GameResult): number {
  if (!result || result === 'lose') return 0
  if (result === 'push') return bet
  return bet * 2
}

export function formatMoney(amount: number): string {
  return `$${amount.toLocaleString()}`
}
