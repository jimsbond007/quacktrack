import {
  Award, Bell, BellRing, Bird, BookOpen, Calendar, CalendarDays, CheckCircle2, CircleDollarSign,
  Clock3, CloudOff, Coins, Crown, Droplet, Flame, Heart, Home, Moon, MoonStar, Music, Palette,
  RotateCcw, ShieldCheck, Shirt, ShoppingBag, Sparkles, Sun, Timer, Trash2, UserRound,
  type LucideIcon,
} from 'lucide-react'
import manifest from '../data/icon3dManifest.json'
import type { Icon3DName } from '../data/icon3d'

const glyphs: Record<string, LucideIcon> = {
  House: Home,
  CalendarDays,
  Bird,
  ShoppingBag,
  Sparkles,
  Coins,
  CircleDollarSign,
  Bell,
  UserRound,
  Flame,
  CircleCheck: CheckCircle2,
  CalendarCheck: Calendar,
  BellRing,
  Droplets: Droplet,
  Moon,
  Trash2,
  RotateCcw,
  Sparkle: Sparkles,
  NotebookPen: BookOpen,
  Timer,
  Award,
  Shirt,
  Music2: Music,
  CloudOff,
  Crown,
  ScrollText: BookOpen,
  Palette,
  ShieldCheck,
  Clock3,
  Heart,
  Sun,
  MoonStar,
}

export default function Icon3D({ name, size = 32, label, className = '' }: { name: Icon3DName; size?: number; label?: string; className?: string }) {
  const definition = manifest[name]
  const Glyph = glyphs[definition.glyph] ?? Sparkles
  return <span
    className={`icon3d icon3d-${definition.tone} ${className}`}
    style={{ width: size, height: size }}
    role={label ? 'img' : undefined}
    aria-label={label}
    aria-hidden={label ? undefined : true}
    data-icon3d={name}
  >
    <span className="icon3d-gloss"/>
    <Glyph aria-hidden="true"/>
  </span>
}
