'use client'

import React, { useState, useRef, useCallback, useEffect } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { GiTwoCoins, GiFireGem } from 'react-icons/gi'
import { RiCoinFill } from 'react-icons/ri'
import { IoSparkles, IoTrophySharp } from 'react-icons/io5'
import { HiLightningBolt, HiClock } from 'react-icons/hi'
import { FiTarget, FiInfo } from 'react-icons/fi'
import { BiCoin } from 'react-icons/bi'

// ── Constants ────────────────────────────────────────────────────────────
const AGENT_ID = '699acd17c8a88373d7b9c499'

const THEME_VARS = {
  '--background': '270 30% 98%',
  '--foreground': '270 30% 10%',
  '--card': '270 30% 96%',
  '--card-foreground': '270 30% 10%',
  '--primary': '262 83% 58%',
  '--primary-foreground': '270 30% 98%',
  '--secondary': '270 25% 92%',
  '--secondary-foreground': '270 30% 15%',
  '--accent': '280 70% 50%',
  '--accent-foreground': '270 30% 98%',
  '--muted': '270 20% 90%',
  '--muted-foreground': '270 20% 45%',
  '--border': '270 25% 88%',
  '--ring': '262 83% 58%',
  '--radius': '0.75rem',
} as React.CSSProperties

// ── Types ────────────────────────────────────────────────────────────────
interface FlipEntry {
  id: number
  result: 'Heads' | 'Tails'
  points: number
  reward_title: string
  reward_description: string
  bonus_item: string
  streak_message: string
  timestamp: string
}

interface RewardData {
  points: number
  reward_title: string
  reward_description: string
  bonus_item: string
  streak_message: string
}

// ── Sample Data ──────────────────────────────────────────────────────────
const SAMPLE_HISTORY: FlipEntry[] = [
  {
    id: 1,
    result: 'Heads',
    points: 250,
    reward_title: 'Golden Jackpot!',
    reward_description: 'You hit the motherlode! A shower of golden coins rains down upon you.',
    bonus_item: 'Diamond Shield',
    streak_message: '',
    timestamp: new Date(Date.now() - 300000).toLocaleTimeString(),
  },
  {
    id: 2,
    result: 'Heads',
    points: 150,
    reward_title: 'Lucky Streak x2!',
    reward_description: 'Two in a row! The coins are favoring you today.',
    bonus_item: '',
    streak_message: '2 consecutive Heads -- you are on fire!',
    timestamp: new Date(Date.now() - 240000).toLocaleTimeString(),
  },
  {
    id: 3,
    result: 'Tails',
    points: 75,
    reward_title: 'Mystic Flip',
    reward_description: 'The coin whispers secrets from the other side.',
    bonus_item: 'Shadow Cloak',
    streak_message: '',
    timestamp: new Date(Date.now() - 180000).toLocaleTimeString(),
  },
  {
    id: 4,
    result: 'Tails',
    points: 400,
    reward_title: 'Treasure Trove!',
    reward_description: 'An ancient chest materializes before you, overflowing with riches.',
    bonus_item: 'Enchanted Amulet',
    streak_message: '2 consecutive Tails -- double trouble!',
    timestamp: new Date(Date.now() - 120000).toLocaleTimeString(),
  },
  {
    id: 5,
    result: 'Heads',
    points: 100,
    reward_title: 'Cosmic Spin',
    reward_description: 'The universe aligns and rewards your boldness with stardust.',
    bonus_item: '',
    streak_message: '',
    timestamp: new Date(Date.now() - 60000).toLocaleTimeString(),
  },
]

// ── Markdown Renderer ────────────────────────────────────────────────────
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

