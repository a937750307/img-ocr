# OCR图片识别

基于 PaddleOCR.js (PP-OCRv6) + ONNX Runtime Web 的纯浏览器端 OCR 文字识别工具。所有推理在浏览器本地完成，图片数据不离开设备，无需后端服务。

## 功能特性

- **本地推理**：所有计算在浏览器中通过 WASM 完成，图片不上传服务器
- **拖拽上传**：支持拖放图片到页面上传，也支持点击选择文件
- **多格式支持**：支持 JPG、PNG、WebP、BMP、TIFF、GIF 格式
- **结果处理**：识别结果支持复制到剪贴板和下载为 `.txt` 文本文件
- **模型缓存**：首次加载后模型缓存到浏览器本地，后续使用无需重新下载
- **快捷键支持**：`Enter` 重试识别，`Escape` 取消处理

## 技术栈

| 组件 | 技术 | 版本 |
|------|------|------|
| OCR 引擎 | PaddleOCR.js (PP-OCRv6) | 0.4.2 |
| 推理运行时 | ONNX Runtime Web (WASM) | 1.22.0 |
| 图像处理 | OpenCV.js | 4.10.0 |
| 多边形裁剪 | ClipperLib | 6.4.2 |
| YAML 解析 | js-yaml | 4.1.0 |

## 项目结构

```
img-ocr/
├── index.html          # 入口页面
├── app.js              # 核心业务逻辑
├── style.css           # 样式表
├── opencv-entry.js     # OpenCV.js ESM 桥接
└── clipper-entry.js    # ClipperLib ESM 桥接
```


## 使用说明

1. 打开页面后，等待模型自动加载完成（首次加载需要下载模型文件，约 15-30MB）
2. 将图片拖入上传区域，或点击选择图片文件
3. 页面自动开始 OCR 识别，显示进度
4. 识别完成后，文字结果显示在下方
5. 点击「复制」按钮将文字复制到剪贴板
6. 点击「下载」按钮将文字保存为 `.txt` 文件

## 运行要求

- 现代浏览器（Chrome、Edge、Firefox、Safari）
- 浏览器需支持 WebAssembly (WASM)
- 首次使用需要联网下载 OCR 模型文件

## 截图

![截图](screenshot.png)