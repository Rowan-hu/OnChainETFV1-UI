import { useTranslation } from 'react-i18next'
import { useReadContracts } from 'wagmi'
import { Card, CardContent, CardHeader, CardTitle } from '../common/Card'
import { formatTokenAmountFull, formatPercent } from '../../lib/format'

// ERC20 ABI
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
] as const

interface BasketRequirementProps {
  assets: `0x${string}`[]
  requiredAmounts: bigint[]
  targetWeights?: bigint[]
}

/**
 * T052: 篮子需求组件
 * 显示篮子铸造所需的各资产数量
 */
export function BasketRequirement({
  assets,
  requiredAmounts,
  targetWeights,
}: BasketRequirementProps) {
  const { t } = useTranslation()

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

  // 解析 symbols
  const symbols = symbolsData?.map((result) =>
    result.status === 'success' ? (result.result as string) : 'TOKEN'
  ) ?? []

  // 解析 decimals
  const decimals = decimalsData?.map((result) =>
    result.status === 'success' ? Number(result.result) : 18
  ) ?? []

  if (assets.length === 0 || requiredAmounts.length === 0) {
    return null
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t('mint.basketRequirement', '篮子需求')}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {/* 表头 */}
          <div className="grid grid-cols-3 gap-4 text-sm text-muted-foreground pb-2 border-b">
            <span>{t('etf.asset', '资产')}</span>
            <span className="text-right">{t('etf.targetWeight', '目标权重')}</span>
            <span className="text-right">{t('mint.requiredAmount', '需要数量')}</span>
          </div>

          {/* 资产列表 */}
          {assets.map((asset, index) => {
            const symbol = symbols[index] ?? `Token ${index + 1}`
            const amount = requiredAmounts[index] ?? 0n
            const weight = targetWeights?.[index] ?? 0n
            const decimal = decimals[index] ?? 18

            return (
              <div
                key={asset}
                className="grid grid-cols-3 gap-4 items-center py-2"
              >
                {/* 资产名称 */}
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold">
                    {symbol.slice(0, 2)}
                  </div>
                  <span className="font-medium">{symbol}</span>
                </div>

                {/* 权重 */}
                <span className="text-right text-muted-foreground">
                  {targetWeights ? formatPercent(Number(weight)) : '-'}
                </span>

                {/* 需要数量 */}
                <span className="text-right font-mono text-sm">
                  {formatTokenAmountFull(amount, decimal)}
                </span>
              </div>
            )
          })}
        </div>

        {/* 提示信息 */}
        <div className="mt-4 p-3 rounded-md bg-muted/50 text-sm text-muted-foreground">
          <p>
            {t(
              'mint.basketHint',
              '💡 请确保钱包中有足够的上述资产，并完成授权后再执行铸造'
            )}
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