// ── Error Boundary ───────────────────────────────────────────────────────
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ── Coin Component ───────────────────────────────────────────────────────
function CoinDisplay({
  face,
  isFlipping,
}: {
  face: 'H' | 'T' | '?'
  isFlipping: boolean
}) {
  const [rotation, setRotation] = useState(0)
  const animFrameRef = useRef<number>(0)
  const startTimeRef = useRef<number>(0)

  useEffect(() => {
    if (isFlipping) {
      startTimeRef.current = performance.now()
      const animate = (now: number) => {
        const elapsed = now - startTimeRef.current
        const progress = Math.min(elapsed / 2000, 1)
        // Easing: fast start, slow end
        const eased = 1 - Math.pow(1 - progress, 3)
        const totalRotation = eased * 1800 // 5 full rotations
        setRotation(totalRotation)
        if (progress < 1) {
          animFrameRef.current = requestAnimationFrame(animate)
        }
      }
      animFrameRef.current = requestAnimationFrame(animate)
    } else {
      // Snap to final position
      const targetRotation = face === 'T' ? 180 : 0
      setRotation(targetRotation)
    }
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
    }
  }, [isFlipping, face])

  const showBack = Math.floor((rotation % 360) / 180) === 1

  return (
    <div
      className="relative mx-auto"
      style={{
        width: '180px',
        height: '180px',
        perspective: '800px',
      }}
    >
      <div
        style={{
          width: '100%',
          height: '100%',
          position: 'relative',
          transformStyle: 'preserve-3d',
          transform: `rotateY(${rotation}deg)`,
          transition: isFlipping ? 'none' : 'transform 0.5s ease-out',
        }}
      >
        {/* Front - Heads */}
        <div
          className="absolute inset-0 rounded-full flex items-center justify-center border-4"
          style={{
            backfaceVisibility: 'hidden',
            background: 'linear-gradient(135deg, hsl(45 90% 65%), hsl(35 85% 50%))',
            borderColor: 'hsl(35 80% 40%)',
            boxShadow: isFlipping
              ? '0 0 30px hsla(45, 90%, 65%, 0.6), inset 0 0 20px hsla(45, 90%, 80%, 0.3)'
              : '0 4px 20px hsla(45, 90%, 65%, 0.3), inset 0 0 15px hsla(45, 90%, 80%, 0.2)',
          }}
        >
          <span
            className="font-bold tracking-tight select-none"
            style={{
              fontSize: '4.5rem',
              color: 'hsl(35 80% 25%)',
              textShadow: '0 2px 4px hsla(35, 80%, 20%, 0.2)',
            }}
          >
            {face === '?' && !showBack ? '?' : 'H'}
          </span>
        </div>
        {/* Back - Tails */}
        <div
          className="absolute inset-0 rounded-full flex items-center justify-center border-4"
          style={{
            backfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
            background: 'linear-gradient(135deg, hsl(210 60% 70%), hsl(220 55% 55%))',
            borderColor: 'hsl(220 50% 45%)',
            boxShadow: isFlipping
              ? '0 0 30px hsla(210, 60%, 70%, 0.6), inset 0 0 20px hsla(210, 60%, 85%, 0.3)'
              : '0 4px 20px hsla(210, 60%, 70%, 0.3), inset 0 0 15px hsla(210, 60%, 85%, 0.2)',
          }}
        >
          <span
            className="font-bold tracking-tight select-none"
            style={{
              fontSize: '4.5rem',
              color: 'hsl(220 50% 20%)',
              textShadow: '0 2px 4px hsla(220, 50%, 20%, 0.2)',
            }}
          >
            T
          </span>
        </div>
      </div>
    </div>
  )
}

// ── Stat Badge ───────────────────────────────────────────────────────────
function StatBadge({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode
  label: string
  value: string | number
}) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-xl bg-card border border-border px-4 py-3 shadow-sm min-w-[110px]">
      <div className="flex items-center gap-1.5 text-muted-foreground">
        {icon}
        <span className="text-xs font-medium uppercase tracking-wider">{label}</span>
      </div>
      <span className="text-xl font-bold text-foreground tracking-tight">{value}</span>
    </div>
  )
}

