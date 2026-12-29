import { useEffect, useMemo, useRef, useState } from 'react'
import { outfitCatalog, type Outfit } from '../features/duck/outfits'

export type BlockyDuckMood = 'idle' | 'tap' | 'late' | 'rest' | 'celebrate' | 'happy' | 'focused' | 'angry' | 'upset' | 'tired' | 'surprised' | 'jump'

function rect(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, color: string) {
  ctx.fillStyle = color
  ctx.fillRect(x, y, width, height)
}

function poly(ctx: CanvasRenderingContext2D, points: number[][], color: string) {
  ctx.fillStyle = color
  ctx.beginPath()
  points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y))
  ctx.closePath()
  ctx.fill()
}

function findGear(ids: string[], previewItemId?: string): Outfit[] {
  const items = ids.map(id => outfitCatalog.find(item => item.id === id)).filter((item): item is Outfit => !!item)
  const preview = previewItemId ? outfitCatalog.find(item => item.id === previewItemId) : undefined
  if (preview) return [...items.filter(item => item.slot !== preview.slot), preview]
  return items
}

function drawDuck(ctx: CanvasRenderingContext2D, time: number, mood: BlockyDuckMood, gear: Outfit[]) {
  ctx.clearRect(0, 0, 256, 256)
  ctx.imageSmoothingEnabled = false
  const seconds = time / 1000
  const bob = mood === 'jump' || mood === 'celebrate' ? -Math.abs(Math.sin(seconds * 8)) * 11 : mood === 'upset' ? Math.sin(seconds * 2) * 1.5 : Math.sin(seconds * 2.4) * 2
  const squash = mood === 'tap' ? 1 + Math.max(0, Math.sin(seconds * 17)) * .055 : mood === 'jump' ? 1 - Math.abs(Math.sin(seconds * 8)) * .04 : 1
  const stretch = mood === 'tap' ? 1 - Math.max(0, Math.sin(seconds * 17)) * .045 : mood === 'jump' ? 1 + Math.abs(Math.sin(seconds * 8)) * .05 : 1
  const lean = mood === 'angry' ? -.07 : mood === 'late' || mood === 'upset' ? .045 : mood === 'focused' ? -.025 : Math.sin(seconds * 1.2) * .012
  ctx.save()
  ctx.translate(128, 128 + bob)
  ctx.rotate(lean)
  ctx.scale(squash, stretch)
  ctx.translate(-128, -128)

  ctx.fillStyle = '#09122a4d'
  ctx.beginPath()
  ctx.ellipse(128, 229, 66, 10, 0, 0, Math.PI * 2)
  ctx.fill()

  const bodyColor = '#f6c64e'
  const bodyShade = '#d89134'
  const highlight = '#fff0a1'
  const orange = '#ef8740'
  rect(ctx, 91, 188, 21, 28, orange)
  rect(ctx, 144, 188, 21, 28, orange)
  rect(ctx, 80, 212, 43, 13, '#d9653c')
  rect(ctx, 136, 212, 45, 13, '#d9653c')
  rect(ctx, 83, 211, 38, 8, '#ffb348')
  rect(ctx, 139, 211, 40, 8, '#ffb348')

  poly(ctx, [[79,122],[99,110],[158,110],[180,124],[190,179],[173,203],[84,203],[65,180]], bodyShade)
  poly(ctx, [[74,116],[96,105],[160,105],[182,120],[188,174],[170,196],[85,196],[66,176]], bodyColor)
  rect(ctx, 86, 124, 77, 11, highlight)
  poly(ctx, [[69,143],[54,150],[43,170],[52,183],[71,175]], '#eaa63c')
  poly(ctx, [[185,143],[202,150],[212,168],[202,181],[183,174]], '#eaa63c')
  rect(ctx, 51, 165, 16, 8, '#ffe283')
  rect(ctx, 189, 164, 15, 8, '#ffe283')

  const clothes = gear.find(item => item.slot === 'body')
  if (clothes) {
    poly(ctx, [[73,136],[91,126],[168,126],[185,138],[178,190],[165,199],[88,199],[75,190]], clothes.color)
    rect(ctx, 92, 136, 7, 58, clothes.accent)
    rect(ctx, 111, 153, 31, 21, clothes.accent)
    rect(ctx, 117, 159, 19, 9, clothes.color)
    rect(ctx, 86, 176, 14, 12, '#ffffff38')
    rect(ctx, 158, 176, 14, 12, '#ffffff38')
    rect(ctx, 101, 190, 53, 5, '#ffffff55')
  }

  rect(ctx, 87, 67, 82, 63, bodyShade)
  rect(ctx, 80, 56, 96, 71, bodyShade)
  rect(ctx, 84, 51, 87, 72, bodyColor)
  rect(ctx, 77, 61, 99, 60, bodyColor)
  rect(ctx, 91, 49, 64, 10, highlight)
  rect(ctx, 84, 69, 8, 36, '#f9d96c')
  rect(ctx, 157, 69, 12, 39, '#e7aa3e')
  rect(ctx, 102, 119, 46, 12, bodyShade)
  rect(ctx, 107, 120, 35, 9, bodyColor)

  const headgear = gear.find(item => item.slot === 'head')
  if (headgear) {
    rect(ctx, 78, 54, 100, 13, headgear.color)
    rect(ctx, 89, 39, 78, 20, headgear.color)
    rect(ctx, 97, 34, 60, 8, headgear.accent)
    rect(ctx, 83, 62, 112, 7, headgear.accent)
    rect(ctx, 87, 53, 11, 6, '#ffffff88')
  } else {
    rect(ctx, 113, 43, 18, 8, '#ffe183')
  }

  const blink = time % 4800 < 130
  const tired = mood === 'tired' || mood === 'rest'
  if (blink || tired) {
    rect(ctx, 101, 82, 16, 4, '#49324c')
    rect(ctx, 145, 82, 16, 4, '#49324c')
  } else {
    rect(ctx, 105, 78, 9, 17, '#332a43')
    rect(ctx, 149, 78, 9, 17, '#332a43')
    rect(ctx, 106, 79, 3, 4, '#fff')
    rect(ctx, 150, 79, 3, 4, '#fff')
    if (mood === 'angry') {
      rect(ctx, 100, 73, 18, 5, '#674438')
      rect(ctx, 145, 73, 18, 5, '#674438')
    }
  }
  rect(ctx, 90, 101, 15, 8, '#f49880')
  rect(ctx, 160, 101, 15, 8, '#f49880')

  if (mood === 'surprised') {
    rect(ctx, 120, 106, 19, 14, '#e7813c')
    rect(ctx, 124, 110, 11, 7, '#7f3b35')
  } else {
    rect(ctx, 114, 105, 31, 7, '#e7813c')
    rect(ctx, 108, 112, 44, 9, '#e7813c')
    rect(ctx, 113, 115, 34, 5, '#ffae4d')
    rect(ctx, 123, 112, 14, 5, '#7f3b35')
  }

  const accessory = gear.find(item => item.slot === 'prop')
  if (accessory) {
    rect(ctx, 103, 128, 8, 56, accessory.accent)
    rect(ctx, 145, 128, 8, 56, accessory.accent)
    rect(ctx, 110, 154, 38, 31, accessory.color)
    rect(ctx, 116, 160, 26, 17, accessory.accent)
    rect(ctx, 121, 165, 16, 7, accessory.color)
  } else {
    rect(ctx, 86, 145, 12, 10, '#fff0a155')
    rect(ctx, 160, 146, 12, 10, '#fff0a155')
  }

  if (mood === 'celebrate' || mood === 'happy') {
    rect(ctx, 33, 86, 9, 9, '#ffd45c')
    rect(ctx, 213, 74, 8, 8, '#8e75ed')
    rect(ctx, 43, 117, 6, 6, '#f384b7')
    rect(ctx, 207, 123, 7, 7, '#52d1be')
  }
  ctx.restore()
}

