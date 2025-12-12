import { useTranslation } from 'react-i18next'
import { Loader2, CheckCircle, XCircle, ExternalLink } from 'lucide-react'
import { getEtherscanUrl } from '../../contracts/addresses'

export type TxStatus = 'idle' | 'pending' | 'confirming' | 'success' | 'failed'

interface TransactionStatusProps {
  status: TxStatus
  hash?: string
  error?: string
  successMessage?: string
  className?: string
}

/**
 * T018b: TransactionStatus组件
 * 显示交易状态：pending、confirming、success、failed
 */
export function TransactionStatus({
  status,
  hash,
  error,
  successMessage,
  className,
}: TransactionStatusProps) {
  const { t } = useTranslation()

  if (status === 'idle') return null

  const statusConfig = {
    pending: {
      icon: <Loader2 className="h-5 w-5 animate-spin text-blue-500" />,
      text: t('tx.pending'),
      bg: 'bg-blue-500/10 border-blue-500/20',
      textColor: 'text-blue-500',
    },
    confirming: {
      icon: <Loader2 className="h-5 w-5 animate-spin text-yellow-500" />,
      text: t('tx.confirming'),
      bg: 'bg-yellow-500/10 border-yellow-500/20',
      textColor: 'text-yellow-500',
    },
    success: {
      icon: <CheckCircle className="h-5 w-5 text-green-500" />,
      text: successMessage || t('tx.success'),
      bg: 'bg-green-500/10 border-green-500/20',
      textColor: 'text-green-500',
    },
    failed: {
      icon: <XCircle className="h-5 w-5 text-red-500" />,
      text: error || t('tx.failed'),
      bg: 'bg-red-500/10 border-red-500/20',
      textColor: 'text-red-500',
    },
  }

  const config = statusConfig[status]

  return (
    <div
      className={`flex items-center justify-between p-3 rounded-lg border ${config.bg} ${className}`}
    >
      <div className="flex items-center gap-3">
        {config.icon}
        <span className={`text-sm font-medium ${config.textColor}`}>
          {config.text}
        </span>
      </div>

      {hash && (
        <a
          href={getEtherscanUrl('tx', hash)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          {t('tx.viewOnExplorer')}
          <ExternalLink className="h-3 w-3" />
        </a>
      )}
    </div>
  )
}
