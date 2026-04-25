#!/usr/bin/env node
/**
 * URL 下载功能
 * 遵循 nodejs-best-practices: 异步模式，错误处理
 */

import { DownloadError } from './errors.js';
import { validateUrl } from './utils.js';
import fs from 'fs';
import path from 'path';

// 动态导入 got（ESM 模块）
let got: any;

/**
 * 下载文件 from URL
 * @param url 图片 URL
 * @param outputDir 输出目录
 * @returns 下载后的本地文件路径
 */
export async function downloadImage(url: string, outputDir: string): Promise<string> {
  // 验证 URL
  validateUrl(url);

  // 动态导入 got（避免 ESM 问题）
  if (!got) {
    got = (await import('got')).default;
  }

  // 确保输出目录存在
  await fs.promises.mkdir(outputDir, { recursive: true });

  // 从 URL 提取文件名
  const urlObj = new URL(url);
  const urlPath = urlObj.pathname;
  const ext = path.extname(urlPath) || '.tmp';
  const baseName = path.basename(urlPath, ext) || 'downloaded';
  const outputPath = path.join(outputDir, `${baseName}${ext}`);

  try {
    // 使用 got 下载文件（流式写入，避免内存问题）
    await got(url, {
      signal: AbortSignal.timeout(30_000), // 30 秒超时
    }).pipe(fs.createWriteStream(outputPath));

    return outputPath;
  } catch (err: any) {
    // 清理可能创建的不完整文件
    try {
      await fs.promises.unlink(outputPath);
    } catch {
      // 忽略清理错误
    }

    if (err.name === 'TimeoutError') {
      throw new DownloadError(`下载超时 (30s): ${url}`);
    }
    if (err.code === 'ENOTFOUND') {
      throw new DownloadError(`域名无法解析: ${url}`);
    }
    if (err.response) {
      throw new DownloadError(`HTTP ${err.response.statusCode}: ${url}`);
    }
    throw new DownloadError(`下载失败: ${err.message}`);
  }
}
