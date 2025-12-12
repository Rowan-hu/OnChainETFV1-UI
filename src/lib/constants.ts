// 默认配置常量
// 默认滑点调高到 3%，避免测试网流动性稀薄导致交易模拟直接失败
export const DEFAULT_SLIPPAGE_BPS = 300 // 3%
export const DEFAULT_DEADLINE_MINUTES = 20
export const DEFAULT_POLLING_INTERVAL = 10000 // 10 秒

// 轮询间隔选项（毫秒）
export const POLLING_OPTIONS = [5000, 10000, 15000, 30000] as const

// 滑点选项（基点）
// 扩大可选范围以便在流动性稀薄时提高容忍度
export const SLIPPAGE_OPTIONS = [50, 100, 200, 500, 1000, 2000] as const // 0.5%, 1%, 2%, 5%, 10%, 20%

// 精度
export const PRECISION = {
  ETH: 18,
  USDC: 6,
  BPS: 10000, // 基点总数
  NAV: 18, // NAV 精度
} as const

// Router 模式：与脚本保持一致的最大 USDC 上限（用于宽松滑点保护）
export const DEFAULT_MAX_USDC_IN = 25_000n * 10n ** 6n

// 最大值
export const MAX_UINT256 = 2n ** 256n - 1n

// 交易状态
export const TX_STATUS = {
  IDLE: 'idle',
  PENDING_SIGNATURE: 'pending_signature',
  PENDING_CONFIRMATION: 'pending_confirmation',
  SUCCESS: 'success',
  FAILED: 'failed',
} as const

export type TxStatus = (typeof TX_STATUS)[keyof typeof TX_STATUS]

// 交易类型
export const TX_TYPE = {
  MINT: 'mint',
  REDEEM: 'redeem',
  APPROVE: 'approve',
} as const

export type TxType = (typeof TX_TYPE)[keyof typeof TX_TYPE]
