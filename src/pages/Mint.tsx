import { useMemo } from 'react'
import { useAccount, useReadContract } from 'wagmi'
import { useTranslation } from 'react-i18next'
import { MintForm, QuotePreview, BasketRequirement } from '../components/mint'
import { NetworkSwitch } from '../components/wallet'
import { Button } from '../components/common/Button'
import { useMint, type MintMode } from '../hooks/useMint'
import { useETFData } from '../hooks/useETFData'
import { useApproval } from '../hooks/useApproval'
import { useSettingsStore } from '../store/settings'
import { CONTRACT_ADDRESSES } from '../contracts/addresses'
import { PRECISION } from '../lib/constants'
import { cn } from '../lib/cn'
import ERC20ABI from '../contracts/abis/ERC20.json'

// 为测试网容错：下调 2% 的目标份额，避免 Router 在价格/流动性波动时出现 "Shares mismatch"
const SAFE_MINT_DISCOUNT_BPS = 200n // 2%

/**
 * T043 + T053: Mint 页面
 * 集成表单、报价、授权、交易状态
 * 支持 Router 模式（便捷）和 Vault 模式（专业/篮子）
 */
export function Mint() {
  const { t } = useTranslation()
  const { address, isConnected } = useAccount()
  const professionalMode = useSettingsStore((s) => s.professionalMode)
  
  const {
    mode,
    setMode,
    sharesAmount,
    assets,
    requiredAmounts,
    isLoadingPreview,
    isMinting,
    isMintSuccess,
    mint,
    mintVault,
    getMaxAmountIn,
    swapPaths,
    quotedCost,
    updateShares,
    isTransferringAssets,
    currentTransferIndex,
    totalTransfers,
  } = useMint()

  // Vault 模式不需要授权（使用 transfer 而不是 transferFrom）

  // USDC 授权（Router 模式）
  const {
    needsApproval,
    approveExact,
    isApproving,
  } = useApproval(CONTRACT_ADDRESSES.USDC, CONTRACT_ADDRESSES.ROUTER)

  // USDC 余额（用于在签名前提前阻断失败）
  const { data: usdcBalance } = useReadContract({
    address: CONTRACT_ADDRESSES.USDC,
    abi: ERC20ABI,
    functionName: 'balanceOf',
    args: isConnected ? [address as `0x${string}`] : undefined,
    query: { enabled: isConnected },
  })

  // 获取 NAV 和权重来计算预估成本
  const { nav, targetWeights } = useETFData()
  
  // 计算预估 USDC 成本（Router 模式）
  // 优先使用 quotedCost（准确报价），如不可用则降级到 NAV 计算
  const navBasedCost = sharesAmount > 0n && nav > 0n
    ? (sharesAmount * nav) / (10n ** BigInt(PRECISION.NAV + PRECISION.NAV - PRECISION.USDC))
    : 0n
  
  const estimatedCost = quotedCost ?? navBasedCost

  // 与合约调用一致的最大可用 USDC（金额=报价+滑点）
  const maxAmountIn = useMemo(() => {
    if (sharesAmount === 0n || estimatedCost === 0n) return 0n
    return getMaxAmountIn(estimatedCost)
  }, [sharesAmount, estimatedCost, getMaxAmountIn])

  // 处理授权（Router 模式）
  const handleApprove = () => {
    if (maxAmountIn > 0n) {
      // 授权额度与即将发送的 maxAmountIn 对齐，避免 estimateGas 因授权不足失败
      approveExact(maxAmountIn)
    }
  }

  // 处理 Router 模式铸造
  const handleMintRouter = () => {
    if (sharesAmount > 0n && maxAmountIn > 0n) {
      // 为了通过链上 tolerance 校验，按 2% 折扣后的份额发起铸造
      const effectiveShares = (sharesAmount * (10000n - SAFE_MINT_DISCOUNT_BPS)) / 10000n
      mint(effectiveShares, maxAmountIn, swapPaths)
    }
  }

  // 处理 Vault 模式铸造（不需要授权）
  const handleMintVault = () => {
    if (sharesAmount > 0n) {
      mintVault()
    }
  }

  // 检查是否需要授权（Router 模式）
  const requiresApproval = mode === 'router' && maxAmountIn > 0n && needsApproval(maxAmountIn)

  // 余额不足时阻断并提示（防止模拟阶段失败）
  const insufficientBalance =
    mode === 'router' && maxAmountIn > 0n && usdcBalance !== undefined && (usdcBalance as bigint) < maxAmountIn

  // 模式切换处理
  const handleModeChange = (newMode: MintMode) => {
    setMode(newMode)
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      {/* 网络切换提示 */}
      {isConnected && <NetworkSwitch />}

      {/* 专业模式：模式切换 */}
      {professionalMode && (
        <div className="flex gap-2 p-1 bg-muted rounded-lg">
          <button
            onClick={() => handleModeChange('router')}
            className={cn(
              'flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors',
              mode === 'router'
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {t('mint.routerMode', '便捷模式')}
          </button>
          <button
            onClick={() => handleModeChange('vault')}
            className={cn(
              'flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors',
              mode === 'vault'
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {t('mint.vaultMode', '篮子模式')}
          </button>
        </div>
      )}
      {/* 铸造表单 */}
      <MintForm // 铸造表单组件
        onSharesChange={updateShares} // 份额变化回调函数
        sharesAmount={sharesAmount} // 当前输入的份额数量
        isLoadingPreview={isLoadingPreview} // 预览加载状态
      />

      {/* Router 模式：报价预览 */}
      {mode === 'router' && sharesAmount > 0n && (
        <QuotePreview estimatedCost={estimatedCost} sharesAmount={sharesAmount} />
      )}

      {/* Vault 模式：篮子需求 */}
      {mode === 'vault' && sharesAmount > 0n && (
        <BasketRequirement
          assets={assets}
          requiredAmounts={requiredAmounts}
          targetWeights={targetWeights}
        />
      )}

      {/* Vault 模式：转账进度 */}
      {mode === 'vault' && isTransferringAssets && (
        <div className="rounded-lg border bg-card p-4">
          <div className="flex items-center gap-3">
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary"></div>
            <div className="flex-1">
              <p className="font-medium">{t('mint.transferringToVault')}</p>
              <p className="text-sm text-muted-foreground">
                {currentTransferIndex + 1} / {totalTransfers}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 操作按钮 */}
      <div className="space-y-3">
        {/* Router 模式：授权按钮 */}
        {mode === 'router' && requiresApproval && (
          <Button
            className="w-full"
            onClick={handleApprove}
            loading={isApproving}
            disabled={!isConnected || sharesAmount === 0n}
          >
            {isApproving ? t('common.approving', '授权中...') : t('mint.approveUsdc')}
          </Button>
        )}

        {/* 铸造按钮 */}
        <Button
          className="w-full"
          onClick={mode === 'router' ? handleMintRouter : handleMintVault}
          loading={isMinting || isTransferringAssets}
          disabled={
            !isConnected || 
            sharesAmount === 0n || 
            (mode === 'router' && requiresApproval) ||
            (mode === 'router' && insufficientBalance) ||
            isTransferringAssets
          }
        >
          {isTransferringAssets
            ? t('mint.transferring', '转入资产中...')
            : isMinting 
              ? t('mint.minting', '铸造中...') 
              : mode === 'vault'
                ? t('mint.mintBasket', '篮子铸造')
                : t('mint.mintShares')
          }
        </Button>
      </div>

      {/* 成功提示 */}
      {isMintSuccess && (
        <div className="rounded-lg bg-green-500/10 border border-green-500/20 p-4 text-center">
          <p className="text-green-600 font-medium">{t('mint.success')}</p>
        </div>
      )}
    </div>
  )
}
