import { encodePacked, type Address } from 'viem'

/**
 * T034: Uniswap 路径生成工具
 * 用于生成 Uniswap V3 swap 路径
 */

// Uniswap V3 费率等级
export const FEE_TIERS = {
  LOWEST: 100,   // 0.01%
  LOW: 500,      // 0.05%
  MEDIUM: 3000,  // 0.3%
  HIGH: 10000,   // 1%
} as const

export type FeeTier = typeof FEE_TIERS[keyof typeof FEE_TIERS]

/**
 * 编码单跳路径
 * @param tokenIn 输入代币
 * @param fee 费率
 * @param tokenOut 输出代币
 */
export function encodeSingleHopPath(
  tokenIn: Address,
  fee: FeeTier,
  tokenOut: Address
): `0x${string}` {
  return encodePacked(
    ['address', 'uint24', 'address'],
    [tokenIn, fee, tokenOut]
  )
}

/**
 * 编码多跳路径
 * @param tokens 代币地址数组
 * @param fees 费率数组（长度应为 tokens.length - 1）
 */
export function encodeMultiHopPath(
  tokens: Address[],
  fees: FeeTier[]
): `0x${string}` {
  if (tokens.length < 2) {
    throw new Error('Path must have at least 2 tokens')
  }
  if (fees.length !== tokens.length - 1) {
    throw new Error('Fees length must be tokens length - 1')
  }

  const types: string[] = ['address']
  const values: (Address | number)[] = [tokens[0]]

  for (let i = 0; i < fees.length; i++) {
    types.push('uint24', 'address')
    values.push(fees[i], tokens[i + 1])
  }

  return encodePacked(types as ('address' | 'uint24')[], values as (Address | number)[])
}

/**
 * 反转路径（用于 ExactOutput）
 * ExactOutput 需要反向路径：tokenOut -> ... -> tokenIn
 */
export function reversePath(path: `0x${string}`): `0x${string}` {
  // 解析路径
  const pathBytes = path.slice(2) // 移除 0x
  const tokens: Address[] = []
  const fees: FeeTier[] = []

  // 每个 token 是 20 bytes (40 hex chars)
  // 每个 fee 是 3 bytes (6 hex chars)
  let offset = 0
  while (offset < pathBytes.length) {
    // 读取 token (20 bytes)
    const token = `0x${pathBytes.slice(offset, offset + 40)}` as Address
    tokens.push(token)
    offset += 40

    // 如果还有数据，读取 fee (3 bytes)
    if (offset < pathBytes.length) {
      const feeHex = pathBytes.slice(offset, offset + 6)
      const fee = parseInt(feeHex, 16) as FeeTier
      fees.push(fee)
      offset += 6
    }
  }

  // 反转
  const reversedTokens = [...tokens].reverse()
  const reversedFees = [...fees].reverse()

  return encodeMultiHopPath(reversedTokens, reversedFees)
}

/**
 * 获取常用的 USDC -> WETH 路径
 */
export function getUsdcToWethPath(
  usdc: Address,
  weth: Address,
  fee: FeeTier = FEE_TIERS.MEDIUM
): `0x${string}` {
  return encodeSingleHopPath(usdc, fee, weth)
}

/**
 * 获取 ExactOutput 路径（WETH -> USDC，但编码为 USDC -> WETH）
 * 用于铸造：用户想要精确数量的 WETH，支付 USDC
 */
export function getExactOutputPath(
  tokenIn: Address,  // USDC
  tokenOut: Address, // WETH
  fee: FeeTier = FEE_TIERS.MEDIUM
): `0x${string}` {
  // ExactOutput 需要反向编码：tokenOut -> tokenIn
  return encodeSingleHopPath(tokenOut, fee, tokenIn)
}
