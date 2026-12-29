import type { Profile } from '../db'
import type { BackgroundDefinition } from '../data/backgrounds'
import type { Outfit } from '../features/duck/outfits'
import type { WeeklyWrappedStats } from './weeklyWrappedEngine'

export type WrappedExportFormat = 'story' | 'feed'

export interface WrappedExportPayload {
  stats: WeeklyWrappedStats
  profile: Profile
  outfit: Outfit
  background: BackgroundDefinition
  theme: 'dark' | 'light'
  hideIdentity: boolean
}

const STORY_SIZE = { width: 1080, height: 1920 }
const FEED_SIZE = { width: 1080, height: 1350 }

function roundedRect(context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  context.beginPath()
  context.roundRect(x, y, width, height, radius)
}

function archPath(context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number) {
  context.beginPath()
  context.moveTo(x, y + height)
  context.lineTo(x, y + width * .31)
  context.quadraticCurveTo(x, y + width * .06, x + width * .5, y)
  context.quadraticCurveTo(x + width, y + width * .06, x + width, y + width * .31)
  context.lineTo(x + width, y + height)
  context.closePath()
}

function text(context: CanvasRenderingContext2D, value: string, x: number, y: number, size: number, color: string, weight = 600, font = 'Plus Jakarta Sans', maxWidth?: number) {
  context.fillStyle = color
  context.font = `${weight} ${size}px "${font}", Arial, sans-serif`
  if (maxWidth === undefined) context.fillText(value, x, y)
  else context.fillText(value, x, y, maxWidth)
}

function drawPill(context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, label: string, color: string, bg: string) {
  roundedRect(context, x, y, width, height, height / 2)
  context.fillStyle = bg
  context.fill()
  context.strokeStyle = `${color}80`
  context.lineWidth = 2
  context.stroke()
  context.textAlign = 'center'
  text(context, label, x + width / 2, y + height / 2 + 8, 20, color, 700)
  context.textAlign = 'left'
}

function drawIcon(context: CanvasRenderingContext2D, name: string, x: number, y: number, size: number, color: string) {
  context.save()
  context.translate(x, y)
  context.strokeStyle = color
  context.fillStyle = color
  context.lineWidth = Math.max(3, size * .09)
  context.lineCap = 'round'
  context.lineJoin = 'round'
  if (name === 'flame' || name === 'candle') {
    context.beginPath()
    context.moveTo(size * .5, size * .08)
    context.bezierCurveTo(size * .92, size * .45, size * .82, size * .93, size * .5, size * .94)
    context.bezierCurveTo(size * .15, size * .92, size * .13, size * .56, size * .5, size * .08)
    context.stroke()
    context.beginPath()
    context.moveTo(size * .5, size * .5)
    context.bezierCurveTo(size * .7, size * .72, size * .57, size * .84, size * .48, size * .84)
    context.stroke()
  } else if (name === 'calendar' || name === 'planner') {
    roundedRect(context, size * .14, size * .2, size * .72, size * .68, size * .1)
    context.stroke()
    context.beginPath()
    context.moveTo(size * .14, size * .39)
    context.lineTo(size * .86, size * .39)
    context.moveTo(size * .34, size * .1)
    context.lineTo(size * .34, size * .29)
    context.moveTo(size * .66, size * .1)
    context.lineTo(size * .66, size * .29)
    context.stroke()
  } else if (name === 'clock' || name === 'focus') {
    context.beginPath()
    context.arc(size / 2, size / 2, size * .36, 0, Math.PI * 2)
    context.moveTo(size * .5, size * .27)
    context.lineTo(size * .5, size * .5)
    context.lineTo(size * .68, size * .6)
    context.stroke()
  } else if (name === 'coin' || name === 'coin-stack') {
    context.beginPath()
    context.arc(size / 2, size / 2, size * .35, 0, Math.PI * 2)
    context.stroke()
    context.beginPath()
    context.moveTo(size * .38, size * .38)
    context.quadraticCurveTo(size * .5, size * .28, size * .63, size * .38)
    context.quadraticCurveTo(size * .73, size * .48, size * .5, size * .52)
    context.quadraticCurveTo(size * .3, size * .57, size * .39, size * .68)
    context.quadraticCurveTo(size * .5, size * .78, size * .64, size * .66)
    context.stroke()
  } else {
    context.beginPath()
    context.arc(size / 2, size / 2, size * .33, 0, Math.PI * 2)
    context.stroke()
    context.beginPath()
    context.moveTo(size * .32, size * .52)
    context.lineTo(size * .45, size * .65)
    context.lineTo(size * .7, size * .36)
    context.stroke()
  }
  context.restore()
}