export default function BlockyDuckStage({ equipped = ['barely-hatched'], previewItemId, mood = 'idle', compact = false, reducedMotion = false, celebrating = false }: {
  equipped?: string[]
  previewItemId?: string
  mood?: BlockyDuckMood
  compact?: boolean
  reducedMotion?: boolean
  celebrating?: boolean
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [unavailable, setUnavailable] = useState(false)
  const gear = useMemo(() => findGear(equipped, previewItemId), [equipped, previewItemId])
  const activeMood = celebrating ? 'celebrate' : mood
  const label = gear.length ? `Blocky duck companion wearing ${gear.map(item => item.name).join(', ')}` : 'Blocky duck companion'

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
    const draw = (time: number) => {
      if (!reducedMotion && time - lastDraw < 45) {
        frame = requestAnimationFrame(draw)
        return
      }
      lastDraw = time
      drawDuck(ctx, reducedMotion ? 0 : time, activeMood, gear)
      if (!reducedMotion) frame = requestAnimationFrame(draw)
    }
    draw(0)
    return () => cancelAnimationFrame(frame)
  }, [activeMood, gear, reducedMotion])

  if (unavailable) return <div className={`duck blocky-duck-fallback ${compact ? 'duck-compact' : ''}`} role="img" aria-label={label}><i/><b/><i/></div>
  return <canvas
    ref={canvasRef}
    className={`duck blocky-duck-canvas ${compact ? 'duck-compact' : ''}`}
    width={256}
    height={256}
    role="img"
    aria-label={label}
    data-mood={activeMood}
    data-reduced-motion={reducedMotion}
  />
}
