import { useState, useCallback, useMemo, useEffect } from 'react'
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi'
import { parseUnits } from 'viem'
import { CONTRACT_ADDRESSES } from '../contracts/addresses'
import OnChainETFRouterABI from '../contracts/abis/OnChainETFRouter.json'
import OnChainETFVaultABI from '../contracts/abis/OnChainETFVault.json'
import { useSettingsStore } from '../store/settings'
import { useETFData } from './useETFData'
import { PRECISION, DEFAULT_DEADLINE_MINUTES } from '../lib/constants'
import { encodeSingleHopPath } from '../lib/uniswap/pathGenerator'
import { getOptimalFee } from '../lib/uniswap/feeConfig'

export type RedeemMode = 'router' | 'vault'

// ERC20 transfer ABI（用于 Vault 模式转入份额）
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

/**
 * T045 + T054: useRedeem Hook
 * Router 模式：赎回为 USDC/ETH
 * Vault 模式：篮子赎回（专业模式）
 */
export function useRedeem() {
  const { address } = useAccount()
  const slippageBps = useSettingsStore((s) => s.slippageBps)
  const deadlineMinutes = useSettingsStore((s) => s.deadlineMinutes)

  const [mode, setMode] = useState<RedeemMode>('router')
  const [sharesAmount, setSharesAmount] = useState<bigint>(0n)
  const [outputToken, setOutputToken] = useState<'USDC' | 'ETH'>('USDC')
  
  // Vault 模式：转账状态
  const [isTransferringShares, setIsTransferringShares] = useState(false)

  // 获取资产列表和储备（用于 Vault 模式预估）
  const { assets, reserves, totalSupply, redemptionFeeBps } = useETFData()

  // 基于当前资产自动生成 swap 路径（ExactInput: asset -> tokenOut）
  const swapPaths = useMemo(() => {
    if (mode !== 'router' || assets.length === 0) return []
    const tokenOut =
      outputToken === 'USDC' ? CONTRACT_ADDRESSES.USDC : CONTRACT_ADDRESSES.WETH
    return assets.map((asset) => {
      if (asset.toLowerCase() === tokenOut.toLowerCase()) return '0x' as `0x${string}`
      // 使用配置的最优 fee tier，而不是固定使用 MEDIUM
      const optimalFee = getOptimalFee(asset as `0x${string}`)
      return encodeSingleHopPath(asset as `0x${string}`, optimalFee, tokenOut)
    })
  }, [mode, assets, outputToken])

  // Router 模式：调用合约报价（更准确，含 Quoter）
  const {
    data: quotedRedeemOutput,
    isLoading: isLoadingQuote,
    error: quoteError,
    refetch: refetchQuote,
  } = useReadContract({
    address: CONTRACT_ADDRESSES.ROUTER,
    abi: OnChainETFRouterABI,
    functionName: 'quoteRedeemOutput',
    args: [
      sharesAmount,
      outputToken === 'USDC' ? CONTRACT_ADDRESSES.USDC : CONTRACT_ADDRESSES.WETH,
      swapPaths,
    ],
    query: {
      enabled:
        mode === 'router' &&
        sharesAmount > 0n &&
        swapPaths.length === assets.length &&
        assets.length > 0,
      staleTime: 30000,
      refetchInterval: 30000,
    },
  })

  // ============ Vault 模式：计算预估赎回输出 ============
  // 预估输出 = (shares / totalSupply) * reserve * (1 - fee)
  const estimatedBasketOutput = useMemo(() => {
    if (
      mode !== 'vault' ||
      sharesAmount === 0n ||
      totalSupply === 0n ||
      reserves.length === 0
    ) {
      return []
    }

    const feeMultiplier = BigInt(PRECISION.BPS) - redemptionFeeBps
    return reserves.map((reserve) => {
      const grossOutput = (sharesAmount * reserve) / totalSupply
      return (grossOutput * feeMultiplier) / BigInt(PRECISION.BPS)
    })
  }, [mode, sharesAmount, totalSupply, reserves, redemptionFeeBps])

  // ============ 赎回交易 ============
  const {
    data: redeemHash,
    writeContract: writeRedeem,
    isPending: isRedeeming,
    error: redeemError,
    reset: resetRedeem,
  } = useWriteContract()

  // 等待赎回确认
  const {
    isLoading: isWaitingRedeem,
    isSuccess: isRedeemSuccess,
  } = useWaitForTransactionReceipt({
    hash: redeemHash,
  })

  // ============ Vault 模式：份额转入交易 ============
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

  // 计算滑点后的最小输出
  const getMinAmountOut = useCallback((estimatedOutput: bigint): bigint => {
    const slippageMultiplier = BigInt(PRECISION.BPS - slippageBps)
    return (estimatedOutput * slippageMultiplier) / BigInt(PRECISION.BPS)
  }, [slippageBps])

  // 获取截止时间
  const getDeadline = useCallback((): bigint => {
    const minutes = deadlineMinutes || DEFAULT_DEADLINE_MINUTES
    return BigInt(Math.floor(Date.now() / 1000) + minutes * 60)
  }, [deadlineMinutes])

  // ============ Router 模式赎回 ============
  const redeemRouter = useCallback(async (
    shares: bigint,
    minAmountOut: bigint,
    paths: `0x${string}`[],
    tokenOut: `0x${string}`
  ) => {
    if (!address) return

    // 生成 minSwapOuts 数组
    // 由于不同资产的价值差异很大（如 DAI ~6 USDC vs WETH ~50 USDC），
    // 无法准确预估每个资产的输出，因此设为 1 wei 仅做基本校验
    // 实际滑点保护由总输出 minAmountOut 提供
    const minSwapOuts = paths.map((p) => (p === '0x' ? 0n : 1n))

    console.log('🔄 Router 赎回:', {
      shares: shares.toString(),
      minAmountOut: minAmountOut.toString(),
      minSwapOuts: minSwapOuts.map(v => v.toString()),
      paths: paths.length,
    })

    writeRedeem({
      address: CONTRACT_ADDRESSES.ROUTER,
      abi: OnChainETFRouterABI,
      functionName: 'redeemToToken',
      args: [shares, tokenOut, minAmountOut, paths, minSwapOuts, getDeadline()],
      gas: 2000000n, // 限制 gas limit，赎回操作预留 200 万 gas
    })
  }, [address, writeRedeem, getDeadline])

  // 监听转账成功，自动调用 redeem
  useEffect(() => {
    if (isTransferSuccess && isTransferringShares && address) {
      console.log('✅ 份额转入成功，开始赎回...')
      setIsTransferringShares(false)
      
      // 等待一小段时间后调用 redeem
      setTimeout(() => {
        writeRedeem({
          address: CONTRACT_ADDRESSES.VAULT,
          abi: OnChainETFVaultABI,
          functionName: 'redeem',
          args: [address],
          gas: 1000000n,
        })
      }, 500)
    }
  }, [isTransferSuccess, isTransferringShares, address, writeRedeem])

  // 监听转账错误
  useEffect(() => {
    if (transferError && isTransferringShares) {
      console.error('❌ 份额转入失败:', transferError)
      setIsTransferringShares(false)
    }
  }, [transferError, isTransferringShares])

  // ============ Vault 模式赎回（篮子赎回）============
  const redeemVault = useCallback(async () => {
    if (!address) {
      console.error('❌ 没有连接钱包')
      return
    }

    if (sharesAmount === 0n) {
      console.error('❌ 赎回份额为 0')
      return
    }

    console.log('🚀 开始篮子赎回流程...')
    console.log('  - 赎回份额:', sharesAmount.toString())
    
    // 先将 ETF 份额 transfer 到 Vault
    setIsTransferringShares(true)
    writeTransfer({
      address: CONTRACT_ADDRESSES.VAULT, // ETF token 地址
      abi: erc20TransferAbi,
      functionName: 'transfer',
      args: [CONTRACT_ADDRESSES.VAULT, sharesAmount],
      gas: 100000n,
    })
  }, [address, sharesAmount, writeTransfer])

  // 监听赎回成功，自动刷新数据
  useEffect(() => {
    if (isRedeemSuccess) {
      console.log('✅ 赎回成功，刷新报价数据...')
      refetchQuote()
    }
  }, [isRedeemSuccess, refetchQuote])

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
    outputToken,
    previewAmounts: [],
    swapPaths,
    assets,
    
    // Vault 模式数据
    estimatedBasketOutput,
    redemptionFeeBps,
    
    // 加载状态
    isLoadingPreview: isLoadingQuote,
    isRedeeming: isRedeeming || isWaitingRedeem,
    isRedeemSuccess,
    quotedRedeemOutput: quotedRedeemOutput as bigint | undefined,
    
    // Vault 模式：转账状态
    isTransferringShares: isTransferringShares || isTransferring || isWaitingTransfer,
    
    // 错误
    previewError: quoteError,
    redeemError,
    redeemHash,
    transferError,
    
    // 方法
    updateShares,
    setOutputToken,
    getMinAmountOut,
    getDeadline,
    redeem: redeemRouter,
    redeemVault,
    resetRedeem,
  }
}
