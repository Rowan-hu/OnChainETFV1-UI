import { useAccount, usePublicClient } from 'wagmi'
import { useQuery } from '@tanstack/react-query'
import { parseAbiItem } from 'viem'
import { CONTRACT_ADDRESSES } from '../contracts/addresses'

export interface TransactionRecord {
  id: string
  type: 'mint' | 'redeem'
  txHash: string
  blockNumber: bigint
  timestamp?: number
  shares: bigint
  nav?: bigint // 仅铸造
  fee?: bigint // 仅赎回
  amounts?: bigint[] // 仅赎回
}

/**
 * T057: useTransactionHistory Hook
 * 查询链上 Minted 和 Redeemed 事件
 */
export function useTransactionHistory() {
  const { address } = useAccount()
  const publicClient = usePublicClient()

  const {
    data: transactions,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['transactionHistory', address],
    queryFn: async (): Promise<TransactionRecord[]> => {
      if (!address || !publicClient) return []

      const vaultAddress = CONTRACT_ADDRESSES.VAULT
      if (vaultAddress === '0x0000000000000000000000000000000000000000') {
        return []
      }

      // PublicNode 支持更大的区块范围，查询最近 5000 个区块的历史记录
      // 约 20-24 小时的交易历史（Sepolia 出块时间约 12-15 秒）
      const currentBlock = await publicClient.getBlockNumber()
      const fromBlock = currentBlock > 5000n ? currentBlock - 5000n : 0n

      // Minted 事件
      const mintedLogs = await publicClient.getLogs({
        address: vaultAddress,
        event: parseAbiItem('event Minted(address indexed receiver, uint256 shares, uint256 nav)'),
        args: { receiver: address },
        fromBlock,
        toBlock: currentBlock,
      })

      // Vault 直接赎回事件（caller 是用户）
      const vaultRedeemedLogs = await publicClient.getLogs({
        address: vaultAddress,
        event: parseAbiItem('event Redeemed(address indexed caller, address indexed to, uint256 shares, uint256 fee, uint256[] amounts)'),
        args: { caller: address },
        fromBlock,
        toBlock: currentBlock,
      })

      // Router 赎回事件（通过 Router 的 redeemToToken）
      const routerRedeemedLogs = await publicClient.getLogs({
        address: CONTRACT_ADDRESSES.ROUTER,
        event: parseAbiItem('event SwappedFromETF(address indexed user, uint256 shares, address indexed tokenOut, uint256 amountOut)'),
        args: { user: address },
        fromBlock,
        toBlock: currentBlock,
      })
      
      // 合并并格式化
      const mintRecords: TransactionRecord[] = mintedLogs.map((log) => ({
        id: `${log.transactionHash}-${log.logIndex}`,
        type: 'mint' as const,
        txHash: log.transactionHash,
        blockNumber: log.blockNumber,
        shares: log.args.shares ?? 0n,
        nav: log.args.nav ?? 0n,
      }))

      // Vault 直接赎回记录
      const vaultRedeemRecords: TransactionRecord[] = vaultRedeemedLogs.map((log) => ({
        id: `${log.transactionHash}-${log.logIndex}`,
        type: 'redeem' as const,
        txHash: log.transactionHash,
        blockNumber: log.blockNumber,
        shares: log.args.shares ?? 0n,
        fee: log.args.fee ?? 0n,
        amounts: log.args.amounts as bigint[] | undefined,
      }))

      // Router 赎回记录
      const routerRedeemRecords: TransactionRecord[] = routerRedeemedLogs.map((log) => ({
        id: `${log.transactionHash}-${log.logIndex}`,
        type: 'redeem' as const,
        txHash: log.transactionHash,
        blockNumber: log.blockNumber,
        shares: log.args.shares ?? 0n,
        fee: 0n, // Router 事件中没有 fee 信息
        amounts: undefined, // Router 事件中没有 amounts 信息
      }))

      // 合并所有记录并按区块号降序排列
      return [...mintRecords, ...vaultRedeemRecords, ...routerRedeemRecords].sort(
        (a, b) => Number(b.blockNumber - a.blockNumber)
      )
    },
    enabled: !!address && !!publicClient,
    staleTime: 0, // 始终获取最新数据
    refetchInterval: 10000, // 每 10 秒自动刷新
    refetchOnWindowFocus: true, // 窗口聚焦时刷新
  })

  return {
    transactions: transactions ?? [],
    isLoading,
    error,
    refetch,
  }
}
