import { type Address } from 'viem'

// Sepolia 测试网合约地址
export const CONTRACT_ADDRESSES = {
  // OnChainETF 合约
  VAULT: (import.meta.env.VITE_VAULT_ADDRESS || '0x0000000000000000000000000000000000000000') as Address,
  ROUTER: (import.meta.env.VITE_ROUTER_ADDRESS || '0x0000000000000000000000000000000000000000') as Address,
  PRICE_ORACLE: (import.meta.env.VITE_PRICE_ORACLE_ADDRESS || '0x0000000000000000000000000000000000000000') as Address,
  
  // 代币地址（与后端部署保持一致）
  USDC: (import.meta.env.VITE_USDC_ADDRESS || '0x9A416a6dC6264E834d2Bc7919cEb933BaC93611F') as Address,
  WETH: '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14' as Address, // Mock WETH
  WBTC: '0x44C4E06bA9e7F8829Dc38dd4458A9BB9F3D30465' as Address, // Mock WBTC  
  DAI: '0xd42d824ECA3731eedD12A31DF7bf62B8E8B6D5D9' as Address, // Mock DAI
  
  // Uniswap V3
  UNISWAP_QUOTER: (import.meta.env.VITE_UNISWAP_QUOTER_ADDRESS || '0xf0c802DCb0cF1C4f7B953756b49D940EED190221') as Address,
  UNISWAP_ROUTER: (import.meta.env.VITE_UNISWAP_ROUTER_ADDRESS || '0x3bFA4769FB09eefC5a80d6E87c3B9C650f7Ae48E') as Address,
} as const

// 链 ID
export const CHAIN_ID = {
  SEPOLIA: 11155111,
} as const

// Etherscan 链接
export const getEtherscanUrl = (type: 'tx' | 'address', hash: string) => {
  return `https://sepolia.etherscan.io/${type}/${hash}`
}