function loadLocalImage(path: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.decoding = 'async'
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Your duck outfit image is not available offline yet. Open the Store once while online to cache it.'))
    image.src = path
  })
}

function drawMeshAndGrain(context: CanvasRenderingContext2D, width: number, height: number, light: boolean) {
  const mesh = context.createLinearGradient(0, 0, width, height)
  mesh.addColorStop(0, light ? '#EDE7FF' : '#7C5CFF')
  mesh.addColorStop(.42, light ? '#D9F7F4' : '#2EC4B6')
  mesh.addColorStop(.72, light ? '#FFE9E0' : '#FF8A65')
  mesh.addColorStop(1, light ? '#FFF4CC' : '#F5B700')
  context.globalAlpha = light ? .19 : .1
  context.fillStyle = mesh
  context.fillRect(0, 0, width, height)
  context.globalAlpha = .04
  context.fillStyle = light ? '#1E222B' : '#ffffff'
  for (let index = 0; index < 850; index++) {
    const x = (index * 7919) % width
    const y = (index * 1543) % height
    context.fillRect(x, y, index % 4 === 0 ? 2 : 1, 1)
  }
  context.globalAlpha = 1
}

function drawTopScene(context: CanvasRenderingContext2D, payload: WrappedExportPayload, image: HTMLImageElement, width: number, topHeight: number, light: boolean) {
  const inset = 54
  const panelX = inset
  const panelY = 220
  const panelWidth = width - inset * 2
  const panelHeight = topHeight - panelY - 38
  const palette = payload.background.palette
  archPath(context, panelX, panelY, panelWidth, panelHeight)
  context.save()
  context.clip()
  const sky = context.createLinearGradient(0, panelY, 0, panelY + panelHeight)
  sky.addColorStop(0, palette[0])
  sky.addColorStop(.62, palette[1])
  sky.addColorStop(1, palette[2])
  context.fillStyle = sky
  context.fillRect(panelX, panelY, panelWidth, panelHeight)
  context.globalAlpha = .28
  context.fillStyle = '#ffffff'
  context.beginPath()
  context.arc(panelX + panelWidth * .78, panelY + panelHeight * .24, panelWidth * .08, 0, Math.PI * 2)
  context.fill()
  context.globalAlpha = .42
  context.fillStyle = palette[1]
  context.beginPath()
  context.moveTo(panelX, panelY + panelHeight * .72)
  context.quadraticCurveTo(panelX + panelWidth * .24, panelY + panelHeight * .48, panelX + panelWidth * .48, panelY + panelHeight * .72)
  context.quadraticCurveTo(panelX + panelWidth * .7, panelY + panelHeight * .53, panelX + panelWidth, panelY + panelHeight * .68)
  context.lineTo(panelX + panelWidth, panelY + panelHeight)
  context.lineTo(panelX, panelY + panelHeight)
  context.closePath()
  context.fill()
  context.globalAlpha = .52
  context.fillStyle = palette[2]
  context.fillRect(panelX, panelY + panelHeight * .82, panelWidth, panelHeight * .18)
  context.globalAlpha = 1

  const duckSize = Math.min(panelWidth * .68, panelHeight * .69)
  const duckX = panelX + (panelWidth - duckSize) / 2
  const duckY = panelY + Math.max(35, (panelHeight * .68 - duckSize) / 2)
  context.shadowColor = '#10121c60'
  context.shadowBlur = 34
  context.shadowOffsetY = 16
  context.drawImage(image, duckX, duckY, duckSize, duckSize)
  context.shadowColor = 'transparent'
  context.shadowBlur = 0
  context.shadowOffsetY = 0
  context.restore()
  context.strokeStyle = light ? '#ffffff' : '#ffffff70'
  context.lineWidth = 7
  archPath(context, panelX + 3, panelY + 3, panelWidth - 6, panelHeight - 6)
  context.stroke()

  const titleY = panelY + panelHeight - 78
  roundedRect(context, panelX + 34, titleY, panelWidth - 68, 61, 28)
  context.fillStyle = light ? '#ffffffd9' : '#161922dc'
  context.fill()
  context.textAlign = 'center'
  text(context, `ACTIVE RANK: ${payload.profile.activeTitle || 'Hatchling'}`.toUpperCase(), width / 2, titleY + 38, 20, light ? '#1E222B' : '#f6dfb4', 700, 'Fredoka')
  context.textAlign = 'left'
}

