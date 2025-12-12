import { useAccount, useBalance, useReadContract } from 'wagmi'
import { CONTRACT_ADDRESSES } from '../contracts/addresses'
import OnChainETFVaultABI from '../contracts/abis/OnChainETFVault.json'
import ERC20ABI from '../contracts/abis/ERC20.json'

/**
 * T025: useAccountData Hook
 * 查询用户的 ETF 余额和 USDC 余额
 */
export function useAccountData() {
  const { address, isConnected } = useAccount()

  // ETH 余额
  const { data: ethBalance, isLoading: ethLoading, refetch: refetchEth } = useBalance({
    address,
    query: {
      refetchInterval: 10000, // 每 10 秒自动刷新一次
    },
  })

  // ETF 份额余额
  const { data: etfBalance, isLoading: etfLoading, refetch: refetchEtf } = useReadContract({
    address: CONTRACT_ADDRESSES.VAULT,
    abi: OnChainETFVaultABI,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    query: {
      enabled: isConnected && !!address,
      refetchInterval: 10000, // 每 10 秒自动刷新一次
    },
  })

  // USDC 余额
  const { data: usdcBalance, isLoading: usdcLoading, refetch: refetchUsdc } = useReadContract({
    address: CONTRACT_ADDRESSES.USDC,
    abi: ERC20ABI,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    query: {
      enabled: isConnected && !!address,
      refetchInterval: 10000, // 每 10 秒自动刷新一次
    },
  })

  const refetch = () => {
    refetchEth()
    refetchEtf()
    refetchUsdc()
  }

  return {
    address,
    isConnected,
    ethBalance: ethBalance?.value ?? 0n,
    etfBalance: (etfBalance as bigint) ?? 0n,
    usdcBalance: (usdcBalance as bigint) ?? 0n,
    isLoading: ethLoading || etfLoading || usdcLoading,
    refetch,
  }
}
