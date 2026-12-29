import { useCallback, useRef } from 'react'

export interface MiniGameResult {
  roundId: string
  correctAnswers: number
  totalQuestions: number
  durationMs: number
}

export function useMiniGameRound(onComplete: (result: MiniGameResult) => void) {
  const startedAt = useRef(Date.now())
  const completed = useRef(false)
  return useCallback((score: number, total: number) => {
    if (completed.current) return
    completed.current = true
    onComplete({
      roundId: crypto.randomUUID(),
      correctAnswers: Math.max(0, Math.min(total, Math.floor(score))),
      totalQuestions: total,
      durationMs: Date.now() - startedAt.current,
    })
  }, [onComplete])
}
