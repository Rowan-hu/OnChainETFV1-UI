import { useTranslation } from 'react-i18next'
import { Wallet, Link2Off, RefreshCw } from 'lucide-react'
import { Button } from './Button'
import { Modal } from './Modal'
import { useConnectionInterrupt, type ConnectionInterruptState } from '../../hooks/useConnectionInterrupt'

interface ConnectionInterruptAlertProps {
  onReset?: () => void
}

/**
 * T067b: 连接中断提示组件
 * 当钱包断开或网络切换时显示提示
 */
export function ConnectionInterruptAlert({ onReset }: ConnectionInterruptAlertProps) {
  const { t } = useTranslation()

  const { isInterrupted, reason, resetInterrupt } = useConnectionInterrupt({
    onInterrupt: (state: ConnectionInterruptState) => {
      console.log('Connection interrupted:', state)
    },
    onReconnect: () => {
      console.log('Reconnected')
    },
  })

  const handleClose = () => {
    resetInterrupt()
    onReset?.()
  }

  if (!isInterrupted) {
    return null
  }

  const isWalletDisconnected = reason === 'wallet_disconnected'

  return (
    <Modal isOpen={isInterrupted} onClose={handleClose}>
      <div className="space-y-4">
        <div className="flex items-center gap-3 text-destructive">
          {isWalletDisconnected ? (
            <Wallet className="h-8 w-8" />
          ) : (
            <Link2Off className="h-8 w-8" />
          )}
          <h3 className="text-lg font-semibold">
            {isWalletDisconnected
              ? t('wallet.disconnectedTitle', '钱包已断开')
              : t('wallet.chainChangedTitle', '网络已切换')}
          </h3>
        </div>

        <p className="text-muted-foreground">
          {isWalletDisconnected
            ? t(
                'wallet.disconnectedDescription',
                '您的钱包连接已断开。任何进行中的操作已被取消。请重新连接钱包继续。'
              )
            : t(
                'wallet.chainChangedDescription',
                '您已切换到其他网络。任何进行中的操作已被取消。请切换回 Sepolia 测试网继续。'
              )}
        </p>

        <div className="flex flex-col gap-2">
          <Button onClick={handleClose} className="w-full">
            <RefreshCw className="h-4 w-4 mr-2" />
            {t('common.confirm', '确认')}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
