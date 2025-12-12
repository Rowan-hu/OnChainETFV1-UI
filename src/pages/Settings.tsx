import { useTranslation } from 'react-i18next'
import i18n from '../i18n'
import { Card, CardContent, CardHeader, CardTitle } from '../components/common/Card'
import { Button } from '../components/common/Button'
import { useSettingsStore } from '../store/settings'
import { SLIPPAGE_OPTIONS, POLLING_OPTIONS } from '../lib/constants'
import { formatPercent } from '../lib/format'
import { cn } from '../lib/cn'

/**
 * T061: Settings 页面
 * 滑点、deadline、轮询间隔、主题、语言
 */
export function Settings() {
  const { t } = useTranslation()
  const {
    slippageBps,
    deadlineMinutes,
    pollingInterval,
    theme,
    language,
    professionalMode,
    setSlippage,
    setDeadline,
    setPollingInterval,
    setTheme,
    setLanguage,
    setProfessionalMode,
    resetToDefaults,
  } = useSettingsStore()

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <h1 className="text-2xl font-bold">{t('settings.title')}</h1>

      {/* 交易设置 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t('settings.transactionSettings')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* 滑点 */}
          <div className="space-y-2">
            <label className="text-sm font-medium">{t('settings.slippage')}</label>
            <div className="flex gap-2">
              {SLIPPAGE_OPTIONS.map((bps) => (
                <button
                  key={bps}
                  onClick={() => setSlippage(bps)}
                  className={cn(
                    'flex-1 rounded-md border py-2 text-sm transition-colors',
                    slippageBps === bps
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border hover:bg-accent'
                  )}
                >
                  {formatPercent(bps)}
                </button>
              ))}
            </div>
          </div>

          {/* Deadline */}
          <div className="space-y-2">
            <label className="text-sm font-medium">{t('settings.deadline')}</label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={deadlineMinutes}
                onChange={(e) => setDeadline(parseInt(e.target.value) || 20)}
                min={1}
                max={60}
                className="w-20 rounded-md border bg-background px-3 py-2 text-center"
              />
              <span className="text-sm text-muted-foreground">{t('common.minutes')}</span>
            </div>
          </div>

          {/* 轮询间隔 */}
          <div className="space-y-2">
            <label className="text-sm font-medium">{t('settings.polling')}</label>
            <div className="flex gap-2">
              {POLLING_OPTIONS.map((ms) => (
                <button
                  key={ms}
                  onClick={() => setPollingInterval(ms)}
                  className={cn(
                    'flex-1 rounded-md border py-2 text-sm transition-colors',
                    pollingInterval === ms
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border hover:bg-accent'
                  )}
                >
                  {ms / 1000}s
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* UI 设置 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t('settings.uiSettings')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* 主题 */}
          <div className="space-y-2">
            <label className="text-sm font-medium">{t('settings.theme')}</label>
            <div className="flex gap-2">
              {(['light', 'dark', 'system'] as const).map((themeOption) => (
                <button
                  key={themeOption}
                  onClick={() => setTheme(themeOption)}
                  className={cn(
                    'flex-1 rounded-md border py-2 text-sm transition-colors capitalize',
                    theme === themeOption
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border hover:bg-accent'
                  )}
                >
                  {themeOption === 'light' ? t('common.light') : themeOption === 'dark' ? t('common.dark') : t('common.system')}
                </button>
              ))}
            </div>
          </div>

          {/* 语言 */}
          <div className="space-y-2">
            <label className="text-sm font-medium">{t('settings.language')}</label>
            <div className="flex gap-2">
              {(['zh', 'en'] as const).map((l) => (
                <button
                  key={l}
                  onClick={() => {
                    setLanguage(l)
                    i18n.changeLanguage(l)
                  }}
                  className={cn(
                    'flex-1 rounded-md border py-2 text-sm transition-colors',
                    language === l
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border hover:bg-accent'
                  )}
                >
                  {l === 'zh' ? '中文' : 'English'}
                </button>
              ))}
            </div>
          </div>

          {/* 专业模式 */}
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium">{t('settings.professional')}</label>
              <p className="text-xs text-muted-foreground">{t('settings.professionalDesc')}</p>
            </div>
            <button
              onClick={() => setProfessionalMode(!professionalMode)}
              className={cn(
                'relative h-6 w-11 rounded-full transition-colors',
                professionalMode ? 'bg-primary' : 'bg-muted'
              )}
            >
              <span
                className={cn(
                  'absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform',
                  professionalMode && 'translate-x-5'
                )}
              />
            </button>
          </div>
        </CardContent>
      </Card>

      {/* 重置按钮 */}
      <Button variant="outline" className="w-full" onClick={resetToDefaults}>
        {t('settings.reset')}
      </Button>
    </div>
  )
}