function drawBentoCard(context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, title: string, accent: string, background: string, icon: string, primary: string, secondary?: string) {
  roundedRect(context, x, y, width, height, 25)
  context.fillStyle = background
  context.fill()
  context.strokeStyle = `${accent}88`
  context.lineWidth = 3
  context.stroke()
  drawIcon(context, icon, x + 22, y + 22, 58, accent)
  text(context, title.toUpperCase(), x + 96, y + 51, 22, accent, 700)
  const primarySize = primary.length > 14 ? 31 : 48
  text(context, primary, x + 25, y + height * .61, primarySize, '#ffffff', 700, 'Fredoka')
  if (secondary) text(context, secondary, x + 25, y + height * .82, 18, '#c6c8d2', 600)
}

function formatFocusTime(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  return hours ? `${hours}h ${minutes % 60}m` : `${minutes}m`
}

export async function renderWrappedPng(format: WrappedExportFormat, payload: WrappedExportPayload): Promise<Blob> {
  const size = format === 'story' ? STORY_SIZE : FEED_SIZE
  const canvas = document.createElement('canvas')
  canvas.width = size.width
  canvas.height = size.height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Your browser could not create the share image.')
  const image = await loadLocalImage(payload.outfit.imagePath)
  const { width, height } = size
  const light = payload.theme === 'light'
  const ink = light ? '#1E222B' : '#F3F5FA'
  const muted = light ? '#5E6575' : '#A5B0C5'
  const card = light ? '#ffffff' : '#1E2330'
  const accent = light ? '#6C4DFF' : '#7C5CFF'
  const gold = light ? '#E09F00' : '#F5B700'
  const teal = light ? '#0F9D95' : '#2EC4B6'
  const coral = light ? '#E86A4A' : '#FF8A65'
  const base = light ? '#FBF7F0' : '#0F1117'

  const gradient = context.createLinearGradient(0, 0, width, height)
  gradient.addColorStop(0, light ? '#fff7ed' : '#1A1333')
  gradient.addColorStop(1, base)
  context.fillStyle = gradient
  context.fillRect(0, 0, width, height)
  drawMeshAndGrain(context, width, height, light)

  const margin = 48
  const topHeight = Math.floor(height * .45)
  const middleHeight = Math.floor(height * .35)
  context.beginPath()
  context.moveTo(92, 48)
  context.quadraticCurveTo(width / 2, 6, width - 92, 48)
  context.lineTo(width - 135, 168)
  context.quadraticCurveTo(width / 2, 194, 135, 168)
  context.closePath()
  context.fillStyle = light ? '#33250b' : '#241e42'
  context.fill()
  context.strokeStyle = '#d4a875'
  context.lineWidth = 5
  context.stroke()
  context.textAlign = 'center'
  text(context, 'QUACKTRACK WRAPPED', width / 2, 105, 54, gold, 700, 'Fredoka')
  drawPill(context, (width - 348) / 2, 127, 348, 44, payload.stats.dateRange, '#f5dfb4', light ? '#3d3128' : '#332a43')
  context.textAlign = 'left'
  drawTopScene(context, payload, image, width, topHeight, light)

  const middleTop = topHeight + 15
  const contentWidth = width - margin * 2
  const gap = 16
  const cardWidth = (contentWidth - gap) / 2
  const availableMiddle = middleHeight - 32
  const cardHeight = (availableMiddle - gap) / 2
  const statCards = [
    { title: 'Tasks crushed', value: `${payload.stats.tasksCompleted}`, note: `${payload.stats.onTime} on time · ${payload.stats.latePassed} late passed`, color: teal, icon: 'check' },
    { title: 'Current streak', value: `${payload.stats.currentStreak} days`, note: 'Current streak', color: coral, icon: 'flame' },
    { title: 'Rewards earned', value: `+${payload.stats.xpGained} XP · +${payload.stats.coinsEarned} coins`, note: 'XP and coins this week', color: gold, icon: 'coin' },
    { title: 'Achievements', value: `${payload.stats.achievements.length} unlocked`, note: `${payload.stats.workBlocks} focus blocks`, color: accent, icon: 'medal' },
  ]
  statCards.forEach((item, index) => {
    const x = margin + (index % 2) * (cardWidth + gap)
    const y = middleTop + Math.floor(index / 2) * (cardHeight + gap)
    drawBentoCard(context, x, y, cardWidth, cardHeight, item.title, item.color, card, item.icon, item.value, item.note)
  })

  const footerTop = topHeight + middleHeight
  const footerHeight = height - footerTop
  roundedRect(context, margin, footerTop + 14, contentWidth, footerHeight - 28, 27)
  context.fillStyle = light ? '#fff4cc' : '#262015'
  context.fill()
  context.strokeStyle = `${gold}66`
  context.lineWidth = 3
  context.stroke()
  drawIcon(context, 'medal', margin + 26, footerTop + 38, 58, gold)
  text(context, payload.stats.persona, margin + 26, footerTop + 116, 36, ink, 700, 'Fredoka')
  const topSubject = payload.stats.topSubjects[0]
  if (topSubject) text(context, `TOP FOCUS  ·  ${topSubject.subject}  ·  ${formatFocusTime(topSubject.minutes)}`, margin + 26, footerTop + 166, 18, gold, 700, 'Plus Jakarta Sans', contentWidth - 52)
  if (!payload.hideIdentity) {
    const identity = [payload.profile.nickname.trim(), payload.profile.course.trim()].filter(Boolean).join(' · ')
    if (identity) text(context, identity, margin + 26, footerTop + 202, 16, muted, 600)
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('The share image could not be encoded as PNG.')), 'image/png')
  })
}

