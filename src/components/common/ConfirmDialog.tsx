import { useTranslation } from 'react-i18next'
import { AlertTriangle, Info } from 'lucide-react'
import { Modal } from './Modal'
import { Button } from './Button'
import { formatTokenAmount, formatPercent } from '../../lib/format'
import { PRECISION } from '../../lib/constants'

interface ConfirmDialogProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  type: 'mint' | 'redeem'
  sharesAmount: bigint
  estimatedCost?: bigint // 铸造时的USDC成本
  estimatedOutput?: bigint // 赎回时的输出
  outputToken?: string
  slippageBps: number
  deadlineMinutes: number
  isLoading?: boolean
  gasEstimate?: string
}

/**
 * T044: 交易确认弹窗
 * 费用估算、滑点、风险提示
 */
export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  type,
  sharesAmount,
  estimatedCost,
  estimatedOutput,
  outputToken = 'USDC',
  slippageBps,
  deadlineMinutes,
  isLoading,
  gasEstimate,
}: ConfirmDialogProps) {
  const { t } = useTranslation()
  const isMint = type === 'mint'

  // 计算滑点影响
  const slippageImpact = isMint
    ? (estimatedCost ?? 0n) * BigInt(slippageBps) / BigInt(PRECISION.BPS)
    : (estimatedOutput ?? 0n) * BigInt(slippageBps) / BigInt(PRECISION.BPS)

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isMint ? t('mint.confirmMint') : t('redeem.confirmRedeem')}
      className="max-w-lg"
    >
      <div className="space-y-4">
        {/* 交易摘要 */}
        <div className="p-4 bg-muted/50 rounded-lg space-y-3">
          <div className="flex justify-between">
            <span className="text-muted-foreground">
              {isMint ? '铸造份额' : '赎回份额'}
            </span>
            <span className="font-mono font-medium">
              {formatTokenAmount(sharesAmount, PRECISION.NAV)} ETF
            </span>
          </div>

          {isMint && estimatedCost && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">预估成本</span>
              <span className="font-mono">
                {formatTokenAmount(estimatedCost, PRECISION.USDC)} USDC
              </span>
            </div>
          )}

          {!isMint && estimatedOutput && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">预估获得</span>
              <span className="font-mono">
                {formatTokenAmount(estimatedOutput, outputToken === 'ETH' ? PRECISION.ETH : PRECISION.USDC)} {outputToken}
              </span>
            </div>
          )}

          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">{t('common.slippage')}</span>
            <span>{formatPercent(slippageBps)}</span>
          </div>

          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">{t('common.deadline')}</span>
            <span>{deadlineMinutes} 分钟</span>
          </div>

          {gasEstimate && (
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">预估 Gas</span>
              <span>{gasEstimate}</span>
            </div>
          )}
        </div>

        {/* 滑点警告 */}
        {slippageBps >= 100 && (
          <div className="flex items-start gap-3 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
            <AlertTriangle className="h-5 w-5 text-yellow-500 flex-shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-medium text-yellow-500">高滑点警告</p>
              <p className="text-muted-foreground mt-1">
                当前滑点设置为 {formatPercent(slippageBps)}，
                {isMint ? '最大成本可能增加' : '实际获得可能减少'} 
                约 {formatTokenAmount(slippageImpact, isMint ? PRECISION.USDC : (outputToken === 'ETH' ? PRECISION.ETH : PRECISION.USDC))} {isMint ? 'USDC' : outputToken}
              </p>
            </div>
          </div>
        )}

        {/* 风险提示 */}
        <div className="flex items-start gap-3 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
          <Info className="h-5 w-5 text-blue-500 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-muted-foreground">
            <p>
              {isMint 
                ? '铸造操作将使用您的 USDC 购买 ETF 份额。交易一旦确认无法撤销。'
                : '赎回操作将销毁您的 ETF 份额并返还相应资产。交易一旦确认无法撤销。'
              }
            </p>
          </div>
        </div>

        {/* 操作按钮 */}
        <div className="flex gap-3 pt-2">
          <Button
            variant="outline"
            onClick={onClose}
            className="flex-1"
            disabled={isLoading}
          >
            {t('common.cancel')}
          </Button>
          <Button
            onClick={onConfirm}
            className="flex-1"
            loading={isLoading}
          >
            {t('common.confirm')}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
