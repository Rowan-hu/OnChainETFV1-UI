import { useAccount } from 'wagmi'
import { useTranslation } from 'react-i18next'
import { RedeemForm, OutputSelector, RedeemQuote, BasketOutput } from '../components/redeem'
import { NetworkSwitch } from '../components/wallet'
import { Button } from '../components/common/Button'
import { useRedeem, type RedeemMode } from '../hooks/useRedeem'
import { useETFData } from '../hooks/useETFData'
import { useApproval } from '../hooks/useApproval'
import { useSettingsStore } from '../store/settings'
import { CONTRACT_ADDRESSES } from '../contracts/addresses'
import { PRECISION } from '../lib/constants'
import { cn } from '../lib/cn'

/**
 * T049 + T056: Redeem 页面
 * 集成表单、选择器、报价、交易状态
 * 支持 Router 模式（便捷）和 Vault 模式（专业/篮子）
 */
export function Redeem() {
  const { t } = useTranslation()
  const { isConnected } = useAccount()
  const professionalMode = useSettingsStore((s) => s.professionalMode)
  
  const {
    mode,
    setMode,
    sharesAmount,
    outputToken,
    swapPaths,
    assets,
    estimatedBasketOutput,
    isLoadingPreview,
    isRedeeming,
    isRedeemSuccess,
    quotedRedeemOutput,
    redeem,
    redeemVault,
    getMinAmountOut,
    setOutputToken,
    updateShares,
    isTransferringShares,
  } = useRedeem()

  // ETF 份额授权（Router 模式授权给 Router，Vault 模式不需要额外授权）
  const {
    needsApproval,
    approveExact,
    isApproving,
  } = useApproval(CONTRACT_ADDRESSES.VAULT, CONTRACT_ADDRESSES.ROUTER)

  // 获取 NAV 和赎回费
  const { nav, redemptionFeeBps } = useETFData()
  
  // 计算预估输出（Router 模式），优先使用合约报价
  const navBasedOutput = sharesAmount > 0n && nav > 0n
    ? (sharesAmount * nav * (BigInt(PRECISION.BPS) - redemptionFeeBps)) / BigInt(PRECISION.BPS) / (10n ** BigInt(PRECISION.NAV + PRECISION.NAV - PRECISION.USDC))
    : 0n
  const estimatedOutput = quotedRedeemOutput ?? navBasedOutput

  // 处理授权（Router 模式）
  const handleApprove = () => {
    if (sharesAmount > 0n) {
      approveExact(sharesAmount)
    }
  }

  // 处理 Router 模式赎回
  const handleRedeemRouter = () => {
    if (sharesAmount > 0n && estimatedOutput > 0n) {
      const minAmountOut = getMinAmountOut(estimatedOutput)
      const tokenOut = outputToken === 'USDC' 
        ? CONTRACT_ADDRESSES.USDC 
        : CONTRACT_ADDRESSES.WETH
      redeem(sharesAmount, minAmountOut, swapPaths, tokenOut)
    }
  }

  // 处理 Vault 模式赎回
  const handleRedeemVault = () => {
    if (sharesAmount > 0n) {
      redeemVault()
    }
  }

  // 检查是否需要授权（仅 Router 模式）
  const requiresApproval = mode === 'router' && sharesAmount > 0n && needsApproval(sharesAmount)

  // 模式切换处理
  const handleModeChange = (newMode: RedeemMode) => {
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
            {t('redeem.routerMode', '便捷模式')}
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
            {t('redeem.vaultMode', '篮子模式')}
          </button>
        </div>
      )}

      {/* 赎回表单 */}
      <RedeemForm
        onSharesChange={updateShares}
        sharesAmount={sharesAmount}
        isLoadingPreview={isLoadingPreview}
      />

      {/* Router 模式：输出代币选择 */}
      {mode === 'router' && (
        <OutputSelector value={outputToken} onChange={setOutputToken} />
      )}

      {/* Router 模式：报价预览 */}
      {mode === 'router' && sharesAmount > 0n && (
        <RedeemQuote 
          estimatedOutput={estimatedOutput} 
          sharesAmount={sharesAmount}
          outputToken={outputToken}
        />
      )}

      {/* Vault 模式：篮子输出预览 */}
      {mode === 'vault' && sharesAmount > 0n && (
        <BasketOutput
          assets={assets}
          estimatedAmounts={estimatedBasketOutput}
          redemptionFeeBps={redemptionFeeBps}
        />
      )}

      {/* Vault 模式：转账进度 */}
      {mode === 'vault' && isTransferringShares && (
        <div className="rounded-lg border bg-card p-4">
          <div className="flex items-center gap-3">
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary"></div>
            <div className="flex-1">
              <p className="font-medium">{t('redeem.transferringToVault')}</p>
              <p className="text-sm text-muted-foreground">
                {t('redeem.confirmMetamask')}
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
            {isApproving ? t('common.approving', '授权中...') : t('redeem.approveShares')}
          </Button>
        )}

        {/* 赎回按钮 */}
        <Button
          className="w-full"
          onClick={mode === 'router' ? handleRedeemRouter : handleRedeemVault}
          loading={isRedeeming || isTransferringShares}
          disabled={
            !isConnected || 
            sharesAmount === 0n || 
            (mode === 'router' && requiresApproval) ||
            isTransferringShares
          }
        >
          {isTransferringShares
            ? t('redeem.transferring', '转入份额中...')
            : isRedeeming 
              ? t('redeem.redeeming', '赎回中...') 
              : mode === 'vault'
                ? t('redeem.redeemBasket', '篮子赎回')
                : t('redeem.redeemShares')
          }
        </Button>
      </div>

      {/* 成功提示 */}
      {isRedeemSuccess && (
        <div className="rounded-lg bg-green-500/10 border border-green-500/20 p-4 text-center">
          <p className="text-green-600 font-medium">{t('redeem.success')}</p>
        </div>
      )}
    </div>
  )
}
