import { useTranslation } from 'react-i18next'
import { ArrowUpRight, ArrowDownLeft, ExternalLink } from 'lucide-react'
import { formatTokenAmount, shortenHash } from '../../lib/format'
import { getEtherscanUrl } from '../../contracts/addresses'
import { PRECISION } from '../../lib/constants'
import type { TransactionRecord } from '../../hooks/useTransactionHistory'

interface TransactionItemProps {
  transaction: TransactionRecord
}

/**
 * T059: 交易项组件
 * 类型、金额、时间、哈希链接
 */
export function TransactionItem({ transaction }: TransactionItemProps) {
  const { t } = useTranslation()
  const isMint = transaction.type === 'mint'

  return (
    <div className="flex items-center justify-between p-4 bg-card border border-border rounded-lg hover:bg-muted/50 transition-colors">
      {/* 左侧：类型图标和信息 */}
      <div className="flex items-center gap-4">
        <div
          className={`p-2 rounded-full ${
            isMint ? 'bg-green-500/10 text-green-500' : 'bg-orange-500/10 text-orange-500'
          }`}
        >
          {isMint ? (
            <ArrowDownLeft className="h-5 w-5" />
          ) : (
            <ArrowUpRight className="h-5 w-5" />
          )}
        </div>

        <div>
          <div className="font-medium">
            {isMint ? t('nav.mint') : t('nav.redeem')}
          </div>
          <div className="text-sm text-muted-foreground">
            {t('history.block')} #{transaction.blockNumber.toString()}
          </div>
        </div>
      </div>

      {/* 中间：份额信息 */}
      <div className="text-right">
        <div className="font-mono font-medium">
          {isMint ? '+' : '-'}{formatTokenAmount(transaction.shares, PRECISION.NAV)} ETF
        </div>
        {isMint && transaction.nav && (
          <div className="text-sm text-muted-foreground">
            NAV: ${formatTokenAmount(transaction.nav, PRECISION.NAV)}
          </div>
        )}
        {!isMint && transaction.fee !== undefined && transaction.fee > 0n && (
          <div className="text-sm text-muted-foreground">
            {t('history.basketRedeem')}
          </div>
        )}
        {!isMint && transaction.fee === 0n && transaction.amounts === undefined && (
          <div className="text-sm text-muted-foreground">
            {t('history.routerRedeem')}
          </div>
        )}
      </div>

      {/* 右侧：交易链接 */}
      <a
        href={getEtherscanUrl('tx', transaction.txHash)}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors ml-4"
      >
        {shortenHash(transaction.txHash)}
        <ExternalLink className="h-3.5 w-3.5" />
      </a>
    </div>
  )
}
