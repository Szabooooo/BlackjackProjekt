export interface ApiCard {
  code: string
  image: string
  images: {
    svg: string
    png: string
  }
  value: string
  suit: string
}

export interface ShuffleResponse {
  success: boolean
  deck_id: string
  shuffled: boolean
  remaining: number
}

export interface DrawResponse {
  success: boolean
  deck_id: string
  cards: ApiCard[]
  remaining: number
}

export type GamePhase = 'betting' | 'playing' | 'dealer' | 'done'

export type GameResult = 'win' | 'lose' | 'push' | 'blackjack' | null
