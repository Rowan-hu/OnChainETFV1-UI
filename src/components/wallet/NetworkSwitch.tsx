import { useChainId, useSwitchChain } from 'wagmi'
import { AlertTriangle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '../common/Button'
import { defaultChain } from '../../wagmi.config'

/**
 * T023: 网络切换组件
 * 检测非 Sepolia 网络并提供切换按钮
 */
export function NetworkSwitch() {
  const { t } = useTranslation()
  const chainId = useChainId()
  const { switchChain, isPending } = useSwitchChain()

  const isWrongNetwork = chainId !== defaultChain.id

  if (!isWrongNetwork) {
    return null
  }

  return (
    <div className="flex items-center gap-3 rounded-lg border border-destructive/50 bg-destructive/10 p-4">
      <AlertTriangle className="h-5 w-5 text-destructive" />
      <div className="flex-1">
        <p className="text-sm font-medium text-destructive">
          {t('wallet.wrongNetwork')}
        </p>
        <p className="text-xs text-muted-foreground">
          请切换到 Sepolia 测试网以使用此应用
        </p>
      </div>
      <Button
        variant="destructive"
        size="sm"
        loading={isPending}
        onClick={() => switchChain({ chainId: defaultChain.id })}
      >
        {t('wallet.switchNetwork')}
      </Button>
    </div>
  )
}
