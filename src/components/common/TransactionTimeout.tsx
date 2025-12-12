import { useState, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { Clock, AlertTriangle, ExternalLink } from 'lucide-react'
import { Button } from './Button'
import { Modal } from './Modal'

interface TransactionTimeoutProps {
  hash?: `0x${string}`
  isPending: boolean
  timeoutMs?: number
  onSpeedUp?: () => void
  onCancel?: () => void
}

/**
 * T067a: 交易超时检测组件
 * 当交易在 mempool 中等待超时时提示用户
 */
export function TransactionTimeout({
  hash,
  isPending,
  timeoutMs = 60000, // 默认 60 秒
  onSpeedUp,
  onCancel,
}: TransactionTimeoutProps) {
  const { t } = useTranslation()
  const [isTimeout, setIsTimeout] = useState(false)
  const [elapsedTime, setElapsedTime] = useState(0)
  const [showModal, setShowModal] = useState(false)

  // 计时器
  useEffect(() => {
    if (!isPending || !hash) {
      setElapsedTime(0)
      setIsTimeout(false)
      return
    }

    const startTime = Date.now()
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime
      setElapsedTime(elapsed)

      if (elapsed >= timeoutMs && !isTimeout) {
        setIsTimeout(true)
        setShowModal(true)
      }
    }, 1000)

    return () => clearInterval(interval)
  }, [isPending, hash, timeoutMs, isTimeout])

  // 格式化时间
  const formatTime = useCallback((ms: number) => {
    const seconds = Math.floor(ms / 1000)
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = seconds % 60
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`
  }, [])

  // Etherscan 链接
  const getExplorerUrl = useCallback((txHash: string) => {
    return `https://sepolia.etherscan.io/tx/${txHash}`
  }, [])

  if (!isPending || !hash) {
    return null
  }

  return (
    <>
      {/* 等待时间指示器 */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Clock className="h-4 w-4 animate-pulse" />
        <span>
          {t('tx.waitingTime', '等待时间')}: {formatTime(elapsedTime)}
        </span>
        {isTimeout && (
          <span className="text-yellow-600 flex items-center gap-1">
            <AlertTriangle className="h-4 w-4" />
            {t('tx.timeout', '超时')}
          </span>
        )}
      </div>

      {/* 超时提示弹窗 */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)}>
        <div className="space-y-4">
          <div className="flex items-center gap-3 text-yellow-600">
            <AlertTriangle className="h-8 w-8" />
            <h3 className="text-lg font-semibold">
              {t('tx.timeoutTitle', '交易等待超时')}
            </h3>
          </div>

          <p className="text-muted-foreground">
            {t(
              'tx.timeoutDescription',
              '您的交易已在 mempool 中等待超过 1 分钟。这可能是由于 Gas 价格过低导致的。'
            )}
          </p>

          <div className="p-3 rounded-md bg-muted text-sm">
            <p className="font-mono break-all">{hash}</p>
          </div>

          <div className="flex flex-col gap-2">
            {onSpeedUp && (
              <Button onClick={onSpeedUp} className="w-full">
                {t('tx.speedUp', '加速交易（提高 Gas）')}
              </Button>
            )}
            
            {onCancel && (
              <Button 
                variant="outline" 
                onClick={onCancel} 
                className="w-full"
              >
                {t('tx.cancelTx', '取消交易')}
              </Button>
            )}

            <a
              href={getExplorerUrl(hash)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 text-sm text-primary hover:underline"
            >
              <ExternalLink className="h-4 w-4" />
              {t('tx.viewOnExplorer', '在浏览器中查看')}
            </a>
          </div>

          <Button 
            variant="ghost" 
            onClick={() => setShowModal(false)}
            className="w-full"
          >
            {t('tx.continueWaiting', '继续等待')}
          </Button>
        </div>
      </Modal>
    </>
  )
}
