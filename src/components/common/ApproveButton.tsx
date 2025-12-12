import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Check, AlertTriangle } from 'lucide-react'
import { Button } from './Button'
import { Modal } from './Modal'
import { formatUnits } from 'viem'

interface ApproveButtonProps {
  isApproved: boolean
  isApproving: boolean
  onApproveExact: () => void
  onApproveUnlimited: () => void
  tokenSymbol: string
  requiredAmount: bigint
  decimals?: number
  className?: string
  disabled?: boolean
}

/**
 * T018a: ApproveButton组件
 * 支持精确额度/无限额度选择，无限额度需二次确认弹窗
 */
export function ApproveButton({
  isApproved,
  isApproving,
  onApproveExact,
  onApproveUnlimited,
  tokenSymbol,
  requiredAmount,
  decimals = 18,
  className,
  disabled,
}: ApproveButtonProps) {
  const { t } = useTranslation()
  const [showConfirm, setShowConfirm] = useState(false)
  const [approvalType, setApprovalType] = useState<'exact' | 'unlimited'>('exact')

  const formattedAmount = formatUnits(requiredAmount, decimals)

  const handleApproveClick = (type: 'exact' | 'unlimited') => {
    if (type === 'unlimited') {
      setApprovalType('unlimited')
      setShowConfirm(true)
    } else {
      onApproveExact()
    }
  }

  const handleConfirmUnlimited = () => {
    setShowConfirm(false)
    onApproveUnlimited()
  }

  if (isApproved) {
    return (
      <Button variant="outline" disabled className={className}>
        <Check className="mr-2 h-4 w-4 text-green-500" />
        {t('common.approve')} {tokenSymbol} ✓
      </Button>
    )
  }

  return (
    <>
      <div className="flex gap-2">
        <Button
          onClick={() => handleApproveClick('exact')}
          loading={isApproving && approvalType === 'exact'}
          disabled={disabled || isApproving}
          className={className}
        >
          {t('common.approve')} {formattedAmount} {tokenSymbol}
        </Button>
        <Button
          variant="outline"
          onClick={() => handleApproveClick('unlimited')}
          loading={isApproving && approvalType === 'unlimited'}
          disabled={disabled || isApproving}
        >
          无限授权
        </Button>
      </div>

      <Modal
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        title="确认无限授权"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
            <AlertTriangle className="h-5 w-5 text-yellow-500 flex-shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-medium text-yellow-500">安全提示</p>
              <p className="text-muted-foreground mt-1">
                无限授权允许合约使用您所有的 {tokenSymbol}。虽然这可以节省后续授权的 Gas 费用，但如果合约存在漏洞，可能会导致资产损失。
              </p>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <Button
              variant="outline"
              onClick={() => setShowConfirm(false)}
              className="flex-1"
            >
              {t('common.cancel')}
            </Button>
            <Button
              onClick={handleConfirmUnlimited}
              className="flex-1"
            >
              确认授权
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
