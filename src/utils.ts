#!/usr/bin/env node
/**
 * 工具函数 - 格式判断、路径处理
 * 遵循 nodejs-best-practices: 在边界验证所有输入
 */

import { ValidationError } from './errors.js';
import path from 'path';
import url from 'url';

/**
 * 支持的输出格式
 */
export const SUPPORTED_FORMATS = ['jpg', 'jpeg', 'png', 'webp', 'avif', 'tiff'] as const;
export type SupportedFormat = (typeof SUPPORTED_FORMATS)[number];

/**
 * 验证目标格式是否支持
 */
export function validateFormat(format: string): SupportedFormat {
  const normalizedFormat = format.toLowerCase();
  if (!SUPPORTED_FORMATS.includes(normalizedFormat as SupportedFormat)) {
    throw new ValidationError(
      `不支持的输出格式: ${format}。支持的格式: ${SUPPORTED_FORMATS.join(', ')}`
    );
  }
  return normalizedFormat as SupportedFormat;
}

/**
 * 从文件路径/URL 中提取文件扩展名（不含点号）
 */
export function getExtension(filePath: string): string {
  // 处理 URL（可能带查询参数）
  let cleanPath = filePath;
  try {
    const urlObj = new url.URL(filePath);
    cleanPath = urlObj.pathname;
  } catch {
    // 不是 URL，按普通路径处理
    cleanPath = filePath;
  }
  
  const ext = path.extname(cleanPath).toLowerCase().replace('.', '');
  return ext === 'jpeg' ? 'jpg' : ext;
}

/**
 * 验证 URL 格式
 */
export function validateUrl(inputUrl: string): void {
  try {
    const urlObj = new url.URL(inputUrl);
    if (!['http:', 'https:'].includes(urlObj.protocol)) {
      throw new ValidationError(`不支持的 URL 协议: ${urlObj.protocol}，仅支持 http 和 https`);
    }
  } catch (err) {
    if (err instanceof ValidationError) throw err;
    throw new ValidationError(`无效的 URL: ${inputUrl}`);
  }
}

/**
 * 验证本地文件路径是否存在
 * 注意：这个函数在浏览器环境不可用，仅用于 Node.js 环境
 */
export async function validateFilePath(filePath: string): Promise<void> {
  const fs = await import('fs/promises');
  try {
    const stats = await fs.stat(filePath);
    if (!stats.isFile()) {
      throw new ValidationError(`路径不是文件: ${filePath}`);
    }
  } catch (err: any) {
    if (err.code === 'ENOENT') {
      throw new ValidationError(`文件不存在: ${filePath}`);
    }
    if (err instanceof ValidationError) throw err;
    throw err;
  }
}

/**
 * 验证并规范化 quality 参数
 */
export function validateQuality(quality?: number): number {
  if (quality === undefined) return 80; // 默认值
  if (!Number.isInteger(quality) || quality < 1 || quality > 100) {
    throw new ValidationError(`quality 必须是 1-100 之间的整数，当前值: ${quality}`);
  }
  return quality;
}

/**
 * 验证尺寸参数
 */
export function validateDimensions(width?: number, height?: number): void {
  if (width !== undefined) {
    if (!Number.isInteger(width) || width < 1) {
      throw new ValidationError(`width 必须是正整数，当前值: ${width}`);
    }
  }
  if (height !== undefined) {
    if (!Number.isInteger(height) || height < 1) {
      throw new ValidationError(`height 必须是正整数，当前值: ${height}`);
    }
  }
}