export async function renderWrappedPagePng(slideIndex: number, payload: WrappedExportPayload): Promise<Blob> {
  if (slideIndex === 6) return renderWrappedPng('story', payload)
  const { width, height } = STORY_SIZE
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Your browser could not create the story page image.')
  const image = await loadLocalImage(payload.outfit.imagePath)
  const light = payload.theme === 'light'
  const ink = light ? '#1E222B' : '#F3F5FA'
  const muted = light ? '#5E6575' : '#A5B0C5'
  const palette = [
    { start: '#1A1333', end: '#0F1117', accent: '#F5B700', card: '#241E42' },
    { start: '#0D3B3E', end: '#161922', accent: '#2EC4B6', card: '#152E32' },
    { start: '#3D1E2E', end: '#1F1726', accent: '#FF8A65', card: '#2D1B2A' },
    { start: '#2A1A4A', end: '#131624', accent: '#7C5CFF', card: '#1F2038' },
    { start: '#33250B', end: '#161922', accent: '#F5B700', card: '#262015' },
    { start: '#0D3B3E', end: '#141827', accent: '#2EC4B6', card: '#152E32' },
  ][slideIndex]
  if (!palette) throw new Error('Weekly Wrapped slide index is out of range.')
  const base = context.createLinearGradient(0, 0, width, height)
  base.addColorStop(0, light ? '#FBF7F0' : palette.start)
  base.addColorStop(1, light ? '#F3EFE8' : palette.end)
  context.fillStyle = base
  context.fillRect(0, 0, width, height)
  drawMeshAndGrain(context, width, height, light)

  const accent = light ? ['#E09F00', '#0F9D95', '#E86A4A', '#6C4DFF', '#E09F00', '#0F9D95'][slideIndex] : palette.accent
  const card = light ? '#ffffff' : palette.card
  const margin = 74
  drawPill(context, margin, 58, 350, 50, payload.stats.dateRange, accent, `${accent}18`)

  if (slideIndex === 0) {
    text(context, 'Your Week,', margin, 260, 88, ink, 700, 'Fredoka')
    text(context, 'Quacked.', margin, 352, 94, accent, 700, 'Fredoka')
    const sceneY = 420
    const sceneHeight = 950
    roundedRect(context, margin, sceneY, width - margin * 2, sceneHeight, 54)
    context.save()
    context.clip()
    const scene = context.createLinearGradient(0, sceneY, 0, sceneY + sceneHeight)
    scene.addColorStop(0, payload.background.palette[0])
    scene.addColorStop(.68, payload.background.palette[1])
    scene.addColorStop(1, payload.background.palette[2])
    context.fillStyle = scene
    context.fillRect(margin, sceneY, width - margin * 2, sceneHeight)
    context.globalAlpha = .42
    context.fillStyle = '#ffffff'
    context.beginPath()
    context.arc(width * .76, sceneY + 205, 110, 0, Math.PI * 2)
    context.fill()
    context.fillStyle = payload.background.palette[1]
    context.beginPath()
    context.moveTo(margin, sceneY + 680)
    context.quadraticCurveTo(width * .44, sceneY + 430, width - margin, sceneY + 660)
    context.lineTo(width - margin, sceneY + sceneHeight)
    context.lineTo(margin, sceneY + sceneHeight)
    context.closePath()
    context.fill()
    context.globalAlpha = 1
    const duckSize = 590
    context.drawImage(image, (width - duckSize) / 2, sceneY + 70, duckSize, duckSize)
    context.restore()
    context.strokeStyle = `${accent}88`
    context.lineWidth = 4
    roundedRect(context, margin + 2, sceneY + 2, width - margin * 2 - 4, sceneHeight - 4, 52)
    context.stroke()
  } else if (slideIndex === 1) {
    text(context, 'Tasks Crushed', margin, 270, 72, ink, 700, 'Fredoka')
    context.beginPath()
    context.arc(width / 2, 710, 235, 0, Math.PI * 2)
    const hero = context.createRadialGradient(width * .4, 640, 20, width / 2, 710, 250)
    hero.addColorStop(0, `${accent}70`)
    hero.addColorStop(1, `${accent}12`)
    context.fillStyle = hero
    context.fill()
    context.strokeStyle = `${accent}90`
    context.lineWidth = 4
    context.stroke()
    context.textAlign = 'center'
    text(context, `${payload.stats.tasksCompleted}`, width / 2, 720, 155, accent, 700, 'Fredoka')
    text(context, 'TASKS COMPLETED', width / 2, 778, 24, ink, 800)
    context.textAlign = 'left'
    const metrics = [
      { title: 'ON TIME', value: payload.stats.onTime, icon: 'check', color: '#22C55E' },
      { title: 'LATE PASSED', value: payload.stats.latePassed, icon: 'alert', color: '#FB7185' },
      { title: 'WORK BLOCKS', value: payload.stats.workBlocks, icon: 'focus', color: '#2EC4B6' },
    ]
    const tileWidth = 290
    metrics.forEach((metric, index) => {
      const x = margin + index * 306
      const y = 1100
      roundedRect(context, x, y, tileWidth, 300, 58)
      context.fillStyle = card
      context.fill()
      context.strokeStyle = `${metric.color}90`
      context.lineWidth = 4
      context.stroke()
      drawIcon(context, metric.icon, x + tileWidth / 2 - 38, y + 34, 76, metric.color)
      context.textAlign = 'center'
      text(context, `${metric.value}`, x + tileWidth / 2, y + 182, 65, ink, 700, 'Fredoka')
      text(context, metric.title, x + tileWidth / 2, y + 250, 20, muted, 800)
      context.textAlign = 'left'
    })
    drawPill(context, margin + 180, 1510, 646, 64, `${payload.stats.taskDelta >= 0 ? '+' : ''}${payload.stats.taskDelta} tasks compared with last week`, accent, `${accent}18`)
  } else if (slideIndex === 2) {
    text(context, 'Peak Productivity', margin, 260, 66, ink, 700, 'Fredoka')
    text(context, 'Window', margin, 332, 66, accent, 700, 'Fredoka')
    const chartBottom = 1220
    const chartHeight = 540
    const max = Math.max(1, ...payload.stats.days.map(day => day.activity))
    payload.stats.days.forEach((day, index) => {
      const barWidth = 96
      const x = margin + 10 + index * 132
      const barHeight = Math.max(35, day.activity / max * chartHeight)
      roundedRect(context, x, chartBottom - barHeight, barWidth, barHeight, 42)
      context.fillStyle = day.key === payload.stats.peakDay.key ? '#FF8A65' : `${accent}aa`
      context.fill()
      if (day.key === payload.stats.peakDay.key) {
        context.shadowColor = '#FF8A6580'
        context.shadowBlur = 30
        context.fill()
        context.shadowBlur = 0
      }
      context.textAlign = 'center'
      text(context, `${day.activity || ''}`, x + barWidth / 2, chartBottom - barHeight - 20, 24, ink, 700)
      text(context, day.shortLabel, x + barWidth / 2, chartBottom + 55, 21, muted, 700)
      context.textAlign = 'left'
    })
    roundedRect(context, margin, 1390, width - margin * 2, 225, 58)
    context.fillStyle = card
    context.fill()
    context.strokeStyle = `${accent}99`
    context.lineWidth = 4
    context.stroke()
    drawIcon(context, 'clock', margin + 35, 1445, 96, accent)
    text(context, `${payload.stats.peakDay.label} ${payload.stats.peakHourLabel}`, margin + 160, 1480, 36, accent, 700, 'Fredoka')
    text(context, `${payload.stats.peakWorkBlocks} work ${payload.stats.peakWorkBlocks === 1 ? 'block' : 'blocks'}`, margin + 160, 1545, 26, ink, 700)
  } else if (slideIndex === 3) {
    text(context, 'Streak & Rewards', margin, 245, 68, ink, 700, 'Fredoka')
    context.beginPath()
    context.arc(width / 2, 525, 210, 0, Math.PI * 2)
    context.fillStyle = '#f5b7001e'
    context.fill()
    context.strokeStyle = '#f5b70088'
    context.lineWidth = 5
    context.stroke()
    drawIcon(context, 'flame', width / 2 - 72, 400, 144, '#F5B700')
    context.textAlign = 'center'
    text(context, `${payload.stats.currentStreak} day streak`, width / 2, 650, 54, ink, 700, 'Fredoka')
    context.textAlign = 'left'
    const economy = [
      { title: 'XP GAINED', value: `+${payload.stats.xpGained}`, icon: 'check', color: accent },
      { title: 'COINS EARNED', value: `+${payload.stats.coinsEarned}`, icon: 'coin', color: '#F5B700' },
    ]
    economy.forEach((item, index) => {
      const x = margin + index * 476
      roundedRect(context, x, 700, 430, 250, 70)
      context.fillStyle = card
      context.fill()
      context.strokeStyle = `${item.color}99`
      context.lineWidth = 4
      context.stroke()
      drawIcon(context, item.icon, x + 36, 748, 82, item.color)
      text(context, item.title, x + 143, 790, 22, muted, 800)
      text(context, item.value, x + 143, 868, 48, ink, 700, 'Fredoka')
    })
    text(context, `ACHIEVEMENTS UNLOCKED  ·  ${payload.stats.achievements.length}`, margin, 1090, 22, '#F5B700', 800)
    payload.stats.achievements.forEach((achievement, index) => {
      const column = index % 7
      const row = Math.floor(index / 7)
      const x = margin + column * 132 + 38
      const centerY = 1200 + row * 145
      context.beginPath()
      context.arc(x, centerY, 53, 0, Math.PI * 2)
      context.fillStyle = '#f5b70020'
      context.fill()
      context.strokeStyle = '#f5b70088'
      context.lineWidth = 4
      context.stroke()
      drawIcon(context, achievement.icon3d, x - 34, centerY - 34, 68, '#F5B700')
    })
  } else if (slideIndex === 4) {
    context.save()
    context.translate(width / 2, 760)
    context.fillStyle = '#f5b70017'
    for (let ray = 0; ray < 30; ray++) {
      context.rotate(Math.PI / 15)
      context.beginPath()
      context.moveTo(0, -690)
      context.lineTo(26, -310)
      context.lineTo(-26, -310)
      context.fill()
    }
    context.restore()
    context.textAlign = 'center'
    const duckSize = 680
    context.drawImage(image, (width - duckSize) / 2, 340, duckSize, duckSize)
    roundedRect(context, margin + 38, 1085, width - (margin + 38) * 2, 420, 160)
    context.fillStyle = card
    context.fill()
    context.strokeStyle = '#F5B700a0'
    context.lineWidth = 5
    context.stroke()
    context.textAlign = 'center'
    text(context, payload.stats.persona, width / 2, 1230, 56, ink, 700, 'Fredoka')
    text(context, `LEVEL ${payload.stats.duckLevel}  ·  ${payload.profile.activeTitle || 'Hatchling'}`, width / 2, 1390, 24, '#F5B700', 800)
    context.textAlign = 'left'
  } else {
    text(context, 'Top 5 Subjects', margin, 270, 72, ink, 700, 'Fredoka')
    text(context, `TOTAL FOCUS · ${formatFocusTime(payload.stats.focusMinutes)}`, margin, 326, 26, muted, 700)
    if (payload.stats.topSubjects.length) {
      const maxMinutes = Math.max(1, ...payload.stats.topSubjects.map(subject => subject.minutes))
      payload.stats.topSubjects.forEach((subject, index) => {
        const x = margin
        const y = 390 + index * 235
        const rowWidth = width - margin * 2
        roundedRect(context, x, y, rowWidth, 190, 38)
        const row = context.createLinearGradient(x, y, x + rowWidth, y + 190)
        row.addColorStop(0, card)
        row.addColorStop(1, light ? '#f4efe6' : '#1c2231')
        context.fillStyle = row
        context.fill()
        context.strokeStyle = `${accent}88`
        context.lineWidth = 3
        context.stroke()
        context.beginPath()
        context.arc(x + 88, y + 76, 50, 0, Math.PI * 2)
        context.fillStyle = `${accent}25`
        context.fill()
        context.strokeStyle = `${accent}aa`
        context.lineWidth = 3
        context.stroke()
        context.textAlign = 'center'
        text(context, `${index + 1}`, x + 88, y + 88, 42, accent, 700, 'Fredoka')
        context.textAlign = 'left'
        text(context, subject.courseCode ? `${subject.courseCode} · ${subject.subject}` : subject.subject, x + 165, y + 62, 34, ink, 700, 'Fredoka', rowWidth - 230)
        text(context, `${formatFocusTime(subject.minutes)}  ·  ${subject.workBlocks} ${subject.workBlocks === 1 ? 'focus block' : 'focus blocks'}`, x + 165, y + 102, 20, muted, 600)
        text(context, `${subject.tasksCompleted} done  ·  ${subject.tasksListed} listed`, x + 165, y + 130, 18, muted, 600)
        roundedRect(context, x + 165, y + 150, rowWidth - 208, 18, 9)
        context.fillStyle = light ? '#1e222b18' : '#ffffff18'
        context.fill()
        roundedRect(context, x + 165, y + 150, (rowWidth - 208) * Math.max(.04, subject.minutes / maxMinutes), 18, 9)
        context.fillStyle = accent
        context.fill()
      })
    } else {
      drawIcon(context, 'focus', width / 2 - 56, 650, 112, accent)
      context.textAlign = 'center'
      text(context, 'No subject focus recorded', width / 2, 810, 30, ink, 600)
      context.textAlign = 'left'
    }
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('The story slide could not be encoded as PNG.')), 'image/png')
  })
}

export function downloadWrappedPng(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.style.position = 'fixed'
  link.style.left = '-10000px'
  link.href = url
  link.download = fileName
  document.body.append(link)
  link.click()
  window.setTimeout(() => {
    link.remove()
    URL.revokeObjectURL(url)
  }, 30_000)
}

