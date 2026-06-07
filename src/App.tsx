import { useState } from 'react'
import { drawCards, shuffleDeck } from './api/deckApi'
import type { ApiCard, GamePhase, GameResult } from './types'
import {
  formatMoney,
  handValue,
  isBlackjack,
  payout,
  resolveResult,
  RESULT_MESSAGE,
} from './utils/blackjack'
import './App.css'

const CARD_BACK = 'https://deckofcardsapi.com/static/img/back.png'
const STARTING_BALANCE = 500
const MIN_BET = 1

function Card({ card, hidden }: { card: ApiCard; hidden?: boolean }) {
  return (
    <img
      className="card"
      src={hidden ? CARD_BACK : card.image}
      alt={hidden ? 'Hidden card' : `${card.value} of ${card.suit}`}
    />
  )
}

function Hand({
  cards,
  label,
  hideSecond,
}: {
  cards: ApiCard[]
  label: string
  hideSecond?: boolean
}) {
  const visible = hideSecond ? cards.slice(0, 1) : cards
  const value =
    cards.length > 0
      ? hideSecond
        ? handValue(visible)
        : handValue(cards)
      : null

  return (
    <section className="hand">
      <div className="hand-header">
        <h2>{label}</h2>
        {value !== null && <span className="hand-value">{value}</span>}
      </div>
      <div className="cards">
        {cards.map((card, i) => (
          <Card key={card.code} card={card} hidden={hideSecond && i === 1} />
        ))}
      </div>
    </section>
  )
}

