import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardHeader, CardTitle } from '../common/Card'
import { cn } from '../../lib/cn'

interface OutputSelectorProps {
  value: 'USDC' | 'ETH'
  onChange: (value: 'USDC' | 'ETH') => void
}

/**
 * T047: 输出代币选择器
 * USDC/ETH 切换
 */
export function OutputSelector({ value, onChange }: OutputSelectorProps) {
  const { t } = useTranslation()

  const options = [
    { id: 'USDC' as const, label: 'USDC', icon: '💵' },
    { id: 'ETH' as const, label: 'ETH', icon: '⟠' },
  ]

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{t('redeem.outputToken')}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-2">
          {options.map((option) => (
            <button
              key={option.id}
              onClick={() => onChange(option.id)}
              className={cn(
                'flex items-center justify-center gap-2 rounded-md border p-3 transition-colors',
                value === option.id
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border hover:bg-accent'
              )}
            >
              <span className="text-lg">{option.icon}</span>
              <span className="font-medium">{option.label}</span>
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
