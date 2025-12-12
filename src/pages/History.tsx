import { useTranslation } from 'react-i18next'
import { useAccount } from 'wagmi'
import { useQueryClient } from '@tanstack/react-query'
import { RefreshCw, Wallet } from 'lucide-react'
import { TransactionList } from '../components/history'
import { useTransactionHistory } from '../hooks/useTransactionHistory'
import { Button } from '../components/common'

/**
 * T060: History 页面
 * 显示用户的铸造/赎回交易历史
 */
export function History() {
  const { t } = useTranslation()
  const { isConnected, address } = useAccount()
  const queryClient = useQueryClient()
  const { transactions, isLoading, refetch } = useTransactionHistory()

  // 强制刷新：清除缓存并重新获取
  const handleRefresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['transactionHistory', address] })
    refetch()
  }

  if (!isConnected) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
        <Wallet className="h-16 w-16 mb-4 opacity-50" />
        <p className="text-lg font-medium">{t('history.connectWallet')}</p>
        <p className="text-sm mt-1">{t('history.connectWalletDesc')}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 页头 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t('nav.history')}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {t('history.autoUpdate')}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={isLoading}
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
          {t('history.refresh')}
        </Button>
      </div>

      {/* 交易列表 */}
      <TransactionList transactions={transactions} isLoading={isLoading} />
    </div>
  )
}
