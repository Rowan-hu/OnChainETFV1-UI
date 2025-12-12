import { useTranslation } from 'react-i18next'
import { useReadContracts } from 'wagmi'
import { Card, CardContent, CardHeader, CardTitle } from '../common/Card'
import { formatTokenAmount, formatPercent } from '../../lib/format'

// ERC20 metadata ABI
const erc20MetadataAbi = [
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

interface BasketOutputProps {
  assets: `0x${string}`[]
  estimatedAmounts: bigint[]
  redemptionFeeBps: bigint
}

/**
 * T055: 篮子输出组件
 * 显示篮子赎回预估获得的各资产数量
 */
export function BasketOutput({
  assets,
  estimatedAmounts,
  redemptionFeeBps,
}: BasketOutputProps) {
  const { t } = useTranslation()

  // 查询所有资产的 symbol 和 decimals
  const { data: metadataData } = useReadContracts({
    contracts: assets.flatMap((asset) => [
      {
        address: asset,
        abi: erc20MetadataAbi,
        functionName: 'symbol',
      },
      {
        address: asset,
        abi: erc20MetadataAbi,
        functionName: 'decimals',
      },
    ]),
    query: {
      enabled: assets.length > 0,
    },
  })

  // 解析 symbols 和 decimals
  const symbols: string[] = []
  const decimals: number[] = []
  
  for (let i = 0; i < assets.length; i++) {
    const symbolResult = metadataData?.[i * 2]
    const decimalsResult = metadataData?.[i * 2 + 1]
    
    symbols.push(
      symbolResult?.status === 'success' ? (symbolResult.result as string) : 'TOKEN'
    )
    decimals.push(
      decimalsResult?.status === 'success' ? Number(decimalsResult.result) : 18
    )
  }

  if (assets.length === 0 || estimatedAmounts.length === 0) {
    return null
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t('redeem.estimatedOutput', '预估输出')}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {/* 表头 */}
          <div className="grid grid-cols-2 gap-4 text-sm text-muted-foreground pb-2 border-b">
            <span>{t('etf.asset', '资产')}</span>
            <span className="text-right">{t('redeem.estimatedAmount', '预估数量')}</span>
          </div>

          {/* 资产列表 */}
          {assets.map((asset, index) => {
            const symbol = symbols[index] ?? `Token ${index + 1}`
            const amount = estimatedAmounts[index] ?? 0n

            return (
              <div
                key={asset}
                className="grid grid-cols-2 gap-4 items-center py-2"
              >
                {/* 资产名称 */}
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold">
                    {symbol.slice(0, 2)}
                  </div>
                  <span className="font-medium">{symbol}</span>
                </div>

                {/* 预估数量 */}
                <span className="text-right font-mono text-sm">
                  {formatTokenAmount(amount, decimals[index] ?? 18)}
                </span>
              </div>
            )
          })}
        </div>

        {/* 费用信息 */}
        <div className="mt-4 p-3 rounded-md bg-muted/50 text-sm">
          <div className="flex justify-between text-muted-foreground">
            <span>{t('redeem.redemptionFee', '赎回费')}</span>
            <span>{formatPercent(Number(redemptionFeeBps))}</span>
          </div>
        </div>

        {/* 提示信息 */}
        <div className="mt-3 text-xs text-muted-foreground">
          {t(
            'redeem.basketHint',
            '💡 篮子赎回将直接获得上述资产，无需通过 Swap 转换'
          )}
        </div>
      </CardContent>
    </Card>
  )
}