function App() {
  const [balance, setBalance] = useState(STARTING_BALANCE)
  const [betInput, setBetInput] = useState('25')
  const [currentBet, setCurrentBet] = useState(0)
  const [deckId, setDeckId] = useState<string | null>(null)
  const [playerCards, setPlayerCards] = useState<ApiCard[]>([])
  const [dealerCards, setDealerCards] = useState<ApiCard[]>([])
  const [phase, setPhase] = useState<GamePhase>('betting')
  const [result, setResult] = useState<GameResult>(null)
  const [lastPayout, setLastPayout] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const hideDealer = phase === 'playing'
  const canHit = phase === 'playing'
  const canStand = phase === 'playing'
  const canBet = phase === 'betting' && balance >= MIN_BET
  const isBroke = balance < MIN_BET && phase === 'betting'

  function parseBet(): number | null {
    const amount = Math.floor(Number(betInput))
    if (!Number.isFinite(amount) || amount < MIN_BET || amount > balance) {
      return null
    }
    return amount
  }

  function finishRound(roundResult: GameResult, bet: number) {
    const winnings = payout(bet, roundResult)
    setLastPayout(winnings)
    setBalance((prev) => prev + winnings)
    setResult(roundResult)
    setPhase('done')
  }

  function resetBankroll() {
    setBalance(STARTING_BALANCE)
    setBetInput('25')
    setCurrentBet(0)
    setPlayerCards([])
    setDealerCards([])
    setResult(null)
    setLastPayout(0)
    setError(null)
    setPhase('betting')
  }

  async function deal() {
    const bet = parseBet()
    if (!bet || !canBet) {
      setError(`Enter a bet between ${formatMoney(MIN_BET)} and ${formatMoney(balance)}.`)
      return
    }

    setLoading(true)
    setError(null)
    setResult(null)
    setLastPayout(0)
    setBalance((prev) => prev - bet)
    setCurrentBet(bet)

    try {
      const shuffle = await shuffleDeck()
      const draw = await drawCards(shuffle.deck_id, 4)
      const [p1, d1, p2, d2] = draw.cards

      setDeckId(draw.deck_id)
      setPlayerCards([p1, p2])
      setDealerCards([d1, d2])

      if (isBlackjack([p1, p2]) || isBlackjack([d1, d2])) {
        finishRound(resolveResult([p1, p2], [d1, d2]), bet)
      } else {
        setPhase('playing')
      }
    } catch {
      setBalance((prev) => prev + bet)
      setCurrentBet(0)
      setError('Could not start a new game. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  async function hit() {
    if (!deckId || !canHit) return

    setLoading(true)
    setError(null)

    try {
      const draw = await drawCards(deckId, 1)
      const newCard = draw.cards[0]
      const updated = [...playerCards, newCard]
      setPlayerCards(updated)

      if (handValue(updated) > 21) {
        finishRound('lose', currentBet)
      }
    } catch {
      setError('Failed to draw a card.')
    } finally {
      setLoading(false)
    }
  }

  async function stand() {
    if (!deckId || !canStand) return

    setLoading(true)
    setError(null)
    setPhase('dealer')

    try {
      let dealer = [...dealerCards]

      while (handValue(dealer) < 17) {
        const draw = await drawCards(deckId, 1)
        dealer = [...dealer, draw.cards[0]]
      }

      setDealerCards(dealer)
      finishRound(resolveResult(playerCards, dealer), currentBet)
    } catch {
      setError('Dealer turn failed. Please start a new round.')
      setPhase('betting')
    } finally {
      setLoading(false)
    }
  }

  function nextRound() {
    setPlayerCards([])
    setDealerCards([])
    setCurrentBet(0)
    setResult(null)
    setLastPayout(0)
    setError(null)
    setPhase('betting')
  }

  const profit = lastPayout - currentBet

  return (
    <div className="game">
      <header className="game-header">
        <h1>Blackjack</h1>
        <p className="subtitle">Beat the dealer to 21</p>
        <div className="bankroll">
          <span className="bankroll-label">Balance</span>
          <span className="bankroll-amount">{formatMoney(balance)}</span>
          {currentBet > 0 && phase !== 'betting' && (
            <span className="current-bet">Bet: {formatMoney(currentBet)}</span>
          )}
        </div>
      </header>

      <main className="table">
        <Hand cards={dealerCards} label="Dealer" hideSecond={hideDealer} />
        <Hand cards={playerCards} label="You" />

        {result && (
          <div className="result-block">
            <p className={`result result-${result}`}>
              {RESULT_MESSAGE[result]}
            </p>
            {profit > 0 && (
              <p className="payout">+{formatMoney(profit)}</p>
            )}
            {profit < 0 && (
              <p className="payout payout-loss">-{formatMoney(currentBet)}</p>
            )}
          </div>
        )}
        {error && <p className="error">{error}</p>}
      </main>

      <footer className="controls">
        {phase === 'betting' && (
          <div className="betting">
            {isBroke ? (
              <>
                <p className="broke-message">You're out of chips!</p>
                <button type="button" onClick={resetBankroll}>
                  Start Over ({formatMoney(STARTING_BALANCE)})
                </button>
              </>
            ) : (
              <>
                <label className="bet-label">
                  Bet amount
                  <input
                    type="number"
                    min={MIN_BET}
                    max={balance}
                    value={betInput}
                    onChange={(e) => setBetInput(e.target.value)}
                    disabled={loading}
                  />
                </label>
                <div className="bet-presets">
                  {[10, 25, 50, 100].map((amount) => (
                    <button
                      key={amount}
                      type="button"
                      className="bet-preset"
                      disabled={loading || amount > balance}
                      onClick={() => setBetInput(String(amount))}
                    >
                      {formatMoney(amount)}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="bet-preset"
                    disabled={loading}
                    onClick={() => setBetInput(String(balance))}
                  >
                    Max
                  </button>
                </div>
                <button type="button" onClick={deal} disabled={loading || !canBet}>
                  Deal
                </button>
              </>
            )}
          </div>
        )}

        {phase === 'playing' && (
          <>
            <button type="button" onClick={hit} disabled={loading || !canHit}>
              Hit
            </button>
            <button
              type="button"
              onClick={stand}
              disabled={loading || !canStand}
            >
              Stand
            </button>
          </>
        )}

        {phase === 'done' && (
          <button type="button" onClick={nextRound} disabled={loading}>
            Next Round
          </button>
        )}
      </footer>
    </div>
  )
}

export default App
