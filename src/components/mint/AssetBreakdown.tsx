import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardHeader, CardTitle } from '../common/Card'
import { formatTokenAmount } from '../../lib/format'
import { PRECISION } from '../../lib/constants'

interface Asset {
  symbol: string
  address: string
  amount: bigint
  decimals: number
  weight: number // 百分比 0-100
  price?: bigint // USD价格，18位精度
}

interface AssetBreakdownProps {
  assets: Asset[]
  sharesAmount: bigint
  totalCost: bigint
  className?: string
}

/**
 * T040: 资产明细组件
 * 显示各资产数量、价格、占比
 */
export function AssetBreakdown({
  assets,
  sharesAmount,
  totalCost,
  className,
}: AssetBreakdownProps) {
  const { t } = useTranslation()

  if (sharesAmount === 0n || assets.length === 0) {
    return null
  }

  return (
    <Card className={className}>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{t('mint.breakdown')}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {/* 表头 */}
          <div className="grid grid-cols-4 text-xs text-muted-foreground pb-2 border-b border-border">
            <span>资产</span>
            <span className="text-right">数量</span>
            <span className="text-right">价值</span>
            <span className="text-right">占比</span>
          </div>

          {/* 资产列表 */}
          {assets.map((asset) => {
            const value = asset.price 
              ? (asset.amount * asset.price) / BigInt(10 ** asset.decimals)
              : 0n
            
            return (
              <div
                key={asset.address}
                className="grid grid-cols-4 text-sm items-center"
              >
                <span className="font-medium">{asset.symbol}</span>
                <span className="text-right font-mono">
                  {formatTokenAmount(asset.amount, asset.decimals)}
                </span>
                <span className="text-right font-mono text-muted-foreground">
                  ${formatTokenAmount(value, PRECISION.NAV)}
                </span>
                <span className="text-right text-muted-foreground">
                  {asset.weight.toFixed(1)}%
                </span>
              </div>
            )
          })}

          {/* 分隔线 */}
          <div className="border-t border-border pt-3">
            <div className="flex justify-between">
              <span className="text-muted-foreground">总计</span>
              <span className="font-mono font-medium">
                ${formatTokenAmount(totalCost, PRECISION.USDC)}
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
