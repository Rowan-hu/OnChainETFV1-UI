import { Wallet, Coins } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAccountData } from '../../hooks/useAccountData'
import { formatTokenAmount, shortenAddress } from '../../lib/format'
import { Card, CardContent, CardHeader, CardTitle } from '../common/Card'
import { Spinner } from '../common/Spinner'
import { PRECISION } from '../../lib/constants'

/**
 * T024: 账户信息组件
 * 显示地址、网络、ETF 余额
 */
export function AccountInfo() {
  const { t } = useTranslation()
  const { address, isConnected, etfBalance, usdcBalance, isLoading } = useAccountData()

  if (!isConnected || !address) {
    return null
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <Wallet className="h-5 w-5" />
          {t('common.balance')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex justify-center py-4">
            <Spinner />
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{t('common.address')}</span>
              <span className="font-mono text-sm">{shortenAddress(address)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground flex items-center gap-1">
                <Coins className="h-4 w-4" />
                {t('common.etfShares')}
              </span>
              <span className="font-medium">
                {formatTokenAmount(etfBalance, PRECISION.ETH)} ETF
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">USDC</span>
              <span className="font-medium">
                {formatTokenAmount(usdcBalance, PRECISION.USDC)} USDC
              </span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
