import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAccount, useReadContracts, useWriteContract, useWaitForTransactionReceipt } from 'wagmi'
import { Button } from '../common/Button'
import { Spinner } from '../common/Spinner'
import { CONTRACT_ADDRESSES } from '../../contracts/addresses'
import { formatTokenAmount, formatTokenAmountFull } from '../../lib/format'

// ERC20 ABI 简化版本
const erc20Abi = [
  {
    type: 'function',
    name: 'symbol',
    inputs: [],
    outputs: [{ name: '', type: 'string' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'decimals',
    inputs: [],
    outputs: [{ name: '', type: 'uint8' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'balanceOf',
    inputs: [{ name: 'account', type: 'address' }],
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'allowance',
    inputs: [
      { name: 'owner', type: 'address' },
      { name: 'spender', type: 'address' },
    ],
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'approve',
    inputs: [
      { name: 'spender', type: 'address' },
      { name: 'amount', type: 'uint256' },
    ],
    outputs: [{ name: '', type: 'bool' }],
    stateMutability: 'nonpayable',
  },
] as const

interface BatchApprovalProps {
  assets: `0x${string}`[]
  requiredAmounts: bigint[]
  onAllApproved?: () => void
}

/**
 * T051: 批量授权组件
 * 显示多资产授权状态并支持逐个授权
 */
export function BatchApproval({ assets, requiredAmounts, onAllApproved }: BatchApprovalProps) {
  const { t } = useTranslation()
  const { address } = useAccount()
  
  // 批量授权状态
  const [isBatchApproving, setIsBatchApproving] = useState(false)
  const [currentApprovingIndex, setCurrentApprovingIndex] = useState<number | null>(null)

  // 查询所有资产的 symbol
  const { data: symbolsData } = useReadContracts({
    contracts: assets.map((asset) => ({
      address: asset,
      abi: erc20Abi,
      functionName: 'symbol',
    })),
    query: {
      enabled: assets.length > 0,
    },
  })

  // 查询所有资产的 decimals
  const { data: decimalsData } = useReadContracts({
    contracts: assets.map((asset) => ({
      address: asset,
      abi: erc20Abi,
      functionName: 'decimals',
    })),
    query: {
      enabled: assets.length > 0,
    },
  })

  // 查询所有资产的用户余额
  const { data: balancesData } = useReadContracts({
    contracts: assets.map((asset) => ({
      address: asset,
      abi: erc20Abi,
      functionName: 'balanceOf',
      args: address ? [address] : undefined,
    })),
    query: {
      enabled: !!address && assets.length > 0,
    },
  })

  // 查询所有资产对 Vault 的授权额度
  const { data: allowancesData, refetch: refetchAllowances } = useReadContracts({
    contracts: assets.map((asset) => ({
      address: asset,
      abi: erc20Abi,
      functionName: 'allowance',
      args: address ? [address, CONTRACT_ADDRESSES.VAULT] : undefined,
    })),
    query: {
      enabled: !!address && assets.length > 0,
    },
  })

  // 解析 symbols
  const symbols = symbolsData?.map((result) =>
    result.status === 'success' ? (result.result as string) : 'TOKEN'
  ) ?? []

  // 解析 decimals
  const decimals = decimalsData?.map((result) =>
    result.status === 'success' ? Number(result.result) : 18
  ) ?? []

  // 解析 balances
  const balances = balancesData?.map((result) =>
    result.status === 'success' ? BigInt(result.result as string) : 0n
  ) ?? []

  // 解析 allowances
  const allowances = allowancesData?.map((result) =>
    result.status === 'success' ? BigInt(result.result as string) : 0n
  ) ?? []

  // 检查每个资产是否需要授权
  const approvalStatus = assets.map((_, index) => {
    const required = requiredAmounts[index] ?? 0n
    const allowed = allowances[index] ?? 0n
    const balance = balances[index] ?? 0n
    const decimal = decimals[index] ?? 18
    return {
      needsApproval: allowed < required,
      symbol: symbols[index] ?? `Token ${index + 1}`,
      required,
      allowed,
      balance,
      decimals: decimal,
      hasEnoughBalance: balance >= required,
    }
  })

  // 检查是否全部授权完成
  const allApproved = approvalStatus.every((s) => !s.needsApproval)

  // 找到第一个需要授权的资产
  const pendingApprovalIndex = approvalStatus.findIndex((s) => s.needsApproval)

  // 授权交易
  const {
    data: approveHash,
    writeContract: approve,
    isPending: isApproving,
  } = useWriteContract()

  // 等待授权确认
  const { isLoading: isWaitingApproval, isSuccess: isApproveSuccess } = useWaitForTransactionReceipt({
    hash: approveHash,
  })

  // 授权成功后刷新
  useEffect(() => {
    if (isApproveSuccess) {
      refetchAllowances()
    }
  }, [isApproveSuccess, refetchAllowances])

  // 批量授权：授权成功后继续下一个
  useEffect(() => {
    if (isApproveSuccess && isBatchApproving && currentApprovingIndex !== null) {
      const nextIndex = approvalStatus.findIndex((s, idx) => idx > currentApprovingIndex && s.needsApproval)
      if (nextIndex !== -1) {
        // 延迟一下，等待状态更新
        const timer = setTimeout(() => {
          setCurrentApprovingIndex(nextIndex)
          handleApprove(nextIndex)
        }, 1000)
        return () => clearTimeout(timer)
      } else {
        // 全部授权完成
        setIsBatchApproving(false)
        setCurrentApprovingIndex(null)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isApproveSuccess, isBatchApproving, currentApprovingIndex])

  // 处理单个授权
  const handleApprove = async (index: number) => {
    const asset = assets[index]
    const amount = requiredAmounts[index]
    const balance = balances[index]
    const symbol = symbols[index]
    
    if (!asset || !amount) return

    // 预检查
    if (!balance || balance === 0n) {
      alert(`❌ 你没有任何 ${symbol} 代币！\n\n请先获取 ${symbol} 才能授权。`)
      // 如果正在批量授权，停止
      if (isBatchApproving) {
        setIsBatchApproving(false)
        setCurrentApprovingIndex(null)
      }
      return
    }

    // 授权 110% 的数量作为缓冲
    const approveAmount = (amount * 110n) / 100n

    console.log('🔐 准备授权:', {
      token: symbol,
      address: asset,
      spender: CONTRACT_ADDRESSES.VAULT,
      amount: approveAmount.toString(),
      userBalance: balance.toString(),
    })

    // 检查 Vault 地址
    if (CONTRACT_ADDRESSES.VAULT === '0x0000000000000000000000000000000000000000') {
      alert('❌ Vault 地址未配置！\n\n请检查 .env 文件中的 VITE_VAULT_ADDRESS')
      if (isBatchApproving) {
        setIsBatchApproving(false)
        setCurrentApprovingIndex(null)
      }
      return
    }

    try {
      approve({
        address: asset,
        abi: erc20Abi,
        functionName: 'approve',
        args: [CONTRACT_ADDRESSES.VAULT, approveAmount],
        // 明确设置较低的 gas limit
        gas: 60000n,
      })
    } catch (error: any) {
      console.error('❌ 授权失败:', error)
      
      // 提供更友好的错误提示
      let errorMsg = '授权失败'
      if (error?.message?.includes('gas')) {
        errorMsg = 'Gas 估算失败，可能是:\n• 代币合约不支持授权\n• Vault 地址错误\n• 网络连接问题'
      } else if (error?.message) {
        errorMsg = error.message
      }
      
      alert(`❌ ${errorMsg}\n\n请查看浏览器控制台获取详细信息`)
      
      // 如果正在批量授权，停止
      if (isBatchApproving) {
        setIsBatchApproving(false)
        setCurrentApprovingIndex(null)
      }
    }
  }

  // 一键授权所有资产
  const handleBatchApprove = () => {
    const firstNeedApproval = approvalStatus.findIndex((s) => s.needsApproval && s.hasEnoughBalance)
    
    if (firstNeedApproval === -1) {
      alert('没有需要授权的资产')
      return
    }
    
    // 检查是否有余额不足的资产
    const insufficientAssets = approvalStatus.filter((s) => s.needsApproval && !s.hasEnoughBalance)
    if (insufficientAssets.length > 0) {
      const symbols = insufficientAssets.map((s) => s.symbol).join(', ')
      if (!confirm(`以下资产余额不足：${symbols}\n\n是否继续授权其他资产？`)) {
        return
      }
    }
    
    setIsBatchApproving(true)
    setCurrentApprovingIndex(firstNeedApproval)
    handleApprove(firstNeedApproval)
  }

  // 全部授权完成时触发回调（使用 useEffect 避免渲染期间状态更新）
  useEffect(() => {
    if (allApproved && onAllApproved) {
      onAllApproved()
    }
  }, [allApproved, onAllApproved])

  if (assets.length === 0) {
    return null
  }

  // 计算需要授权的资产数量
  const needApprovalCount = approvalStatus.filter((s) => s.needsApproval).length
  const canBatchApprove = needApprovalCount > 1 && !allApproved

  return (
    <div className="rounded-lg border bg-card p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-medium">{t('mint.approvals', '资产授权')}</h3>
        
        {/* 一键授权按钮 */}
        {canBatchApprove && !isBatchApproving && (
          <Button
            size="sm"
            onClick={handleBatchApprove}
            disabled={isApproving || isWaitingApproval}
          >
            {t('mint.batchApprove', '一键授权')} ({needApprovalCount})
          </Button>
        )}
        
        {/* 批量授权进度 */}
        {isBatchApproving && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Spinner className="w-4 h-4" />
            <span>
              {t('mint.approvingProgress', '授权中')} {(currentApprovingIndex ?? 0) + 1}/{assets.length}
            </span>
          </div>
        )}
      </div>

      <div className="space-y-3">
        {approvalStatus.map((status, index) => (
          <div
            key={assets[index]}
            className="flex items-center justify-between py-2 border-b last:border-0"
          >
            <div className="flex items-center gap-3">
              {/* 状态图标 */}
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${
                  status.needsApproval
                    ? 'bg-yellow-500/10 text-yellow-600'
                    : 'bg-green-500/10 text-green-600'
                }`}
              >
                {status.needsApproval ? '!' : '✓'}
              </div>

              {/* 资产信息 */}
              <div>
                <p className="font-medium">{status.symbol}</p>
                <p className="text-xs text-muted-foreground">
                  {t('mint.balance', '余额')}: {formatTokenAmount(status.balance, status.decimals)}
                </p>
                <p className={`text-xs ${status.hasEnoughBalance ? 'text-muted-foreground' : 'text-red-500'}`}>
                  {t('mint.required', '需要')}: {formatTokenAmountFull(status.required, status.decimals)}
                </p>
              </div>
            </div>

            {/* 授权按钮或余额不足提示 */}
            {status.needsApproval && (
              status.hasEnoughBalance ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleApprove(index)}
                  loading={isApproving || isWaitingApproval}
                  disabled={pendingApprovalIndex !== index || isApproving || isWaitingApproval}
                >
                  {isApproving && pendingApprovalIndex === index ? (
                    <Spinner className="w-4 h-4" />
                  ) : (
                    t('common.approve', '授权')
                  )}
                </Button>
              ) : (
                <span className="text-xs text-red-500">{t('mint.insufficientBalance', '余额不足')}</span>
              )
            )}
          </div>
        ))}
      </div>

      {/* 全部完成提示 */}
      {allApproved && (
        <div className="text-center text-sm text-green-600">
          {t('mint.allApproved', '✓ 所有资产已授权')}
        </div>
      )}
    </div>
  )
}
