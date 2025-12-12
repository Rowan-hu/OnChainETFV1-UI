import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Wifi, WifiOff, AlertCircle, CheckCircle2 } from 'lucide-react'
import { cn } from '../../lib/cn'

type RPCState = 'connected' | 'connecting' | 'error' | 'switching'

interface RPCStatusProps {
  className?: string
  showAlways?: boolean
}

/**
 * T067: RPC 连接状态组件
 * 显示当前 RPC 端点状态，支持容灾切换提示
 */
export function RPCStatus({ className, showAlways = false }: RPCStatusProps) {
  const { t } = useTranslation()
  const [state, setState] = useState<RPCState>('connected')
  const [lastError, setLastError] = useState<string | null>(null)

  // 监听 RPC 错误（通过全局事件或 wagmi 状态）
  useEffect(() => {
    const handleOnline = () => {
      setState('connected')
      setLastError(null)
    }

    const handleOffline = () => {
      setState('error')
      setLastError('Network offline')
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    // 初始状态
    if (!navigator.onLine) {
      setState('error')
      setLastError('Network offline')
    }

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  // 只有错误或切换状态时显示（除非 showAlways）
  if (!showAlways && state === 'connected') {
    return null
  }

  const stateConfig = {
    connected: {
      icon: CheckCircle2,
      color: 'text-green-500',
      bgColor: 'bg-green-500/10',
      borderColor: 'border-green-500/20',
      label: t('rpc.connected', '已连接'),
    },
    connecting: {
      icon: Wifi,
      color: 'text-yellow-500',
      bgColor: 'bg-yellow-500/10',
      borderColor: 'border-yellow-500/20',
      label: t('rpc.connecting', '连接中...'),
    },
    error: {
      icon: WifiOff,
      color: 'text-destructive',
      bgColor: 'bg-destructive/10',
      borderColor: 'border-destructive/20',
      label: t('rpc.error', '连接失败'),
    },
    switching: {
      icon: AlertCircle,
      color: 'text-yellow-500',
      bgColor: 'bg-yellow-500/10',
      borderColor: 'border-yellow-500/20',
      label: t('rpc.switching', '切换 RPC...'),
    },
  }

  const config = stateConfig[state]
  const Icon = config.icon

  return (
    <div
      className={cn(
        'flex items-center gap-2 px-3 py-1.5 rounded-full text-xs border',
        config.bgColor,
        config.borderColor,
        className
      )}
    >
      <Icon className={cn('h-3.5 w-3.5', config.color)} />
      <span className={config.color}>{config.label}</span>
      {lastError && state === 'error' && (
        <span className="text-muted-foreground">({lastError})</span>
      )}
    </div>
  )
}

/**
 * RPC 错误横幅
 * 全局显示 RPC 连接问题
 */
export function RPCErrorBanner() {
  const { t } = useTranslation()
  const [isOffline, setIsOffline] = useState(!navigator.onLine)

  useEffect(() => {
    const handleOnline = () => setIsOffline(false)
    const handleOffline = () => setIsOffline(true)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  if (!isOffline) {
    return null
  }

  return (
    <div className="bg-destructive/10 border-b border-destructive/20 py-2 text-center text-sm text-destructive flex items-center justify-center gap-2">
      <WifiOff className="h-4 w-4" />
      {t('rpc.offline', '网络连接已断开，请检查网络设置')}
    </div>
  )
}
