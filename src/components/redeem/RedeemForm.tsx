import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardHeader, CardTitle } from '../common/Card'
import { useAccountData } from '../../hooks/useAccountData'
import { formatTokenAmount } from '../../lib/format'
import { validateSharesInput } from '../../lib/validation'
import { PRECISION } from '../../lib/constants'

interface RedeemFormProps {
  onSharesChange: (amount: string) => void
  sharesAmount: bigint
  isLoadingPreview: boolean
}

/**
 * T046: 赎回表单组件
 * 份额输入、模式切换
 */
export function RedeemForm({ onSharesChange, sharesAmount, isLoadingPreview }: RedeemFormProps) {
  const { t } = useTranslation()
  const { etfBalance, isConnected } = useAccountData()
  
  const [inputValue, setInputValue] = useState('')
  const [error, setError] = useState<string | undefined>()

  const handleInputChange = (value: string) => {
    setInputValue(value)
    
    // 验证输入
    const validation = validateSharesInput(value, etfBalance, PRECISION.ETH)
    setError(validation.error)
    
    // 更新父组件份额
    onSharesChange(value)
  }

  const handleMax = () => {
    const maxValue = formatTokenAmount(etfBalance, PRECISION.ETH, 18)
    setInputValue(maxValue)
    onSharesChange(maxValue)
    setError(undefined)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('redeem.title')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 份额输入 */}
        <div className="space-y-2">
          <div className="flex justify-between">
            <label className="text-sm font-medium">{t('redeem.shares')}</label>
            <button
              onClick={handleMax}
              className="text-xs text-primary hover:underline"
              disabled={!isConnected}
            >
              {t('common.max')}
            </button>
          </div>
          <div className="relative">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => handleInputChange(e.target.value)}
              placeholder="0.0"
              className="w-full rounded-md border bg-background px-3 py-2 text-lg font-mono focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
              ETF
            </span>
          </div>
          {error && (
            <p className="text-sm text-destructive">{error}</p>
          )}
        </div>

        {/* ETF 余额显示 */}
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">ETF {t('common.balance')}</span>
          <span className="font-mono">
            {formatTokenAmount(etfBalance, PRECISION.ETH)} ETF
          </span>
        </div>

        {/* 加载状态 */}
        {isLoadingPreview && sharesAmount > 0n && (
          <div className="text-center text-sm text-muted-foreground">
            正在计算报价...
          </div>
        )}
      </CardContent>
    </Card>
  )
}
