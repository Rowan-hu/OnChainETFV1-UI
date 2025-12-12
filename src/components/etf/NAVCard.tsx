import { TrendingUp, DollarSign, Coins } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardHeader, CardTitle } from '../common/Card'
import { Spinner } from '../common/Spinner'
import { formatUSD, formatTokenAmount, formatBlockNumber } from '../../lib/format'
import { useETFData } from '../../hooks/useETFData'
import { PRECISION } from '../../lib/constants'

/**
 * T028: NAV 卡片组件
 * 显示 NAV、总价值、总供应量、区块高度
 */
export function NAVCard() {
  const { t } = useTranslation()
  const { nav, totalValue, totalSupply, blockNumber, isLoading } = useETFData()

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex justify-center py-8">
          <Spinner />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-primary" />
          OnChainETF
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* NAV */}
        <div className="flex items-center justify-between p-3 rounded-lg bg-primary/5">
          <div className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-primary" />
            <span className="font-medium">{t('etf.nav')}</span>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold">{formatUSD(nav)}</div>
            {blockNumber && (
              <div className="text-xs text-muted-foreground">
                {formatBlockNumber(blockNumber)}
              </div>
            )}
          </div>
        </div>

        {/* 总价值 */}
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">{t('etf.totalValue')}</span>
          <span className="font-medium">{formatUSD(totalValue)}</span>
        </div>

        {/* 总供应量 */}
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground flex items-center gap-1">
            <Coins className="h-4 w-4" />
            {t('etf.totalSupply')}
          </span>
          <span className="font-medium">
            {formatTokenAmount(totalSupply, PRECISION.ETH)} ETF
          </span>
        </div>
      </CardContent>
    </Card>
  )
}
