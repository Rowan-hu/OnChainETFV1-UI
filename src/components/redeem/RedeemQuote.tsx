import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardHeader, CardTitle } from '../common/Card'
import { formatTokenAmount, formatPercent } from '../../lib/format'
import { useSettingsStore } from '../../store/settings'
import { useETFData } from '../../hooks/useETFData'
import { PRECISION } from '../../lib/constants'

interface RedeemQuoteProps {
  estimatedOutput: bigint
  sharesAmount: bigint
  outputToken: 'USDC' | 'ETH'
}

/**
 * T048: 赎回报价组件
 * 预估输出、费用、滑点
 */
export function RedeemQuote({ estimatedOutput, sharesAmount, outputToken }: RedeemQuoteProps) {
  const { t } = useTranslation()
  const slippageBps = useSettingsStore((s) => s.slippageBps)
  const deadlineMinutes = useSettingsStore((s) => s.deadlineMinutes)
  const { redemptionFeeBps } = useETFData()

  if (sharesAmount === 0n) {
    return null
  }

  // 计算滑点后的最小输出
  const minOutput = (estimatedOutput * BigInt(PRECISION.BPS - slippageBps)) / BigInt(PRECISION.BPS)
  
  // 输出代币精度
  const outputDecimals = outputToken === 'USDC' ? PRECISION.USDC : PRECISION.ETH

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{t('redeem.output')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* 预估输出 */}
        <div className="flex justify-between">
          <span className="text-muted-foreground">预估获得</span>
          <span className="font-mono font-medium">
            {formatTokenAmount(estimatedOutput, outputDecimals)} {outputToken}
          </span>
        </div>

        {/* 最小输出（含滑点）*/}
        <div className="flex justify-between">
          <span className="text-muted-foreground">最小获得（含滑点）</span>
          <span className="font-mono">
            {formatTokenAmount(minOutput, outputDecimals)} {outputToken}
          </span>
        </div>

        {/* 赎回费 */}
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">{t('etf.redemptionFee')}</span>
          <span>{formatPercent(Number(redemptionFeeBps))}</span>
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
