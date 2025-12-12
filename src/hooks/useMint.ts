import { useState, useCallback, useMemo, useEffect } from 'react'
import {
  useAccount,
  useReadContract,
  useReadContracts,
  useWriteContract,
  useWaitForTransactionReceipt,
} from 'wagmi'
import { parseUnits } from 'viem'
import { CONTRACT_ADDRESSES } from '../contracts/addresses'
import OnChainETFRouterABI from '../contracts/abis/OnChainETFRouter.json'
import OnChainETFVaultABI from '../contracts/abis/OnChainETFVault.json'
import { useSettingsStore } from '../store/settings'
import { useETFData } from './useETFData'
import { PRECISION, DEFAULT_DEADLINE_MINUTES, DEFAULT_MAX_USDC_IN } from '../lib/constants'
import { encodeSingleHopPath } from '../lib/uniswap/pathGenerator'
import { getOptimalFee } from '../lib/uniswap/feeConfig'

export type MintMode = 'router' | 'vault'

// ERC20 transfer ABI（用于 Vault 模式转入资产）
const erc20TransferAbi = [
  {
    type: 'function',
    name: 'transfer',
    inputs: [
      { name: 'to', type: 'address' },
      { name: 'amount', type: 'uint256' },
    ],
    outputs: [{ name: '', type: 'bool' }],
    stateMutability: 'nonpayable',
  },
] as const

// Vault ABI 简化版本（避免类型问题）
const vaultInitialAmountsAbi = [
  {
    type: 'function',
    name: 'initialAmountsPerShare',
    inputs: [{ name: 'index', type: 'uint256' }],
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'view',
  },
] as const

/**
 * T037 + T050: useMint Hook
 * Router 模式：使用 USDC 便捷铸造
 * Vault 模式：篮子铸造（专业模式）
 */
