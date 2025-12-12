import { useTranslation } from 'react-i18next'
import { useReadContracts } from 'wagmi'
import { Card, CardContent, CardHeader, CardTitle } from '../common/Card'
import { Spinner } from '../common/Spinner'
import { formatTokenAmount, formatPercent, formatUSD } from '../../lib/format'
import { useETFData } from '../../hooks/useETFData'
import { useAssetPrices } from '../../hooks/useAssetPrices'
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

/**
 * T029: 资产列表组件
 * 显示资产名称、价格、权重、储备
 */
export function AssetList() {
  const { t } = useTranslation()
  const { assets, targetWeights, reserves, isLoading } = useETFData()
  const { prices, isLoading: isLoadingPrices } = useAssetPrices(assets)

  // 从链上获取所有资产的 symbol 和 decimals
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
      symbolResult?.status === 'success' ? (symbolResult.result as string) : `Token ${i + 1}`
    )
    decimals.push(
      decimalsResult?.status === 'success' ? Number(decimalsResult.result) : 18
    )
  }

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex justify-center py-8">
          <Spinner />
        </CardContent>
      </Card>
    )
  }

  if (assets.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{t('etf.assets')}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-center py-4">{t('assets.noData')}</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('etf.assets')}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {/* 表头 */}
          <div className="grid grid-cols-4 gap-4 text-sm text-muted-foreground pb-2 border-b">
            <span>{t('assets.asset')}</span>
            <span className="text-right">{t('assets.targetWeight')}</span>
            <span className="text-right">{t('assets.reserve')}</span>
            <span className="text-right">{t('assets.price')}</span>
          </div>

          {/* 资产列表 */}
          {assets.map((asset, index) => {
            const name = symbols[index] || `Token ${index + 1}`
            const weight = targetWeights[index] ?? 0n
            const reserve = reserves[index] ?? 0n
            const priceData = prices[index]

            return (
              <div
                key={asset}
                className="grid grid-cols-4 gap-4 items-center py-2 hover:bg-accent/50 rounded-md px-2 -mx-2"
              >
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold">
                    {name.slice(0, 2)}
                  </div>
                  <span className="font-medium">{name}</span>
                </div>
                <span className="text-right">{formatPercent(Number(weight))}</span>
                <span className="text-right font-mono text-sm">
                  {formatTokenAmount(reserve, decimals[index] ?? 18)}
                </span>
                <span className="text-right font-mono text-sm">
                  {isLoadingPrices ? (
                    <Spinner />
                  ) : priceData ? (
                    formatUSD(priceData.normalizedPrice)
                  ) : (
                    <span className="text-muted-foreground">N/A</span>
                  )}
                </span>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
