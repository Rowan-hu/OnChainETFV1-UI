import { RefreshCw, AlertCircle, CheckCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardHeader, CardTitle } from '../common/Card'
import { formatPercent, formatTimeRemaining } from '../../lib/format'
import { useETFData } from '../../hooks/useETFData'

/**
 * T031: 再平衡状态组件
 * 显示偏差、是否需要、剩余时间
 */
export function RebalanceStatus() {
  const { t } = useTranslation()
  const { rebalance } = useETFData()

  const StatusIcon = rebalance.needed ? AlertCircle : CheckCircle
  const statusColor = rebalance.needed ? 'text-yellow-500' : 'text-green-500'

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <RefreshCw className="h-4 w-4" />
          {t('etf.rebalance')}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* 状态 */}
        <div className="flex items-center gap-2">
          <StatusIcon className={`h-5 w-5 ${statusColor}`} />
          <span className={`font-medium ${statusColor}`}>
            {rebalance.needed ? t('etf.rebalanceNeeded') : '无需再平衡'}
          </span>
        </div>

        {/* 详细信息 */}
        <div className="space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">{t('etf.maxDeviation')}</span>
            <span className="font-medium">
              {formatPercent(Number(rebalance.maxDeviation))}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">{t('etf.timeRemaining')}</span>
            <span className="font-medium">
              {formatTimeRemaining(Number(rebalance.timeRemaining))}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