export function useMint() {
  const { address } = useAccount()
  const slippageBps = useSettingsStore((s) => s.slippageBps)
  const deadlineMinutes = useSettingsStore((s) => s.deadlineMinutes)

  const [mode, setMode] = useState<MintMode>('router')
  const [sharesAmount, setSharesAmount] = useState<bigint>(0n)
  
  // Vault 模式：批量转入状态
  const [transferringAssets, setTransferringAssets] = useState(false)
  const [currentTransferIndex, setCurrentTransferIndex] = useState<number>(-1)
  const [allTransfersComplete, setAllTransfersComplete] = useState(false)

  // 获取资产列表（用于 Vault 模式）
  const { assets, targetWeights } = useETFData()

  // 基于配置生成 swap 路径（ExactOutput 模式：反向编码）
  // ExactOutput 路径格式：tokenOut（想要的资产）-> tokenIn（支付的资产）
  const swapPaths = useMemo(() => {
    if (assets.length === 0) return []
    return assets.map((asset) => {
      const assetLower = asset.toLowerCase()
      // 如果资产就是 USDC，使用空路径（不需要swap）
      if (assetLower === CONTRACT_ADDRESSES.USDC.toLowerCase()) {
        return '0x' as `0x${string}`
      }
      // 使用配置的最优 fee tier
      const optimalFee = getOptimalFee(asset as `0x${string}`)
      return encodeSingleHopPath(asset as `0x${string}`, optimalFee, CONTRACT_ADDRESSES.USDC)
    })
  }, [assets])

  // ============ Router 模式：预览铸造所需的资产和数量 ============
  const {
    data: previewData,
    isLoading: isLoadingPreview,
    error: previewError,
  } = useReadContract({
    address: CONTRACT_ADDRESSES.ROUTER,
    abi: OnChainETFRouterABI,
    functionName: 'previewMint',
    args: sharesAmount > 0n ? [sharesAmount] : undefined,
    query: {
      enabled: sharesAmount > 0n && mode === 'router',
    },
  })

  // 解析预览数据
  const previewAssets = (previewData as any)?.[0] as `0x${string}`[] | undefined
  const previewAmounts = (previewData as any)?.[1] as bigint[] | undefined

  // 注意：移除了 Quoter 直接调用，因为它返回的 gasEstimate 会导致 gas limit 过高
  // 改为在 mintRouter 函数中按 previewAmounts 比例分配 USDC

  // 计算总预估成本（加滑点）
  const getMaxAmountIn = useCallback(
    (estimatedCost: bigint): bigint => {
      // 与脚本保持一致：给足上限，减少测试网流动性稀薄导致的失败
      // 逻辑：先按滑点+1%缓冲放大，再乘以 5x 安全系数；最终取与 25,000 USDC 上限的较大值
      const extraBufferBps = 100n // 1%
      const slippageMultiplier = BigInt(PRECISION.BPS + slippageBps) + extraBufferBps
      const padded = (estimatedCost * slippageMultiplier) / BigInt(PRECISION.BPS)

      const safetyMultiplied = padded * 5n // 5x 安全系数
      const withMinCap = safetyMultiplied > DEFAULT_MAX_USDC_IN ? safetyMultiplied : DEFAULT_MAX_USDC_IN

      return withMinCap
    },
    [slippageBps]
  )

  // 获取截止时间
  const getDeadline = useCallback((): bigint => {
    const minutes = deadlineMinutes || DEFAULT_DEADLINE_MINUTES
    return BigInt(Math.floor(Date.now() / 1000) + minutes * 60)
  }, [deadlineMinutes])

  // ============ Router 模式：获取准确成本估算（使用合约的quoteMintCost）============
  const {
    data: quotedCost,
    isLoading: isLoadingQuote,
    error: quoteError,
    refetch: refetchQuote,
  } = useReadContract({
    address: CONTRACT_ADDRESSES.ROUTER,
    abi: OnChainETFRouterABI,
    functionName: 'quoteMintCost',
    args: [sharesAmount, swapPaths],
    query: {
      enabled: mode === 'router' && sharesAmount > 0n && swapPaths.length > 0,
      staleTime: 30000, // 30秒缓存
      refetchInterval: 30000, // 每30秒自动刷新
    },
  })

  // ============ Vault 模式：查询每份需要的各资产数量 ============
  const { data: basketAmountsData, isLoading: isLoadingBasket } = useReadContracts({
    contracts: assets.map((_, index) => ({
      address: CONTRACT_ADDRESSES.VAULT,
      abi: vaultInitialAmountsAbi,
      functionName: 'initialAmountsPerShare',
      args: [BigInt(index)],
    })),
    query: {
      enabled: mode === 'vault' && assets.length > 0,
    },
  })

  // 解析篮子数量（每份需要的各资产数量）
  const basketAmountsPerShare = useMemo(() => {
    if (!basketAmountsData) return []
    return basketAmountsData.map((result) =>
      result.status === 'success' ? (result.result as bigint) : 0n
    )
  }, [basketAmountsData])

  // 计算铸造所需的各资产总数量
  const requiredAmounts = useMemo(() => {
    if (basketAmountsPerShare.length === 0 || sharesAmount === 0n) return []
    return basketAmountsPerShare.map(
      (amountPerShare) => (amountPerShare * sharesAmount) / 10n ** BigInt(PRECISION.ETH)
    )
  }, [basketAmountsPerShare, sharesAmount])

  // ============ 铸造交易 ============
  const {
    data: mintHash,
    writeContract: writeMint,
    isPending: isMinting,
    error: mintError,
    reset: resetMint,
  } = useWriteContract()

  // 等待铸造确认
  const { isLoading: isWaitingMint, isSuccess: isMintSuccess } = useWaitForTransactionReceipt({
    hash: mintHash,
  })

  // ============ Vault 模式：资产转入交易 ============
  const {
    data: transferHash,
    writeContract: writeTransfer,
    isPending: isTransferring,
    error: transferError,
  } = useWriteContract()

  // 等待转入确认
  const { isLoading: isWaitingTransfer, isSuccess: isTransferSuccess } = useWaitForTransactionReceipt({
    hash: transferHash,
  })

  // ============ Router 模式铸造（便捷模式）============
  const mintRouter = useCallback(
    async (shares: bigint, maxAmountIn: bigint, paths: `0x${string}`[]) => {
      if (!address) {
        console.error('❌ 没有连接钱包')
        return
      }

      console.log('🔍 铸造前检查...')
      console.log('  - 钱包地址:', address)
      console.log('  - Router 地址:', CONTRACT_ADDRESSES.ROUTER)
      console.log('  - USDC 地址:', CONTRACT_ADDRESSES.USDC)

      // 使用目标权重分配 USDC（与脚本 30/58/12 的思路一致），避免“贵的资产”上限太低导致 ExactOutput revert
      let maxUsdcPerSwap: bigint[]

      const buildAllocations = () => {
        // 优先使用 vault 的 targetWeights（bps），总和应为 10000
        if (targetWeights && targetWeights.length === paths.length) {
          const allocations: bigint[] = []
          let allocated = 0n
          const totalBps = targetWeights.reduce((s, v) => s + BigInt(v ?? 0), 0n)
          for (let i = 0; i < paths.length; i++) {
            let alloc: bigint
            if (i === paths.length - 1) {
              alloc = maxAmountIn - allocated // 最后一个吃余量，确保不超上限
            } else {
              const weight = BigInt(targetWeights[i] ?? 0)
              // 向上取整分配，保证够用
              alloc = (maxAmountIn * weight + totalBps - 1n) / totalBps
              const remaining = maxAmountIn - allocated
              if (alloc > remaining) alloc = remaining
            }
            if (alloc < 0n) alloc = 0n
            allocations.push(alloc)
            allocated += alloc
          }
          return allocations
        }

        // 退化：使用预览数量比例
        if (previewAmounts && previewAmounts.length > 0) {
          const totalAmount = previewAmounts.reduce((sum, amt) => sum + amt, 0n)
          const allocations: bigint[] = []
          let allocated = 0n

          for (let i = 0; i < paths.length; i++) {
            let alloc: bigint
            if (totalAmount === 0n) {
              alloc = maxAmountIn / BigInt(paths.length)
            } else if (i === paths.length - 1) {
              alloc = maxAmountIn - allocated
            } else {
              alloc = (maxAmountIn * previewAmounts[i] + totalAmount - 1n) / totalAmount
              const remaining = maxAmountIn - allocated
              if (alloc > remaining) alloc = remaining
            }
            if (alloc < 0n) alloc = 0n
            allocations.push(alloc)
            allocated += alloc
          }

          return allocations
        }

        // 最后兜底：均分
        const allocations: bigint[] = []
        let allocated = 0n
        for (let i = 0; i < paths.length; i++) {
          let alloc = i === paths.length - 1 ? maxAmountIn - allocated : maxAmountIn / BigInt(paths.length)
          const remaining = maxAmountIn - allocated
          if (alloc > remaining) alloc = remaining
          if (alloc < 0n) alloc = 0n
          allocations.push(alloc)
          allocated += alloc
        }
        console.warn('⚠️  使用降级方案：平分 USDC')
        return allocations
      }

      maxUsdcPerSwap = buildAllocations()

      // 记录分配结果
      const totalAllocated = maxUsdcPerSwap.reduce((s, v) => s + v, 0n)
      console.log('📊 USDC 分配结果:', {
        maxAmountIn: Number(maxAmountIn) / 1e6,
        totalAllocated: Number(totalAllocated) / 1e6,
        withinLimit: totalAllocated <= maxAmountIn,
      })
      maxUsdcPerSwap.forEach((amount, i) => {
        console.log(`  路径 ${i}: ${Number(amount) / 1e6} USDC (${(Number(amount) / Number(maxAmountIn) * 100).toFixed(2)}%)`)
      })

      console.log('🚀 准备铸造:', {
        shares: shares.toString(),
        maxAmountIn: maxAmountIn.toString(),
        paths: paths.map((p) => p),
        pathsLength: paths.length,
        maxUsdcPerSwap: maxUsdcPerSwap.map((v) => v.toString()),
        deadline: getDeadline().toString(),
        deadlineInSeconds: Number(getDeadline()),
        currentTime: Math.floor(Date.now() / 1000),
        timeUntilDeadline: Number(getDeadline()) - Math.floor(Date.now() / 1000),
      })

      // 详细验证
      console.log('📊 参数验证:')
      console.log('  - 份额 > 0:', shares > 0n)
      console.log('  - maxAmountIn > 0:', maxAmountIn > 0n)
      console.log('  - 路径数量:', paths.length)
      console.log('  - maxUsdcPerSwap 数量:', maxUsdcPerSwap.length)
      console.log('  - 路径和分配数量匹配:', paths.length === maxUsdcPerSwap.length)
      console.log('  - deadline 是否未来:', Number(getDeadline()) > Math.floor(Date.now() / 1000))

      // 检查授权（这会触发RPC调用）
      console.warn('⚠️  重要提示:')
      console.warn('  1. 必须先授权 USDC 给 Router！')
      console.warn('     - 需要授权至少:', Number(maxAmountIn) / 1e6, 'USDC')
      console.warn('     - 如果页面显示"授权 USDC"按钮，请先点击授权！')
      console.warn('  2. 确保 USDC 余额充足')
      console.warn('  3. 如果授权交易还在 pending，请等待确认')
      console.warn('')
      console.warn('  ❌ 如果未授权就点击铸造，MetaMask 会显示"交易可能失败"！')

      // 检查路径是否有效
      paths.forEach((path, i) => {
        console.log(`  - 路径 ${i}:`, {
          hex: path,
          length: path.length,
          isEmpty: path === '0x',
          allocation: maxUsdcPerSwap[i].toString(),
        })
      })

      try {
        console.log('📞 调用 writeMint...')
        writeMint({
          address: CONTRACT_ADDRESSES.ROUTER,
          abi: OnChainETFRouterABI,
          functionName: 'mintExactShares',
          args: [shares, maxAmountIn, paths, maxUsdcPerSwap, getDeadline()],
          gas: 2000000n, // 限制 gas limit，复杂操作预留 200 万 gas
        })
        console.log('✅ writeMint 调用成功，等待钱包确认...')
      } catch (error: any) {
        console.error('❌ writeMint 调用失败:', {
          name: error?.name,
          message: error?.message,
          cause: error?.cause,
          details: error?.details,
          shortMessage: error?.shortMessage,
          code: error?.code,
        })
        throw error
      }
    },
    [address, writeMint, getDeadline, previewAmounts]
  )

  // 转入单个资产到 Vault
  const transferAssetToVault = useCallback((index: number) => {
    const asset = assets[index]
    const amount = requiredAmounts[index]
    
    if (!asset || !amount || amount === 0n) {
      console.error('❌ 资产或数量无效', { index, asset, amount })
      return
    }

    console.log(`💰 转入资产 ${index + 1}/${assets.length}:`, {
      asset,
      amount: amount.toString(),
      vault: CONTRACT_ADDRESSES.VAULT,
    })

    writeTransfer({
      address: asset,
      abi: erc20TransferAbi,
      functionName: 'transfer',
      args: [CONTRACT_ADDRESSES.VAULT, amount],
      gas: 100000n,
    })
  }, [assets, requiredAmounts, writeTransfer])

  // 监听资产转入成功，继续下一个或标记完成
  useEffect(() => {
    if (isTransferSuccess && transferringAssets && currentTransferIndex >= 0) {
      const nextIndex = currentTransferIndex + 1
      
      if (nextIndex < assets.length) {
        // 继续转入下一个资产
        console.log(`✅ 资产 ${currentTransferIndex + 1}/${assets.length} 转入成功，继续...`)
        setTimeout(() => {
          setCurrentTransferIndex(nextIndex)
        }, 500)
      } else {
        // 所有资产转入完成
        console.log('✅ 所有资产转入完成，准备铸造...')
        setTransferringAssets(false)
        setAllTransfersComplete(true)
      }
    }
  }, [isTransferSuccess, transferringAssets, currentTransferIndex, assets.length])

  // 监听转账索引变化，执行转账
  useEffect(() => {
    if (transferringAssets && currentTransferIndex >= 0 && currentTransferIndex < assets.length) {
      transferAssetToVault(currentTransferIndex)
    }
  }, [transferringAssets, currentTransferIndex, assets.length, transferAssetToVault])

  // 监听所有转账完成，执行 mint
  useEffect(() => {
    if (allTransfersComplete && address) {
      console.log('🎯 开始铸造份额...')
      setTimeout(() => {
        writeMint({
          address: CONTRACT_ADDRESSES.VAULT,
          abi: OnChainETFVaultABI,
          functionName: 'mint',
          args: [address],
          gas: 1000000n,
        })
        setAllTransfersComplete(false) // 重置状态
      }, 500)
    }
  }, [allTransfersComplete, address, writeMint])

  // 监听转账错误
  useEffect(() => {
    if (transferError && transferringAssets) {
      console.error('❌ 资产转入失败:', transferError)
      setTransferringAssets(false)
      setCurrentTransferIndex(-1)
    }
  }, [transferError, transferringAssets])

  // ============ Vault 模式铸造（篮子铸造）============
  const mintVault = useCallback(async () => {
    if (!address) {
      console.error('❌ 没有连接钱包')
      return
    }

    if (assets.length === 0 || requiredAmounts.length === 0) {
      console.error('❌ 资产列表或数量为空')
      return
    }

    console.log('🚀 开始篮子铸造流程...')
    console.log('  - 资产数量:', assets.length)
    console.log('  - 需要转入的数量:', requiredAmounts.map(a => a.toString()))
    
    // 启动批量转账流程
    setTransferringAssets(true)
    setCurrentTransferIndex(0)
  }, [address, assets.length, requiredAmounts])

  // 监听铸造成功，自动刷新数据
  useEffect(() => {
    if (isMintSuccess) {
      console.log('✅ 铸造成功，刷新报价数据...')
      refetchQuote()
    }
  }, [isMintSuccess, refetchQuote])

  // 监听铸造错误
  useEffect(() => {
    if (mintError) {
      console.error('❌ 铸造错误详情:', {
        name: mintError.name,
        message: mintError.message,
        cause: mintError.cause,
        stack: mintError.stack,
      })
    }
  }, [mintError])

  // 更新份额数量
  const updateShares = useCallback((amount: string) => {
    try {
      const parsed = parseUnits(amount || '0', PRECISION.ETH)
      setSharesAmount(parsed)
    } catch {
      setSharesAmount(0n)
    }
  }, [])

  return {
    // 模式
    mode,
    setMode,

    // 状态
    sharesAmount,
    previewAssets,
    previewAmounts,
    swapPaths,
    assets,

    // Router 模式成本报价
    quotedCost: quotedCost as bigint | undefined,
    isLoadingQuote,
    quoteError,
    refetchQuote,

    // Vault 模式数据
    basketAmountsPerShare,
    requiredAmounts,

    // 加载状态
    isLoadingPreview: mode === 'router' ? isLoadingPreview : isLoadingBasket,
    isMinting: isMinting || isWaitingMint,
    isMintSuccess,
    
    // Vault 模式：转账状态
    isTransferringAssets: transferringAssets || isTransferring || isWaitingTransfer,
    currentTransferIndex,
    totalTransfers: assets.length,

    // 错误
    previewError,
    mintError,
    mintHash,
    transferError,

    // 方法
    updateShares,
    getMaxAmountIn,
    getDeadline,
    mint: mintRouter,
    mintVault,
    resetMint,
  }
}
