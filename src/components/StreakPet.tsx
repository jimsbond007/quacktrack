import { useEffect, useRef, useState } from 'react'
import type { StreakPetId } from '../types'
import { fruitPets } from '../data/fruitPets'

type PetMood = 'idle' | 'happy' | 'focused' | 'tired' | 'celebrate' | 'upset' | 'angry'

function block(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, color: string) {
  ctx.fillStyle = color
  ctx.fillRect(x, y, width, height)
}

function polygon(ctx: CanvasRenderingContext2D, points: number[][], color: string) {
  ctx.fillStyle = color
  ctx.beginPath()
  points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y))
  ctx.closePath()
  ctx.fill()
}

export default function StreakPet({ petId, size = 72, reducedMotion = false, streak = 0, mood = 'idle' }: {
  petId: StreakPetId
  size?: number
  reducedMotion?: boolean
  streak?: number
  mood?: PetMood
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [unavailable, setUnavailable] = useState(false)
  const pet = fruitPets.find(item => item.id === petId) ?? fruitPets[0]

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) {
      setUnavailable(true)
      return
    }
    setUnavailable(false)
    let frame = 0
    let lastDraw = 0
    const render = (time: number) => {
      if (!reducedMotion && time - lastDraw < 80) {
        frame = requestAnimationFrame(render)
        return
      }
      lastDraw = time
      ctx.clearRect(0, 0, 120, 120)
      ctx.imageSmoothingEnabled = false
      const flicker = reducedMotion ? 0 : Math.sin(time / 95) * 2
      const flameBoost = Math.min(7, streak / 5) + (mood === 'celebrate' || mood === 'happy' ? 3 : mood === 'tired' ? -3 : 0)
      const flameTop = 42 - flameBoost + flicker
      block(ctx, 83, flameTop + 17, 18, 30 + flameBoost, pet.flame)
      block(ctx, 88, flameTop + 7, 11, 17, pet.flame)
      block(ctx, 96, flameTop + 13, 9, 17, pet.flame)
      block(ctx, 88, flameTop + 24, 9, 22 + flameBoost, pet.flameCore)
      block(ctx, 91, flameTop + 33, 5, 12, '#fff3a1')

      block(ctx, 27, 105, 61, 7, '#132044')
      if (pet.id === 'strawberry') {
        polygon(ctx, [[34,49],[42,40],[56,44],[66,40],[81,49],[86,69],[78,88],[62,102],[46,94],[34,77],[29,60]], pet.shade)
        polygon(ctx, [[30,45],[40,36],[55,41],[66,36],[81,45],[85,65],[77,85],[61,98],[45,90],[33,73],[27,56]], pet.color)
        polygon(ctx, [[42,43],[46,31],[56,39],[65,29],[69,41],[80,37],[74,50]], pet.accent)
        ;[[39,61],[74,60],[49,84],[66,88]].forEach(([x,y]) => block(ctx,x,y,3,5,'#fff0a1'))
      } else if (pet.id === 'mango') {
        polygon(ctx, [[33,52],[41,41],[59,38],[77,45],[87,58],[80,79],[64,98],[48,94],[34,78],[28,64]], pet.shade)
        polygon(ctx, [[28,49],[38,39],[57,36],[75,43],[85,56],[78,77],[62,96],[46,92],[32,76],[26,61]], pet.color)
        polygon(ctx, [[59,39],[67,25],[84,24],[77,36],[65,43]], pet.accent)
        block(ctx,35,52,10,4,'#ffe49c')
      } else if (pet.id === 'orange') {
        block(ctx,38,39,39,6,pet.shade); block(ctx,31,45,54,38,pet.shade); block(ctx,37,83,42,12,pet.shade)
        block(ctx,33,40,39,6,pet.color); block(ctx,27,46,54,37,pet.color); block(ctx,33,83,42,12,pet.color)
        polygon(ctx, [[54,42],[57,30],[68,36],[76,29],[75,43]], pet.accent)
        block(ctx,36,49,10,4,'#e8f39a')
      } else if (pet.id === 'blueberry') {
        block(ctx,39,42,39,8,pet.shade); block(ctx,31,50,54,37,pet.shade); block(ctx,39,87,39,9,pet.shade)
        block(ctx,34,41,39,8,pet.color); block(ctx,26,49,54,37,pet.color); block(ctx,34,86,39,9,pet.color)
        polygon(ctx, [[39,46],[45,34],[53,42],[61,29],[69,41],[79,34],[79,49]], pet.accent)
        block(ctx,37,52,10,4,'#fff0f8')
      } else if (pet.id === 'watermelon') {
        block(ctx,38,42,40,8,pet.shade); block(ctx,31,50,55,34,pet.shade); block(ctx,39,84,40,10,pet.shade)
        block(ctx,33,39,43,9,pet.accent); block(ctx,27,48,59,35,pet.accent); block(ctx,35,83,43,10,pet.accent)
        block(ctx,38,46,38,6,pet.color); block(ctx,33,52,47,26,pet.color); block(ctx,39,78,35,6,pet.color)
        polygon(ctx, [[35,43],[43,34],[51,41],[60,31],[69,40],[78,34],[80,47]], '#9bea75')
        ;[[43,56],[70,59],[52,74]].forEach(([x,y]) => block(ctx,x,y,3,6,'#653a70'))
      } else {
        block(ctx,39,40,37,8,pet.shade); block(ctx,31,48,55,38,pet.shade); block(ctx,37,86,43,9,pet.shade)
        block(ctx,34,37,37,8,pet.color); block(ctx,26,45,55,38,pet.color); block(ctx,32,83,43,9,pet.color)
        polygon(ctx, [[36,44],[28,31],[43,39],[51,23],[58,39],[69,27],[70,43]], pet.accent)
        ;[[39,53],[51,62],[67,54],[46,76],[64,78]].forEach(([x,y]) => block(ctx,x,y,3,5,'#f8eab1'))
      }

      const blinking = !reducedMotion && time % 5100 < 120
      if (mood === 'tired' || blinking) {
        block(ctx,45,64,8,3,'#49324c'); block(ctx,67,64,8,3,'#49324c')
      } else {
        block(ctx,47,61,4,8,'#382b48'); block(ctx,69,61,4,8,'#382b48')
        block(ctx,48,61,2,2,'#fff')
        if (mood === 'angry') {
          block(ctx,43,58,10,3,'#49324c'); block(ctx,67,58,10,3,'#49324c')
        }
      }
      block(ctx,38,75,7,4,'#ffb2a7'); block(ctx,76,75,7,4,'#ffb2a7')
      if (mood === 'upset' || mood === 'tired') {
        block(ctx,56,80,10,3,'#49324c')
      } else {
        block(ctx,56,78,4,3,'#49324c'); block(ctx,60,81,5,3,'#49324c'); block(ctx,65,78,4,3,'#49324c')
      }
      if (mood === 'celebrate') {
        block(ctx,19,49,5,5,'#ffdc62'); block(ctx,95,54,5,5,'#ffdc62')
      }
      if (!reducedMotion) frame = requestAnimationFrame(render)
    }
    render(0)
    return () => cancelAnimationFrame(frame)
  }, [mood, pet, reducedMotion, streak])

  if (unavailable) return <span className="fruit-pet-fallback" role="img" aria-label={`${pet.name} streak pet`} style={{ width: size, height: size }}><i/><b/><i/></span>
  return <canvas
    ref={canvasRef}
    className="streak-pet-art"
    width={120}
    height={120}
    role="img"
    aria-label={`${pet.name} streak pet`}
    data-pet={pet.id}
    data-reduced-motion={reducedMotion}
    style={{ width: size, height: size }}
  />
}
