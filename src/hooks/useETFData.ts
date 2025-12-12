import { useReadContracts, useBlockNumber } from 'wagmi'
import { CONTRACT_ADDRESSES } from '../contracts/addresses'
import OnChainETFVaultABI from '../contracts/abis/OnChainETFVault.json'
import { useSettingsStore } from '../store/settings'

/**
 * T027: useETFData Hook
 * 查询 ETF 数据：NAV, totalValue, totalSupply, assets, weights, reserves
 */
export function useETFData() {
  const pollingInterval = useSettingsStore((s) => s.pollingInterval)
  
  // 当前区块号
  const { data: blockNumber } = useBlockNumber({
    watch: true,
  })

  // 批量读取 Vault 数据
  const { data, isLoading, error, refetch } = useReadContracts({
    contracts: [
      {
        address: CONTRACT_ADDRESSES.VAULT,
        abi: OnChainETFVaultABI,
        functionName: 'getNAV',
      },
      {
        address: CONTRACT_ADDRESSES.VAULT,
        abi: OnChainETFVaultABI,
        functionName: 'getTotalValue',
      },
      {
        address: CONTRACT_ADDRESSES.VAULT,
        abi: OnChainETFVaultABI,
        functionName: 'totalSupply',
      },
      {
        address: CONTRACT_ADDRESSES.VAULT,
        abi: OnChainETFVaultABI,
        functionName: 'getAssets',
      },
      {
        address: CONTRACT_ADDRESSES.VAULT,
        abi: OnChainETFVaultABI,
        functionName: 'getTargetWeights',
      },
      {
        address: CONTRACT_ADDRESSES.VAULT,
        abi: OnChainETFVaultABI,
        functionName: 'getReserves',
      },
      {
        address: CONTRACT_ADDRESSES.VAULT,
        abi: OnChainETFVaultABI,
        functionName: 'redemptionFeeBps',
      },
      {
        address: CONTRACT_ADDRESSES.VAULT,
        abi: OnChainETFVaultABI,
        functionName: 'managementFeeBps',
      },
      {
        address: CONTRACT_ADDRESSES.VAULT,
        abi: OnChainETFVaultABI,
        functionName: 'checkRebalance',
      },
    ],
    query: {
      refetchInterval: pollingInterval,
    },
  })

  // 解析数据
  const nav = data?.[0]?.result as bigint | undefined
  const totalValue = data?.[1]?.result as bigint | undefined
  const totalSupply = data?.[2]?.result as bigint | undefined
  const assets = data?.[3]?.result as `0x${string}`[] | undefined
  const targetWeights = data?.[4]?.result as bigint[] | undefined
  const reserves = data?.[5]?.result as bigint[] | undefined
  const redemptionFeeBps = data?.[6]?.result as bigint | undefined
  const managementFeeBps = data?.[7]?.result as bigint | undefined
  const rebalanceData = data?.[8]?.result as [boolean, bigint, bigint] | undefined

  return {
    nav: nav ?? 0n,
    totalValue: totalValue ?? 0n,
    totalSupply: totalSupply ?? 0n,
    assets: assets ?? [],
    targetWeights: targetWeights ?? [],
    reserves: reserves ?? [],
    redemptionFeeBps: redemptionFeeBps ?? 0n,
    managementFeeBps: managementFeeBps ?? 0n,
    rebalance: rebalanceData
      ? {
          needed: rebalanceData[0],
          maxDeviation: rebalanceData[1],
          timeRemaining: rebalanceData[2],
        }
      : { needed: false, maxDeviation: 0n, timeRemaining: 0n },
    blockNumber,
    isLoading,
    error,
    refetch,
  }
}
