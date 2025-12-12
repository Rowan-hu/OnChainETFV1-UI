import { formatUnits, parseUnits, type Address } from 'viem'
import { PRECISION } from './constants'

/**
 * 缩略地址显示
 */
export function shortenAddress(address: Address, chars = 4): string {
  return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`
}

/**
 * 缩略交易哈希显示
 */
export function shortenHash(hash: string, chars = 6): string {
  return `${hash.slice(0, chars + 2)}...${hash.slice(-chars)}`
}

/**
 * 格式化代币数量（带精度）
 */
export function formatTokenAmount(
  amount: bigint,
  decimals: number,
  displayDecimals = 4
): string {
  const formatted = formatUnits(amount, decimals)
  const num = parseFloat(formatted)
  
  if (num === 0) return '0'
  if (num < 0.0001) return '<0.0001'
  
  return num.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: displayDecimals,
  })
}

/**
 * 格式化代币数量（完整精度，不截断）
 */
export function formatTokenAmountFull(
  amount: bigint,
  decimals: number,
  maxDecimals = 8
): string {
  const formatted = formatUnits(amount, decimals)
  const num = parseFloat(formatted)
  
  if (num === 0) return '0'
  
  // 对于非常小的数字，显示实际值而不是 <0.0001
  if (num < 1) {
    // 找到第一个非零数字并保留足够的精度
    return num.toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: maxDecimals,
    })
  }
  
  return num.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 4,
  })
}

/**
 * 解析代币数量输入
 */
export function parseTokenAmount(amount: string, decimals: number): bigint {
  try {
    // 移除逗号
    const cleaned = amount.replace(/,/g, '')
    return parseUnits(cleaned, decimals)
  } catch {
    return 0n
  }
}

/**
 * 格式化 USD 金额
 */
export function formatUSD(amount: bigint, decimals = 18): string {
  const num = parseFloat(formatUnits(amount, decimals))
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num)
}

/**
 * 格式化百分比
 */
export function formatPercent(bps: number): string {
  return `${(bps / 100).toFixed(2)}%`
}

/**
 * 格式化基点为百分比
 */
export function bpsToPercent(bps: bigint | number): number {
  return Number(bps) / PRECISION.BPS * 100
}

/**
 * 格式化时间戳
 */
export function formatTimestamp(timestamp: number): string {
  return new Date(timestamp * 1000).toLocaleString()
}

/**
 * 格式化剩余时间
 */
export function formatTimeRemaining(seconds: number): string {
  if (seconds <= 0) return '可立即执行'
  
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60
  
  if (hours > 0) {
    return `${hours}h ${minutes}m`
  }
  if (minutes > 0) {
    return `${minutes}m ${secs}s`
  }
  return `${secs}s`
}

/**
 * 格式化区块高度
 */
export function formatBlockNumber(blockNumber: bigint): string {
  return `#${blockNumber.toLocaleString()}`
}
