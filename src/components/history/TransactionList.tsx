import { useTranslation } from 'react-i18next'
import { History, Loader2 } from 'lucide-react'
import { TransactionItem } from './TransactionItem'
import type { TransactionRecord } from '../../hooks/useTransactionHistory'

interface TransactionListProps {
  transactions: TransactionRecord[]
  isLoading: boolean
}

/**
 * T058: 交易列表组件
 */
export function TransactionList({ transactions, isLoading }: TransactionListProps) {
  const { t } = useTranslation()

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
        <Loader2 className="h-8 w-8 animate-spin mb-4" />
        <p>{t('common.loading')}</p>
      </div>
    )
  }

  if (transactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
        <History className="h-12 w-12 mb-4 opacity-50" />
        <p className="text-lg">{t('history.noRecords')}</p>
        <p className="text-sm mt-1">{t('history.noRecordsDesc')}</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {transactions.map((tx) => (
        <TransactionItem key={tx.id} transaction={tx} />
      ))}
    </div>
  )
}
