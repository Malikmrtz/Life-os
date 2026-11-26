import {
  Apple,
  Bike,
  BookOpen,
  Briefcase,
  Coffee,
  Droplets,
  Dumbbell,
  Footprints,
  GraduationCap,
  HeartPulse,
  Leaf,
  Lightbulb,
  Moon,
  Music,
  PenLine,
  Shapes,
  Smile,
  Sunrise,
  Target,
  User,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import type { AccentKey, Category, Priority } from '../types'

export const CATEGORY_META: Record<Category, { label: string; color: string; Icon: LucideIcon }> = {
  personal: { label: 'Personal', color: '#A3E6B2', Icon: User },
  work: { label: 'Work', color: '#8FB8E8', Icon: Briefcase },
  health: { label: 'Health', color: '#E8907E', Icon: HeartPulse },
  finance: { label: 'Finance', color: '#D6B77A', Icon: Wallet },
  learning: { label: 'Learning', color: '#B9A3E8', Icon: GraduationCap },
  other: { label: 'Other', color: '#9AA79E', Icon: Shapes },
}

export const PRIORITY_META: Record<Priority, { label: string; color: string }> = {
  low: { label: 'Low', color: '#9AA79E' },
  medium: { label: 'Medium', color: '#D6B77A' },
  high: { label: 'High', color: '#E8907E' },
}

export const HABIT_ICONS: Record<string, { label: string; Icon: LucideIcon }> = {
  exercise: { label: 'Exercise', Icon: Dumbbell },
  read: { label: 'Read', Icon: BookOpen },
  water: { label: 'Water', Icon: Droplets },
  walk: { label: 'Walk', Icon: Footprints },
  learn: { label: 'Learn', Icon: Lightbulb },
  wake: { label: 'Wake up', Icon: Sunrise },
  sleep: { label: 'Sleep', Icon: Moon },
  meditate: { label: 'Meditate', Icon: Leaf },
  eat: { label: 'Eat well', Icon: Apple },
  write: { label: 'Write', Icon: PenLine },
  music: { label: 'Music', Icon: Music },
  bike: { label: 'Cycle', Icon: Bike },
  coffee: { label: 'Coffee', Icon: Coffee },
  mood: { label: 'Mood', Icon: Smile },
  target: { label: 'Other', Icon: Target },
}

export function habitIcon(key: string): LucideIcon {
  return (HABIT_ICONS[key] ?? HABIT_ICONS.target).Icon
}

export const ACCENTS: Record<AccentKey, { label: string; rgb: string; hex: string }> = {
  mint: { label: 'Mint', rgb: '163 230 178', hex: '#A3E6B2' },
  gold: { label: 'Gold', rgb: '214 183 122', hex: '#D6B77A' },
  sky: { label: 'Sky', rgb: '143 200 232', hex: '#8FC8E8' },
  rose: { label: 'Rose', rgb: '232 160 168', hex: '#E8A0A8' },
  lilac: { label: 'Lilac', rgb: '185 163 232', hex: '#B9A3E8' },
}

export function applyAccent(key: AccentKey) {
  document.documentElement.style.setProperty('--accent', ACCENTS[key].rgb)
}

export const CURRENCIES: { code: string; label: string }[] = [
  { code: 'USD', label: 'US dollar (USD)' },
  { code: 'EUR', label: 'Euro (EUR)' },
  { code: 'GBP', label: 'British pound (GBP)' },
  { code: 'DKK', label: 'Danish krone (DKK)' },
  { code: 'SEK', label: 'Swedish krona (SEK)' },
  { code: 'NOK', label: 'Norwegian krone (NOK)' },
  { code: 'CHF', label: 'Swiss franc (CHF)' },
  { code: 'CAD', label: 'Canadian dollar (CAD)' },
  { code: 'AUD', label: 'Australian dollar (AUD)' },
  { code: 'NZD', label: 'New Zealand dollar (NZD)' },
  { code: 'JPY', label: 'Japanese yen (JPY)' },
  { code: 'INR', label: 'Indian rupee (INR)' },
  { code: 'PLN', label: 'Polish zloty (PLN)' },
  { code: 'CZK', label: 'Czech koruna (CZK)' },
  { code: 'BRL', label: 'Brazilian real (BRL)' },
  { code: 'MXN', label: 'Mexican peso (MXN)' },
  { code: 'ZAR', label: 'South African rand (ZAR)' },
]
