import { FEE_TIERS, type FeeTier } from './pathGenerator'
import type { Address } from 'viem'

/**
 * 资产到最优费率的映射
 * 基于 Uniswap V3 Sepolia 池子的实际流动性分布
 * key: 资产地址（小写）
 * 
 * 根据实际部署的 Vault 配置填写对应地址
 */
export const ASSET_FEE_CONFIG: Record<string, FeeTier> = {
  // 实际 Sepolia 测试网部署的资产地址（与后端部署保持一致）
  // WETH: 0.3% 标准费率
  '0xfff9976782d46cc05630d1f6ebab18b2324d6b14': FEE_TIERS.MEDIUM,  // 3000
  // WBTC: 0.3% 标准费率
  '0x44c4e06ba9e7f8829dc38dd4458a9bb9f3d30465': FEE_TIERS.MEDIUM,  // 3000
  // DAI/USDC: 0.05% 池子流动性最高（稳定币对）
  '0xd42d824eca3731eedd12a31df7bf62b8e8b6d5d9': FEE_TIERS.LOW,     // 500
}

/**
 * 获取资产的最优交易费率
 * @param asset 资产地址（从 useETFData().assets 获取）
 * @returns 最优费率，默认 0.3%
 */
export function getOptimalFee(asset: Address): FeeTier {
  const fee = ASSET_FEE_CONFIG[asset.toLowerCase()]
  return fee ?? FEE_TIERS.MEDIUM
}
