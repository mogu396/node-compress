#!/usr/bin/env node
/**
 * CLI 入口 - 参数解析和路由
 * 遵循 nodejs-best-practices: 分层结构，输入验证在边界
 */

// 必须先设置 stdin 为 resume，避免 Windows 下的 EPIPE 错误
process.stdin.resume();

import { program } from 'commander';
import path from 'path';
import { validateFormat, SUPPORTED_FORMATS } from './utils.js';
import { compressImage, compressDirectory } from './compress.js';
import { downloadImage } from './download.js';
import { MooguCompressError, ValidationError } from './errors.js';

/**
 * 统一错误处理
 * 遵循 nodejs-best-practices: 集中错误处理，客户端显示友好信息，日志显示详细
 */
function handleError(error: Error): never {
  if (error instanceof MooguCompressError) {
    // 用户友好的错误信息
    console.error(`❌ 错误 [${error.code}]: ${error.message}`);
    
    // 开发环境下显示堆栈（遵循 nodejs-best-practices）
    if (process.env.NODE_ENV === 'development') {
      console.error(`\n📋 堆栈:\n${error.stack}`);
    }
    
    process.exit(error.statusCode === 500 ? 1 : 0);
  } else {
    // 未知错误
    console.error(`❌ 未知错误: ${error.message}`);
    if (process.env.NODE_ENV === 'development') {
      console.error(`\n📋 堆栈:\n${error.stack}`);
    }
    process.exit(1);
  }
}

/**
 * 主函数
 */
async function main(): Promise<void> {
  program
    .name('moogu')
    .description('图片压缩脚手架工具 - 支持有损/无损压缩、格式转换、批量处理')
    .version('1.0.0');

  // 单文件/URL 压缩命令
  program
    .command('compress')
    .description('压缩单个图片（文件或 URL）')
    .option('--url <url>', '图片 URL（自动下载后压缩）')
    .option('--input <path>', '本地图片文件路径')
    .option('--target <format>', `输出格式 (${SUPPORTED_FORMATS.join('/')})`)
    .option('--quality <number>', '有损压缩质量 1-100 (默认 80)', '80')
    .option('--lossless', '启用无损压缩（忽略 quality，JPEG 不支持）')
    .option('--width <number>', '最大宽度（保持比例）')
    .option('--height <number>', '最大高度（保持比例）')
    .option('--output <dir>', '输出目录 (默认 ./output)')
    .action(async (options) => {
      try {
        // 验证输入：url 和 input 必须提供一个
        if (!options.url && !options.input) {
          throw new ValidationError('必须提供 --url 或 --input 参数');
        }
        if (options.url && options.input) {
          throw new ValidationError('不能同时使用 --url 和 --input');
        }

        let inputPath: string;

        // 处理 URL 输入
        if (options.url) {
          console.log(`⬇️ 正在下载: ${options.url}`);
          inputPath = await downloadImage(options.url, path.join(process.cwd(), 'output', 'downloads'));
          console.log(`✅ 下载完成: ${inputPath}`);
        } else {
          // 验证本地文件
          const fs = await import('fs/promises');
          try {
            await fs.access(options.input);
          } catch {
            throw new ValidationError(`文件不存在: ${options.input}`);
          }
          inputPath = options.input;
        }

        // 解析尺寸参数
        const width = options.width ? parseInt(options.width) : undefined;
        const height = options.height ? parseInt(options.height) : undefined;

        // 构建压缩选项
        const compressOptions: any = {
          targetFormat: options.target ? validateFormat(options.target) : undefined,
          quality: options.quality ? parseInt(options.quality) : 80,
          lossless: options.lossless || false,
          width,
          height,
          outputDir: options.output || path.join(process.cwd(), 'output'),
        };

        // 执行压缩
        console.log(`🔄 正在压缩: ${inputPath}`);
        const outputPath = await compressImage(inputPath, compressOptions);
        console.log(`✅ 压缩完成: ${outputPath}`);
      } catch (error) {
        handleError(error as Error);
      }
    });

  // 批量压缩命令
  program
    .command('batch')
    .description('批量压缩目录下的所有图片')
    .requiredOption('--input <dir>', '输入目录路径')
    .option('--target <format>', `输出格式 (${SUPPORTED_FORMATS.join('/')})`)
    .option('--quality <number>', '有损压缩质量 1-100 (默认 80)', '80')
    .option('--lossless', '启用无损压缩（忽略 quality）')
    .option('--width <number>', '最大宽度（保持比例）')
    .option('--height <number>', '最大高度（保持比例）')
    .option('--output <dir>', '输出目录 (默认 ./output)')
    .action(async (options) => {
      try {
        // 解析尺寸参数
        const width = options.width ? parseInt(options.width) : undefined;
        const height = options.height ? parseInt(options.height) : undefined;

        // 构建压缩选项
        const compressOptions: any = {
          targetFormat: options.target ? validateFormat(options.target) : undefined,
          quality: options.quality ? parseInt(options.quality) : 80,
          lossless: options.lossless || false,
          width,
          height,
          outputDir: options.output || path.join(process.cwd(), 'output'),
        };

        // 执行批量压缩
        console.log(`🔄 正在批量压缩目录: ${options.input}`);
        const outputPaths = await compressDirectory(options.input, compressOptions);
        console.log(`✅ 批量压缩完成，共处理 ${outputPaths.length} 个文件:`);
        outputPaths.forEach(p => console.log(`   - ${p}`));
      } catch (error) {
        handleError(error as Error);
      }
    });

  // 解析命令行参数
  await program.parseAsync(process.argv);
}

// 执行主函数
main().catch(handleError);
