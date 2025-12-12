import { useReadContracts } from 'wagmi'
import type { Abi } from 'viem'
import { CONTRACT_ADDRESSES } from '../contracts/addresses'
import PriceOracleABI from '../contracts/abis/PriceOracle.json'
import ChainlinkAggregatorABI from '../contracts/abis/ChainlinkAggregator.json'
import { useSettingsStore } from '../store/settings'

interface AssetPrice {
  price: bigint
  decimals: number
  normalizedPrice: bigint // 归一化到 18 位精度用于显示
}

/**
 * useAssetPrices Hook
 * 直接从 Chainlink price feeds 读取价格，绕过 PriceOracle 的过期检查
 */
export function useAssetPrices(assets: `0x${string}`[]) {
  const pollingInterval = useSettingsStore((s) => s.pollingInterval)

  // 步骤1: 获取每个资产的 price feed 地址
  const { data: priceFeedsData } = useReadContracts({
    contracts: assets.map((asset) => ({
      address: CONTRACT_ADDRESSES.PRICE_ORACLE,
      abi: PriceOracleABI as Abi,
      functionName: 'priceFeeds',
      args: [asset],
    })),
    query: {
      enabled: assets.length > 0,
    },
  })

  // 解析 price feed 地址
  const priceFeedAddresses = priceFeedsData?.map((result) => 
    result.status === 'success' ? (result.result as `0x${string}`) : null
  ) ?? []

  // 步骤2: 直接从 Chainlink price feeds 读取价格数据
  const { data: priceData, isLoading, error, refetch } = useReadContracts({
    contracts: priceFeedAddresses.flatMap((feedAddress) => {
      if (!feedAddress || feedAddress === '0x0000000000000000000000000000000000000000') {
        return []
      }
      return [
        {
          address: feedAddress,
          abi: ChainlinkAggregatorABI as Abi,
          functionName: 'latestRoundData',
        },
        {
          address: feedAddress,
          abi: ChainlinkAggregatorABI as Abi,
          functionName: 'decimals',
        },
      ]
    }),
    query: {
      enabled: priceFeedAddresses.some(addr => addr && addr !== '0x0000000000000000000000000000000000000000'),
      refetchInterval: pollingInterval,
    },
  })

  // 解析并归一化价格
  const assetPrices: AssetPrice[] = []
  
  if (priceData && priceFeedAddresses.length > 0) {
    let dataIndex = 0
    
    for (let i = 0; i < priceFeedAddresses.length; i++) {
      const feedAddress = priceFeedAddresses[i]
      
      if (!feedAddress || feedAddress === '0x0000000000000000000000000000000000000000') {
        // 无效的 price feed
        assetPrices.push({
          price: 0n,
          decimals: 0,
          normalizedPrice: 0n,
        })
        continue
      }

      const latestRoundResult = priceData[dataIndex]
      const decimalsResult = priceData[dataIndex + 1]
      dataIndex += 2

      if (latestRoundResult?.status === 'success' && decimalsResult?.status === 'success') {
        // latestRoundData 返回: [roundId, answer, startedAt, updatedAt, answeredInRound]
        const [, answer] = latestRoundResult.result as [bigint, bigint, bigint, bigint, bigint]
        const decimals = decimalsResult.result as number
        
        const price = answer > 0n ? BigInt(answer) : 0n
        
        // 归一化到 18 位精度用于 USD 显示
        const normalizedPrice = decimals < 18
          ? price * 10n ** BigInt(18 - decimals)
          : price / 10n ** BigInt(decimals - 18)
        
        assetPrices.push({
          price,
          decimals,
          normalizedPrice,
        })
      } else {
        assetPrices.push({
          price: 0n,
          decimals: 0,
          normalizedPrice: 0n,
        })
      }
    }
  }

  return {
    prices: assetPrices,
    isLoading,
    error,
    refetch,
  }
}
