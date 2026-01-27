/**
 * CA地址格式验证工具
 * 支持Solana和Ethereum地址格式验证
 */

export type ChainType = 'solana' | 'ethereum' | 'unknown';

export interface ValidationResult {
  isValid: boolean;
  chainType: ChainType;
  error?: string;
}

/**
 * 验证Solana地址格式
 * Solana地址是Base58编码，长度通常在32-44个字符之间
 * 注意：虽然标准Base58不包含0,O,I,l，但某些平台（如pump.fun）可能使用变体编码
 * 因此我们采用更宽松的验证规则
 */
function validateSolanaAddress(address: string): boolean {
  // 宽松的Base58字符集验证（包含所有字母和数字，排除特殊字符）
  // 允许: 数字0-9, 大写A-Z, 小写a-z
  const base58Regex = /^[0-9A-Za-z]{32,44}$/;
  return base58Regex.test(address);
}

/**
 * 验证Ethereum地址格式
 * Ethereum地址以0x开头，后跟40个十六进制字符
 */
function validateEthereumAddress(address: string): boolean {
  const ethRegex = /^0x[a-fA-F0-9]{40}$/;
  return ethRegex.test(address);
}

/**
 * 自动检测并验证CA地址
 * @param address 待验证的地址
 * @returns 验证结果，包含是否有效、链类型和错误信息
 */
export function validateContractAddress(address: string): ValidationResult {
  // 去除首尾空格
  const trimmedAddress = address.trim();

  // 检查是否为空
  if (!trimmedAddress) {
    return {
      isValid: false,
      chainType: 'unknown',
      error: '地址不能为空',
    };
  }

  // 检查长度是否合理（最短32字符，最长42字符含0x）
  if (trimmedAddress.length < 32 || trimmedAddress.length > 44) {
    return {
      isValid: false,
      chainType: 'unknown',
      error: '地址长度不正确',
    };
  }

  // 优先检查Ethereum地址（以0x开头）
  if (trimmedAddress.startsWith('0x')) {
    if (validateEthereumAddress(trimmedAddress)) {
      return {
        isValid: true,
        chainType: 'ethereum',
      };
    } else {
      return {
        isValid: false,
        chainType: 'ethereum',
        error: 'Ethereum地址格式不正确（应为0x+40个十六进制字符）',
      };
    }
  }

  // 检查Solana地址
  if (validateSolanaAddress(trimmedAddress)) {
    return {
      isValid: true,
      chainType: 'solana',
    };
  }

  // 都不匹配
  return {
    isValid: false,
    chainType: 'unknown',
    error: '地址格式不正确（支持Solana或Ethereum地址）',
  };
}

/**
 * 获取友好的错误提示消息
 */
export function getValidationErrorMessage(result: ValidationResult): string {
  if (result.isValid) {
    return '';
  }

  if (result.error) {
    return result.error;
  }

  return '地址格式验证失败';
}
