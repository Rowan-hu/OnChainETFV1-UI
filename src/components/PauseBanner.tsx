import { useReadContract } from 'wagmi'
import { AlertTriangle } from 'lucide-react'
import { CONTRACT_ADDRESSES } from '../contracts/addresses'
import OnChainETFRouterABI from '../contracts/abis/OnChainETFRouter.json'

/**
 * T064: 合约暂停状态检测和全局横幅
 */
export function PauseBanner() {
  const { data: isPaused } = useReadContract({
    address: CONTRACT_ADDRESSES.ROUTER,
    abi: OnChainETFRouterABI,
    functionName: 'paused',
  })

  if (!isPaused) {
    return null
  }

  return (
    <div className="bg-yellow-500/10 border-b border-yellow-500/20 py-2 px-4">
      <div className="container flex items-center justify-center gap-2 text-sm text-yellow-600 dark:text-yellow-400">
        <AlertTriangle className="h-4 w-4" />
        <span className="font-medium">合约已暂停</span>
        <span className="text-yellow-600/70 dark:text-yellow-400/70">
          - 铸造和赎回功能暂时不可用
        </span>
      </div>
    </div>
  )
}
