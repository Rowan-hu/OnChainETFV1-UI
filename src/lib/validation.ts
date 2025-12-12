/**
 * 输入验证工具
 * T018c: 份额非负、余额充足检查
 */

/**
 * 验证份额输入是否有效
 */
export function validateSharesInput(
  input: string,
  balance: bigint,
  decimals: number = 18
): { valid: boolean; error?: string } {
  // 空输入
  if (!input || input.trim() === '') {
    return { valid: false }
  }

  // 检查是否为有效数字
  const cleanInput = input.replace(/,/g, '')
  if (!/^\d*\.?\d*$/.test(cleanInput)) {
    return { valid: false, error: '请输入有效数字' }
  }

  // 解析数值
  const value = parseFloat(cleanInput)
  
  // 非负检查
  if (value < 0) {
    return { valid: false, error: '份额不能为负数' }
  }

  // 零值检查
  if (value === 0) {
    return { valid: false, error: '份额必须大于 0' }
  }

  // 余额充足检查
  try {
    const inputBigInt = BigInt(Math.floor(value * 10 ** decimals))
    if (inputBigInt > balance) {
      return { valid: false, error: '余额不足' }
    }
  } catch {
    return { valid: false, error: '输入数值过大' }
  }

  return { valid: true }
}

/**
 * 验证授权额度是否充足
 */
export function validateAllowance(
  required: bigint,
  allowance: bigint
): { sufficient: boolean; needsApproval: boolean } {
  const sufficient = allowance >= required
  return {
    sufficient,
    needsApproval: !sufficient,
  }
}

/**
 * 检查是否为无限授权
 */
export function isUnlimitedApproval(amount: bigint): boolean {
  const MAX_UINT256 = 2n ** 256n - 1n
  return amount >= MAX_UINT256 / 2n
}
