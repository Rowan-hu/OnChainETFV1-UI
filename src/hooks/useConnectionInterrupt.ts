import { useEffect, useRef, useState, useCallback } from 'react'
import { useAccount, useChainId } from 'wagmi'

export interface ConnectionInterruptState {
  isInterrupted: boolean
  reason: 'wallet_disconnected' | 'chain_changed' | null
  previousAddress: `0x${string}` | null
  previousChainId: number | null
}

interface UseConnectionInterruptOptions {
  onInterrupt?: (state: ConnectionInterruptState) => void
  onReconnect?: () => void
}

/**
 * T067b: 网络/钱包切换中断处理 Hook
 * 监听钱包断开和链切换事件，取消进行中的操作
 */
export function useConnectionInterrupt(options: UseConnectionInterruptOptions = {}) {
  const { address, isConnected } = useAccount()
  const chainId = useChainId()

  const [state, setState] = useState<ConnectionInterruptState>({
    isInterrupted: false,
    reason: null,
    previousAddress: null,
    previousChainId: null,
  })

  // 保存之前的状态
  const prevAddressRef = useRef<`0x${string}` | null>(null)
  const prevChainIdRef = useRef<number | null>(null)
  const wasConnectedRef = useRef(false)

  // 重置中断状态
  const resetInterrupt = useCallback(() => {
    setState({
      isInterrupted: false,
      reason: null,
      previousAddress: null,
      previousChainId: null,
    })
  }, [])

  // 监听钱包断开
  useEffect(() => {
    // 如果之前已连接，现在断开了
    if (wasConnectedRef.current && !isConnected) {
      const newState: ConnectionInterruptState = {
        isInterrupted: true,
        reason: 'wallet_disconnected',
        previousAddress: prevAddressRef.current,
        previousChainId: prevChainIdRef.current,
      }
      setState(newState)
      options.onInterrupt?.(newState)
    }

    // 如果之前断开，现在连接了
    if (!wasConnectedRef.current && isConnected) {
      options.onReconnect?.()
      resetInterrupt()
    }

    wasConnectedRef.current = isConnected
    if (address) {
      prevAddressRef.current = address
    }
  }, [isConnected, address, options, resetInterrupt])

  // 监听链切换
  useEffect(() => {
    // 如果链 ID 改变了（且之前有值）
    if (prevChainIdRef.current !== null && chainId !== prevChainIdRef.current) {
      const newState: ConnectionInterruptState = {
        isInterrupted: true,
        reason: 'chain_changed',
        previousAddress: prevAddressRef.current,
        previousChainId: prevChainIdRef.current,
      }
      setState(newState)
      options.onInterrupt?.(newState)
    }

    if (chainId) {
      prevChainIdRef.current = chainId
    }
  }, [chainId, options])

  return {
    ...state,
    resetInterrupt,
  }
}
