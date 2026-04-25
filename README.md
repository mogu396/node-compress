# moogu-compress

图片压缩脚手架工具 - 支持有损/无损压缩、格式转换、批量处理

## 特性

- ✅ 支持多种输出格式：JPG、PNG、WebP、AVIF、TIFF
- ✅ 有损压缩（quality 1-100）和无损压缩
- ✅ 支持从 URL 下载图片并压缩
- ✅ 批量压缩整个目录
- ✅ 支持缩放（保持比例）
- ✅ 遵循 Node.js 最佳实践（分层架构、统一错误处理）
- ✅ TypeScript 编写，类型安全

## 安装

```bash
# 克隆项目
cd moogu-compress

# 安装依赖（强制使用 pnpm）
pnpm install

# 编译 TypeScript
pnpm build

# 全局链接（可选，这样就可以在任意路径使用 moogu-compress 命令）
pnpm link --global
```

## 使用方法

### 压缩单个图片（本地文件）

```bash
# 有损压缩（quality 80）
moogu-compress compress --input ./photo.jpg --target webp --quality 80

# 无损压缩
moogu-compress compress --input ./photo.png --target webp --lossless

# 缩放图片（限制最大宽度）
moogu-compress compress --input ./photo.jpg --target jpg --width 1920
```

### 从 URL 下载并压缩

```bash
moogu-compress compress --url https://example.com/photo.jpg --target webp --quality 80
```

### 批量压缩目录

```bash
# 批量压缩（保持原格式）
moogu-compress batch --input ./photos --output ./compressed

# 批量转换格式（全部转 webp）
moogu-compress batch --input ./photos --target webp --quality 80

# 批量无损压缩
moogu-compress batch --input ./photos --target webp --lossless
```

## 参数说明

### 通用参数

| 参数 | 说明 | 默认值 |
|------|------|--------|
| `--target <format>` | 输出格式 (jpg/png/webp/avif/tiff) | 保持原格式 |
| `--quality <number>` | 有损压缩质量 1-100 | 80 |
| `--lossless` | 启用无损压缩（JPEG 不支持） | false |
| `--width <number>` | 最大宽度（保持比例） | - |
| `--height <number>` | 最大高度（保持比例） | - |
| `--output <dir>` | 输出目录 | `./output` |

### 单文件压缩 (`compress`)

| 参数 | 说明 | 必填 |
|------|------|------|
| `--url <url>` | 图片 URL（自动下载后压缩） | 与 --input 二选一 |
| `--input <path>` | 本地图片文件路径 | 与 --url 二选一 |

### 批量压缩 (`batch`)

| 参数 | 说明 | 必填 |
|------|------|------|
| `--input <dir>` | 输入目录路径 | ✅ |

## 示例

```bash
# 1. 将照片压缩为 WebP（有损，quality 75）
moogu-compress compress --input ./photo.jpg --target webp --quality 75

# 2. 无损压缩 PNG 为 WebP
moogu-compress compress --input ./icon.png --target webp --lossless

# 3. 批量压缩目录，限制最大宽度 1920px
moogu-compress batch --input ./photos --target webp --width 1920

# 4. 从 URL 下载并压缩
moogu-compress compress --url https://example.com/image.png --target jpg --quality 80 --output ./my-photos
```

## 技术栈

- **运行时**: Node.js 22+
- **语言**: TypeScript 5.6+
- **包管理器**: pnpm 10.33+
- **核心依赖**:
  - `sharp`: 图片处理（基于 libvips，性能极强）
  - `commander`: CLI 参数解析
  - `got`: HTTP 请求（用于下载图片）

## 开发

```bash
# 开发模式（监听文件变化）
pnpm dev

# 编译
pnpm build

# 清理编译产物
pnpm clean
```

## 注意事项

1. **JPEG 不支持无损压缩**：如果指定 `--lossless` 且目标格式为 JPG/JPEG，会报错
2. **输出目录自动创建**：如果输出目录不存在，会自动创建
3. **保持比例**：使用 `--width` 或 `--height` 时，会保持原图比例
4. **批量处理容错**：批量压缩时，部分文件失败不会中断整个过程，会输出错误日志

## 错误处理

工具使用自定义错误类，提供清晰的错误信息：

- `VALIDATION_ERROR (400)`: 参数验证失败
- `NOT_FOUND (404)`: 文件/目录不存在
- `UNSUPPORTED_FORMAT (415)`: 不支持的输出格式
- `DOWNLOAD_FAILED (422)`: 下载失败
- `COMPRESS_FAILED (500)`: 压缩失败

## 许可证

MIT
