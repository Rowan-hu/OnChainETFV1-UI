import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardHeader, CardTitle } from '../common/Card'
import { formatTokenAmount, formatPercent } from '../../lib/format'
import { useSettingsStore } from '../../store/settings'
import { PRECISION } from '../../lib/constants'

interface QuotePreviewProps {
  estimatedCost: bigint
  sharesAmount: bigint
}

/**
 * T039: 报价预览组件
 * USDC 成本、滑点、deadline
 */
export function QuotePreview({ estimatedCost, sharesAmount }: QuotePreviewProps) {
  const { t } = useTranslation()
  const slippageBps = useSettingsStore((s) => s.slippageBps)
  const deadlineMinutes = useSettingsStore((s) => s.deadlineMinutes)

  if (sharesAmount === 0n) {
    return null
  }

  // 计算滑点后的最大成本
  const maxCost = (estimatedCost * BigInt(PRECISION.BPS + slippageBps)) / BigInt(PRECISION.BPS)

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{t('mint.cost')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* 预估成本 */}
        <div className="flex justify-between">
          <span className="text-muted-foreground">预估成本</span>
          <span className="font-mono font-medium">
            {formatTokenAmount(estimatedCost, PRECISION.USDC)} USDC
          </span>
        </div>

        {/* 最大成本（含滑点）*/}
        <div className="flex justify-between">
          <span className="text-muted-foreground">最大成本（含滑点）</span>
          <span className="font-mono">
            {formatTokenAmount(maxCost, PRECISION.USDC)} USDC
          </span>
        </div>

        {/* 滑点设置 */}
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">{t('common.slippage')}</span>
          <span>{formatPercent(slippageBps)}</span>
        </div>

        {/* 截止时间 */}
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">{t('common.deadline')}</span>
          <span>{deadlineMinutes} 分钟</span>
        </div>
      </CardContent>
    </Card>
  )
}
