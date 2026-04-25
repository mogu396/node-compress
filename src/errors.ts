#!/usr/bin/env node
/**
 * 自定义错误类 - 统一错误处理
 * 遵循 nodejs-best-practices: 创建自定义错误类，支持统一错误处理
 */

/**
 * 基础错误类
 */
export class MooguCompressError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly statusCode: number = 500
  ) {
    super(message);
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * 输入验证错误 (400)
 */
export class ValidationError extends MooguCompressError {
  constructor(message: string) {
    super('VALIDATION_ERROR', message, 400);
  }
}

/**
 * 文件未找到错误 (404)
 */
export class NotFoundError extends MooguCompressError {
  constructor(message: string) {
    super('NOT_FOUND', message, 404);
  }
}

/**
 * 不支持的文件格式错误 (415)
 */
export class UnsupportedFormatError extends MooguCompressError {
  constructor(message: string) {
    super('UNSUPPORTED_FORMAT', message, 415);
  }
}

/**
 * 下载错误 (422)
 */
export class DownloadError extends MooguCompressError {
  constructor(message: string) {
    super('DOWNLOAD_FAILED', message, 422);
  }
}

/**
 * 压缩处理错误 (500)
 */
export class CompressError extends MooguCompressError {
  constructor(message: string) {
    super('COMPRESS_FAILED', message, 500);
  }
}
