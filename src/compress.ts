#!/usr/bin/env node
/**
 * sharp 压缩核心逻辑
 * 遵循 nodejs-best-practices: 分层结构，错误处理
 */

import { CompressError, UnsupportedFormatError } from './errors.js';
import { SupportedFormat, validateFormat, validateQuality, validateDimensions } from './utils.js';
import sharp from 'sharp';
import fs from 'fs/promises';
import path from 'path';

/**
 * 压缩选项
 */
export interface CompressOptions {
  /** 输出格式（jpg/png/webp/avif/tiff） */
  targetFormat?: SupportedFormat;
  /** 有损压缩质量 1-100（仅 lossless=false 时有效） */
  quality?: number;
  /** 是否无损压缩（默认 false） */
  lossless?: boolean;
  /** 最大宽度（保持比例） */
  width?: number;
  /** 最大高度（保持比例） */
  height?: number;
  /** 输出目录（默认 ./output） */
  outputDir?: string;
}

/**
 * 压缩单个图片文件
 * @param inputPath 输入文件路径
 * @param options 压缩选项
 * @returns 输出文件路径
 */
export async function compressImage(
  inputPath: string,
  options: CompressOptions = {}
): Promise<string> {
  const {
    targetFormat,
    quality,
    lossless = false,
    width,
    height,
    outputDir = path.join(process.cwd(), 'output'),
  } = options;

  // 验证输入文件存在
  try {
    await fs.access(inputPath);
  } catch {
    throw new CompressError(`输入文件不存在: ${inputPath}`);
  }

  // 验证参数
  const validatedQuality = validateQuality(quality);
  validateDimensions(width, height);

  // 确定输出格式
  let outputFormat: SupportedFormat;
  if (targetFormat) {
    outputFormat = validateFormat(targetFormat);
  } else {
    // 保持原格式
    const ext = path.extname(inputPath).toLowerCase().replace('.', '');
    outputFormat = validateFormat(ext === 'jpeg' ? 'jpg' : ext);
  }

  // JPEG 不支持无损，提示并转 webp
  if (lossless && (outputFormat === 'jpg' || outputFormat === 'jpeg')) {
    throw new UnsupportedFormatError(
      `JPEG 格式不支持无损压缩。请选择 webp/png/avif 格式，或使用有损压缩。`
    );
  }

  // 构建输出文件路径
  const baseName = path.basename(inputPath, path.extname(inputPath));
  const outputFileName = `${baseName}.${outputFormat === 'jpg' ? 'jpg' : outputFormat}`;
  const outputPath = path.join(outputDir, outputFileName);

  // 确保输出目录存在
  await fs.mkdir(outputDir, { recursive: true });

  try {
    // 创建 sharp 实例
    let sharpInstance = sharp(inputPath);

    // 缩放（如果指定了尺寸）
    if (width || height) {
      sharpInstance = sharpInstance.resize({
        width,
        height,
        fit: 'inside', // 保持比例，不超过指定尺寸
        withoutEnlargement: true, // 不放大小图
      });
    }

    // 根据格式和压缩模式配置
    if (lossless) {
      // 无损压缩
      switch (outputFormat) {
        case 'png':
          sharpInstance = sharpInstance.png({ compressionLevel: 9 });
          break;
        case 'webp':
          sharpInstance = sharpInstance.webp({ lossless: true });
          break;
        case 'avif':
          sharpInstance = sharpInstance.avif({ lossless: true });
          break;
        case 'tiff':
          // TIFF 格式不支持 lossless 参数，使用 compression
          sharpInstance = sharpInstance.tiff({ compression: 'lzw' });
          break;
      }
    } else {
      // 有损压缩
      switch (outputFormat) {
        case 'jpg':
        case 'jpeg':
          sharpInstance = sharpInstance.jpeg({ quality: validatedQuality });
          break;
        case 'png':
          // PNG 默认无损，但有损用 palette
          sharpInstance = sharpInstance.png({ quality: validatedQuality });
          break;
        case 'webp':
          sharpInstance = sharpInstance.webp({ quality: validatedQuality });
          break;
        case 'avif':
          sharpInstance = sharpInstance.avif({ quality: validatedQuality });
          break;
        case 'tiff':
          sharpInstance = sharpInstance.tiff({ quality: validatedQuality });
          break;
      }
    }

    // 执行压缩并保存
    await sharpInstance.toFile(outputPath);

    return outputPath;
  } catch (err: any) {
    if (err instanceof UnsupportedFormatError) throw err;
    throw new CompressError(`压缩失败: ${err.message}`);
  }
}

/**
 * 批量压缩目录下的所有图片
 * @param inputDir 输入目录
 * @param options 压缩选项
 * @returns 输出文件路径列表
 */
export async function compressDirectory(
  inputDir: string,
  options: CompressOptions = {}
): Promise<string[]> {
  const fs = await import('fs/promises');
  const path = await import('path');

  // 验证输入目录存在
  try {
    const stats = await fs.stat(inputDir);
    if (!stats.isDirectory()) {
      throw new CompressError(`输入路径不是目录: ${inputDir}`);
    }
  } catch (err: any) {
    if (err instanceof CompressError) throw err;
    throw new CompressError(`输入目录不存在: ${inputDir}`);
  }

  // 读取目录下所有文件
  const files = await fs.readdir(inputDir);
  const supportedExts = ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.tiff', '.tif'];
  
  const imageFiles = files.filter(file => {
    const ext = path.extname(file).toLowerCase();
    return supportedExts.includes(ext);
  });

  if (imageFiles.length === 0) {
    throw new CompressError(`目录中没有找到支持的图片文件: ${inputDir}`);
  }

  // 并行压缩所有图片（nodejs-best-practices: 用 Promise.all 并行处理独立任务）
  const results = await Promise.allSettled(
    imageFiles.map(file => {
      const inputPath = path.join(inputDir, file);
      return compressImage(inputPath, options);
    })
  );

  // 收集成功结果，记录失败
  const outputPaths: string[] = [];
  const errors: string[] = [];

  results.forEach((result, index) => {
    if (result.status === 'fulfilled') {
      outputPaths.push(result.value);
    } else {
      errors.push(`${imageFiles[index]}: ${result.reason}`);
    }
  });

  if (errors.length > 0) {
    console.warn(`⚠️ 部分文件压缩失败:\n${errors.join('\n')}`);
  }

  return outputPaths;
}
