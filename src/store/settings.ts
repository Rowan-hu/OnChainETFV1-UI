import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  DEFAULT_SLIPPAGE_BPS,
  DEFAULT_DEADLINE_MINUTES,
  DEFAULT_POLLING_INTERVAL,
} from '../lib/constants'

export type Theme = 'light' | 'dark' | 'system'
export type Language = 'en' | 'zh'

interface SettingsState {
  // 交易设置
  slippageBps: number
  deadlineMinutes: number
  
  // 轮询设置
  pollingInterval: number
  
  // UI 设置
  theme: Theme
  language: Language
  
  // 专业模式
  professionalMode: boolean
  
  // Actions
  setSlippage: (bps: number) => void
  setDeadline: (minutes: number) => void
  setPollingInterval: (ms: number) => void
  setTheme: (theme: Theme) => void
  setLanguage: (lang: Language) => void
  setProfessionalMode: (enabled: boolean) => void
  resetToDefaults: () => void
}

const defaultSettings = {
  slippageBps: DEFAULT_SLIPPAGE_BPS,
  deadlineMinutes: DEFAULT_DEADLINE_MINUTES,
  pollingInterval: DEFAULT_POLLING_INTERVAL,
  theme: 'system' as Theme,
  language: 'zh' as Language,
  professionalMode: false,
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...defaultSettings,
      
      setSlippage: (bps) => set({ slippageBps: bps }),
      setDeadline: (minutes) => set({ deadlineMinutes: minutes }),
      setPollingInterval: (ms) => set({ pollingInterval: ms }),
      setTheme: (theme) => set({ theme }),
      setLanguage: (lang) => set({ language: lang }),
      setProfessionalMode: (enabled) => set({ professionalMode: enabled }),
      resetToDefaults: () => set(defaultSettings),
    }),
    {
      name: 'onchain-etf-settings',
    }
  )
)
