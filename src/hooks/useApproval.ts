import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi'
import { useEffect } from 'react'
import { type Address } from 'viem'
import ERC20ABI from '../contracts/abis/ERC20.json'
import { MAX_UINT256 } from '../lib/constants'

/**
 * T036: useApproval Hook
 * ERC20 授权检查与执行
 */
export function useApproval(tokenAddress: Address, spenderAddress: Address) {
  const { address } = useAccount()

  // 查询当前授权额度
  const {
    data: allowance,
    isLoading: isLoadingAllowance,
    refetch: refetchAllowance,
  } = useReadContract({
    address: tokenAddress,
    abi: ERC20ABI,
    functionName: 'allowance',
    args: address ? [address, spenderAddress] : undefined,
    query: {
      enabled: !!address,
    },
  })

  // 授权交易
  const {
    data: approveHash,
    writeContract: approve,
    isPending: isApproving,
    error: approveError,
  } = useWriteContract()

  // 等待授权确认
  const { isLoading: isWaitingApproval, isSuccess: isApproved } = useWaitForTransactionReceipt({
    hash: approveHash,
  })

  // 授权成功后自动刷新额度
  useEffect(() => {
    if (isApproved) {
      refetchAllowance()
    }
  }, [isApproved, refetchAllowance])

  // 检查是否需要授权
  const needsApproval = (requiredAmount: bigint): boolean => {
    if (!allowance) return true
    return (allowance as bigint) < requiredAmount
  }

  // 执行精确额度授权
  const approveExact = async (amount: bigint) => {
    approve({
      address: tokenAddress,
      abi: ERC20ABI,
      functionName: 'approve',
      args: [spenderAddress, amount],
    })
  }

  // 执行无限授权
  const approveUnlimited = async () => {
    approve({
      address: tokenAddress,
      abi: ERC20ABI,
      functionName: 'approve',
      args: [spenderAddress, MAX_UINT256],
    })
  }

  return {
    allowance: (allowance as bigint) ?? 0n,
    isLoadingAllowance,
    needsApproval,
    approveExact,
    approveUnlimited,
    isApproving: isApproving || isWaitingApproval,
    isApproved,
    approveError,
    approveHash,
    refetchAllowance,
  }
}