// ── Reward Card ──────────────────────────────────────────────────────────
function RewardCard({ reward, visible }: { reward: RewardData | null; visible: boolean }) {
  if (!reward || !visible) return null

  return (
    <div
      className="w-full max-w-md mx-auto"
      style={{
        animation: 'none',
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0) scale(1)' : 'translateY(20px) scale(0.95)',
        transition: 'opacity 0.5s ease-out, transform 0.5s ease-out',
      }}
    >
      <Card className="border-2 shadow-lg overflow-hidden" style={{ borderColor: 'hsl(262 83% 58% / 0.3)' }}>
        <CardContent className="p-5">
          {/* Points badge and title */}
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="flex-1">
              <h3 className="text-lg font-bold text-foreground tracking-tight flex items-center gap-2">
                <IoSparkles className="text-accent shrink-0" style={{ color: 'hsl(280 70% 50%)' }} />
                {reward?.reward_title ?? 'Reward'}
              </h3>
            </div>
            <Badge
              className="text-sm font-bold px-3 py-1 shrink-0"
              style={{
                background: 'linear-gradient(135deg, hsl(262 83% 58%), hsl(280 70% 50%))',
                color: 'hsl(270 30% 98%)',
                border: 'none',
              }}
            >
              +{reward?.points ?? 0} pts
            </Badge>
          </div>

          {/* Description */}
          <div className="text-sm text-muted-foreground mb-3 leading-relaxed">
            {renderMarkdown(reward?.reward_description ?? '')}
          </div>

          {/* Bonus item */}
          {(reward?.bonus_item ?? '').length > 0 && (
            <div
              className="flex items-center gap-2 px-3 py-2 rounded-lg mb-2"
              style={{ background: 'hsl(270 25% 92%)' }}
            >
              <GiFireGem className="shrink-0" style={{ color: 'hsl(280 70% 50%)' }} />
              <span className="text-sm font-medium text-foreground">
                Bonus: {reward?.bonus_item}
              </span>
            </div>
          )}

          {/* Streak message */}
          {(reward?.streak_message ?? '').length > 0 && (
            <div
              className="flex items-center gap-2 px-3 py-2 rounded-lg"
              style={{ background: 'hsl(262 83% 58% / 0.1)' }}
            >
              <HiLightningBolt className="shrink-0" style={{ color: 'hsl(262 83% 58%)' }} />
              <span className="text-sm font-medium text-foreground">
                {reward?.streak_message}
              </span>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// ── History Item ─────────────────────────────────────────────────────────
function HistoryItem({ entry }: { entry: FlipEntry }) {
  const isHeads = entry.result === 'Heads'
  return (
    <div className="flex items-center gap-3 py-3 px-3 rounded-lg hover:bg-secondary/50 transition-colors">
      {/* Coin indicator */}
      <div
        className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0 border-2"
        style={{
          background: isHeads
            ? 'linear-gradient(135deg, hsl(45 90% 65%), hsl(35 85% 50%))'
            : 'linear-gradient(135deg, hsl(210 60% 70%), hsl(220 55% 55%))',
          borderColor: isHeads ? 'hsl(35 80% 40%)' : 'hsl(220 50% 45%)',
          color: isHeads ? 'hsl(35 80% 25%)' : 'hsl(220 50% 20%)',
        }}
      >
        {isHeads ? 'H' : 'T'}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-foreground truncate">
          {entry.reward_title}
        </p>
        <p className="text-xs text-muted-foreground">{entry.result}</p>
      </div>

      {/* Points */}
      <Badge
        variant="secondary"
        className="shrink-0 font-semibold text-xs"
        style={{
          background: 'hsl(262 83% 58% / 0.12)',
          color: 'hsl(262 83% 50%)',
        }}
      >
        +{entry.points}
      </Badge>

      {/* Timestamp */}
      <span className="text-xs text-muted-foreground shrink-0 hidden sm:block">
        {entry.timestamp}
      </span>
    </div>
  )
}

// ── Main Page ────────────────────────────────────────────────────────────
export default function Page() {
  // State
  const [history, setHistory] = useState<FlipEntry[]>([])
  const [currentReward, setCurrentReward] = useState<RewardData | null>(null)
  const [showReward, setShowReward] = useState(false)
  const [isFlipping, setIsFlipping] = useState(false)
  const [coinFace, setCoinFace] = useState<'H' | 'T' | '?'>('?')
  const [error, setError] = useState<string | null>(null)
  const [totalPoints, setTotalPoints] = useState(0)
  const [streakCount, setStreakCount] = useState(0)
  const [streakSide, setStreakSide] = useState<'Heads' | 'Tails' | null>(null)
  const [showSampleData, setShowSampleData] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  const flipCountRef = useRef(0)

  // Compute display values based on sample data toggle
  const displayHistory = showSampleData && history.length === 0 ? SAMPLE_HISTORY : history
  const displayTotalFlips = showSampleData && history.length === 0 ? SAMPLE_HISTORY.length : history.length
  const displayTotalPoints = showSampleData && history.length === 0
    ? SAMPLE_HISTORY.reduce((sum, e) => sum + e.points, 0)
    : totalPoints
  const displayStreak = showSampleData && history.length === 0
    ? '1x Heads'
    : streakCount > 1
    ? `${streakCount}x ${streakSide ?? ''}`
    : streakCount === 1
    ? `1x ${streakSide ?? ''}`
    : 'No streak'
  const displayReward = showSampleData && history.length === 0 && !currentReward
    ? {
        points: SAMPLE_HISTORY[SAMPLE_HISTORY.length - 1].points,
        reward_title: SAMPLE_HISTORY[SAMPLE_HISTORY.length - 1].reward_title,
        reward_description: SAMPLE_HISTORY[SAMPLE_HISTORY.length - 1].reward_description,
        bonus_item: SAMPLE_HISTORY[SAMPLE_HISTORY.length - 1].bonus_item,
        streak_message: SAMPLE_HISTORY[SAMPLE_HISTORY.length - 1].streak_message,
      }
    : currentReward
  const displayShowReward = (showSampleData && history.length === 0) || showReward

  // Flip handler
  const handleFlip = useCallback(async () => {
    if (isFlipping) return
    setIsFlipping(true)
    setError(null)
    setShowReward(false)
    setActiveAgentId(AGENT_ID)

    // 1. Random coin flip
    const result: 'Heads' | 'Tails' = Math.random() < 0.5 ? 'Heads' : 'Tails'
    const newFace = result === 'Heads' ? 'H' : 'T'

    // 2. Calculate streak
    let newStreakCount = 1
    let newStreakSide: 'Heads' | 'Tails' = result
    if (streakSide === result) {
      newStreakCount = streakCount + 1
    }

    flipCountRef.current += 1
    const flipNumber = flipCountRef.current

    // 3. Build message for agent
    const streakInfo =
      newStreakCount > 1
        ? `Current streak: ${newStreakCount} consecutive ${result}.`
        : 'No active streak.'
    const message = `Coin flip result: ${result}. This is flip #${flipNumber}. ${streakInfo}`

    try {
      // 4. Call agent (coin animation runs during this)
      const agentResult = await callAIAgent(message, AGENT_ID)

      // 5. Land the coin
      setCoinFace(newFace)

      if (agentResult?.success) {
        // Parse response - may be string or object
        let parsed = agentResult?.response?.result
        if (typeof parsed === 'string') {
          try {
            parsed = JSON.parse(parsed)
          } catch {
            // If parsing fails, use fallback
            parsed = {}
          }
        }

        const reward: RewardData = {
          points: typeof parsed?.points === 'number' ? parsed.points : 50,
          reward_title: parsed?.reward_title ?? 'Mystery Reward',
          reward_description: parsed?.reward_description ?? 'You earned a reward!',
          bonus_item: parsed?.bonus_item ?? '',
          streak_message: parsed?.streak_message ?? '',
        }

        setCurrentReward(reward)
        setTotalPoints((prev) => prev + reward.points)
        setStreakCount(newStreakCount)
        setStreakSide(newStreakSide)

        const entry: FlipEntry = {
          id: flipNumber,
          result,
          points: reward.points,
          reward_title: reward.reward_title,
          reward_description: reward.reward_description,
          bonus_item: reward.bonus_item,
          streak_message: reward.streak_message,
          timestamp: new Date().toLocaleTimeString(),
        }
        setHistory((prev) => [entry, ...prev])

        // Delay to let coin animation settle
        setTimeout(() => {
          setShowReward(true)
          setIsFlipping(false)
        }, 500)
      } else {
        setCoinFace(newFace)
        setStreakCount(newStreakCount)
        setStreakSide(newStreakSide)
        setError('Something went wrong -- tap to flip again!')
        setIsFlipping(false)
      }
    } catch {
      setCoinFace(newFace)
      setError('Something went wrong -- tap to flip again!')
      setIsFlipping(false)
    } finally {
      setActiveAgentId(null)
    }
  }, [isFlipping, streakCount, streakSide])

  return (
    <ErrorBoundary>
      <div style={THEME_VARS} className="min-h-screen bg-background text-foreground font-sans">
        {/* Main container */}
        <div className="max-w-lg mx-auto px-4 py-6 flex flex-col min-h-screen">
          {/* Header */}
          <header className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <GiTwoCoins className="text-2xl" style={{ color: 'hsl(262 83% 58%)' }} />
              <h1 className="text-xl font-bold tracking-tight text-foreground">CoinFlip Rewards</h1>
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">
                Sample Data
              </Label>
              <Switch
                id="sample-toggle"
                checked={showSampleData}
                onCheckedChange={setShowSampleData}
              />
            </div>
          </header>

          {/* Summary Stats Bar */}
          <div className="grid grid-cols-3 gap-3 mb-6">
            <StatBadge
              icon={<FiTarget className="w-3.5 h-3.5" />}
              label="Flips"
              value={displayTotalFlips}
            />
            <StatBadge
              icon={<IoTrophySharp className="w-3.5 h-3.5" />}
              label="Points"
              value={displayTotalPoints}
            />
            <StatBadge
              icon={<HiLightningBolt className="w-3.5 h-3.5" />}
              label="Streak"
              value={displayStreak}
            />
          </div>

          {/* Coin Hero Section */}
          <div className="flex flex-col items-center gap-6 mb-6">
            {/* Coin */}
            <div className="py-4">
              <CoinDisplay
                face={showSampleData && history.length === 0 ? 'H' : coinFace}
                isFlipping={isFlipping}
              />
            </div>

            {/* Flip Button */}
            <Button
              onClick={handleFlip}
              disabled={isFlipping}
              className="text-base font-semibold px-8 py-5 rounded-xl shadow-lg transition-all duration-300 hover:shadow-xl"
              style={{
                background: isFlipping
                  ? 'hsl(270 20% 70%)'
                  : 'linear-gradient(135deg, hsl(262 83% 58%), hsl(280 70% 50%))',
                color: 'hsl(270 30% 98%)',
                border: 'none',
                cursor: isFlipping ? 'not-allowed' : 'pointer',
              }}
            >
              {isFlipping ? (
                <span className="flex items-center gap-2">
                  <BiCoin className="w-5 h-5 animate-spin" />
                  Flipping...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <RiCoinFill className="w-5 h-5" />
                  Flip Coin
                </span>
              )}
            </Button>

            {/* Error display */}
            {error && (
              <div className="text-sm text-center px-4 py-2 rounded-lg" style={{ color: 'hsl(0 84% 60%)', background: 'hsl(0 84% 60% / 0.1)' }}>
                {error}
              </div>
            )}
          </div>

          {/* Reward Display */}
          <div className="mb-6">
            <RewardCard reward={displayReward} visible={displayShowReward} />
          </div>

          {/* Flip History Panel */}
          <div className="flex-1 flex flex-col min-h-0">
            <Card className="flex-1 flex flex-col border border-border shadow-sm">
              <CardHeader className="pb-2 pt-4 px-4">
                <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-2 tracking-tight">
                  <HiClock className="w-4 h-4 text-muted-foreground" />
                  Flip History
                </CardTitle>
              </CardHeader>
              <CardContent className="px-2 pb-3 flex-1">
                {displayHistory.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 text-center">
                    <RiCoinFill className="w-10 h-10 text-muted-foreground/40 mb-3" />
                    <p className="text-sm text-muted-foreground">No flips yet -- try your luck!</p>
                    <p className="text-xs text-muted-foreground/60 mt-1">
                      Press the Flip Coin button to get started
                    </p>
                  </div>
                ) : (
                  <ScrollArea className="h-[240px]">
                    <div className="space-y-0.5">
                      {displayHistory.map((entry) => (
                        <HistoryItem key={entry.id} entry={entry} />
                      ))}
                    </div>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Agent Info Section */}
          <Separator className="my-4" />
          <div className="pb-4">
            <div className="flex items-center gap-2 px-1 py-2 rounded-lg">
              <FiInfo className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
              <div className="flex-1 min-w-0">
                <span className="text-xs text-muted-foreground">
                  Powered by{' '}
                  <span className="font-semibold text-foreground">Reward Agent</span>
                  {' -- '}generates creative rewards for each coin flip
                </span>
              </div>
              <div className="shrink-0">
                {activeAgentId ? (
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full animate-pulse" style={{ background: 'hsl(145 60% 50%)' }} />
                    <span className="text-xs text-muted-foreground">Active</span>
                  </span>
                ) : (
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full" style={{ background: 'hsl(270 20% 75%)' }} />
                    <span className="text-xs text-muted-foreground">Idle</span>
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </ErrorBoundary>
  )
}
