import { Percent } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardHeader, CardTitle } from '../common/Card'
import { formatPercent } from '../../lib/format'
import { useETFData } from '../../hooks/useETFData'

/**
 * T030: 费率信息组件
 * 显示赎回费、管理费
 */
export function FeeInfo() {
  const { t } = useTranslation()
  const { redemptionFeeBps, managementFeeBps } = useETFData()

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Percent className="h-4 w-4" />
          {t('etf.feeInfo')}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">{t('etf.redemptionFee')}</span>
          <span className="font-medium">{formatPercent(Number(redemptionFeeBps))}</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">{t('etf.managementFee')}</span>
          <span className="font-medium">{formatPercent(Number(managementFeeBps))}</span>
        </div>
      </CardContent>
    </Card>
  )
}
