# X-Batch Ops & Auto-Pilot

🚀 专业的 Twitter/X 批量操作工具，具有安全限制和自动驾驶功能。

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![Manifest](https://img.shields.io/badge/manifest-v3-green.svg)
![Chrome](https://img.shields.io/badge/chrome-extension-orange.svg)

---

## 📋 目录

- [功能特性](#功能特性)
- [安装指南](#安装指南)
- [使用方法](#使用方法)
- [安全机制](#安全机制)
- [技术架构](#技术架构)
- [常见问题](#常见问题)
- [开发文档](#开发文档)
- [许可证](#许可证)

---

## ✨ 功能特性

### 🎯 核心功能

- **自动点赞** - 自动为时间线上的推文点赞
- **自动关注** - 自动关注推荐用户
- **批量操作** - 持续扫描并执行操作
- **实时统计** - 显示点赞、关注和错误数量
- **一键启停** - 简单的开始/停止控制

### 🛡️ 安全特性

- **速率限制** - 每次操作间隔 4-9 秒随机延迟
- **每小时限制** - 最多 45 次操作/小时
- **每日限制** - 最多 400 次操作/天
- **错误保护** - 连续 3 次错误后自动停止
- **人性化模拟** - 模拟真实用户的鼠标事件

### 🔧 技术特性

- **依赖验证** - 启动前检查所有模块加载完成
- **页面检测** - 等待 Twitter/X SPA 完全渲染
- **状态持久化** - 操作统计自动保存到本地
- **错误反馈** - 清晰的错误提示和用户反馈
- **异步处理** - 正确的消息传递和异步操作

---

## 📦 安装指南

### 方法 1: 开发者模式加载（推荐）

1. **下载扩展**
   ```bash
   git clone https://github.com/yourusername/TwitterBatchExt.git
   cd TwitterBatchExt
   ```

2. **打开 Chrome 扩展管理**
   - 访问 `chrome://extensions/`
   - 开启右上角的"开发者模式"

3. **加载扩展**
   - 点击"加载已解压的扩展程序"
   - 选择 `TwitterBatchExt` 文件夹
   - 确认扩展已加载成功

4. **验证安装**
   - 在扩展列表中找到 "X-Batch Ops & Auto-Pilot"
   - 确认没有红色错误提示
   - 扩展图标应该显示在浏览器工具栏

### 方法 2: 从发布包安装

1. 下载最新的 `.zip` 发布包
2. 解压到本地文件夹
3. 按照方法 1 的步骤 2-4 操作

---

## 🚀 使用方法

### 快速开始（2分钟）

#### 第 1 步: 访问 X.com
```
打开 https://x.com/home 或 https://twitter.com/home
确保已登录并能看到时间线推文
```

#### 第 2 步: 启动自动驾驶
```
1. 点击浏览器工具栏的扩展图标
2. 在弹出窗口中点击 "Start Autopilot"
3. 状态变为 "Running..." (绿色)
4. 统计数字开始增加
```

#### 第 3 步: 监控进度
```
- 实时查看 Likes 和 Follows 计数
- 连接指示器显示为 🟢
- 按钮变为 "Stop Autopilot" (红色)
```

#### 第 4 步: 停止操作
```
1. 点击 "Stop Autopilot" 按钮
2. 状态变为 "Paused"
3. 操作立即停止，统计数据保留
```

### 详细使用指南

#### 📊 界面说明

**Popup 界面元素**:
```
┌─────────────────────────────┐
│ X-Batch Ops            🟢   │  ← 连接状态指示器
├─────────────────────────────┤
│ STATUS                      │
│ Running...                  │  ← 当前状态
│                             │
│ LIKES        FOLLOWS        │
│   12            3           │  ← 操作统计
└─────────────────────────────┘
│   Stop Autopilot   │  ← 控制按钮
└─────────────────────────────┘
```

**状态说明**:
- `Ready` - 就绪，可以启动
- `Running...` - 正在运行中
- `Paused` - 已暂停
- `Error: ...` - 错误信息（红色）

**连接指示器**:
- 🟢 绿色 - 已连接并运行
- 🔴 红色 - 未连接或已停止

#### ⚙️ 操作优先级

扩展按以下优先级执行操作：
1. **点赞** - 优先处理未点赞的推文
2. **关注** - 当没有可点赞内容时关注用户
3. **滚动** - 当没有可操作内容时滚动加载更多

#### 🎯 适用页面

✅ **支持的页面**:
- 主页时间线: `https://x.com/home`
- 用户主页: `https://x.com/username`
- 搜索结果: `https://x.com/search?q=...`

❌ **不支持的页面**:
- 登录页面
- 设置页面
- 消息页面

---

## 🛡️ 安全机制

### 速率限制详解

#### 1. 操作间隔延迟
```javascript
最小延迟: 4000ms (4秒)
最大延迟: 9000ms (9秒)
平均延迟: 6500ms
抖动: ±250ms 随机变化
```

**为什么设置延迟?**
- 模拟真实用户行为
- 避免被 Twitter 检测为机器人
- 降低账号被限制的风险

#### 2. 每小时限制
```
最大操作数: 45 次/小时
检测窗口: 滚动 60 分钟
超限行为: 自动停止并提示
```

#### 3. 每日限制
```
最大操作数: 400 次/天
重置时间: 每天 00:00 (本地时间)
存储位置: Chrome Local Storage
```

#### 4. 错误保护
```
连续错误阈值: 3 次
错误后延迟: 10 秒
错误类型: 网络错误、DOM 错误、API 错误
```

### 人性化模拟

扩展模拟真实用户的点击行为：
```javascript
1. mouseover  - 鼠标悬停
2. mousedown  - 鼠标按下
3. mouseup    - 鼠标释放
4. click      - 点击事件
```

每个事件之间有 50-100ms 的随机延迟。

---

## 🏗️ 技术架构

### 项目结构

```
TwitterBatchExt/
├── manifest.json                 # 扩展配置文件
├── icons/                        # 图标资源
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
├── _locales/                     # 国际化语言包
│   └── en/
│       └── messages.json
├── src/
│   ├── background/               # 后台脚本
│   │   └── service_worker.js    # Service Worker (后台逻辑)
│   ├── content/                  # 内容脚本
│   │   ├── main.js              # 主控制器
│   │   ├── dom_scanner.js       # DOM 元素扫描器
│   │   └── executor.js          # 交互执行器
│   ├── core/                     # 核心模块
│   │   ├── SafetyController.js  # 安全控制器
│   │   └── StorageManager.js    # 存储管理器
│   ├── popup/                    # 弹出窗口
│   │   ├── index.html           # UI 界面
│   │   └── popup.js             # 控制逻辑
│   └── options/                  # 设置页面
│       ├── index.html
│       └── options.js
└── docs/                         # 文档目录
    ├── README.md                 # 本文件
    ├── FIX_SUMMARY.md           # 修复总结
    ├── QUICK_TEST.md            # 快速测试指南
    └── AUTOPILOT_DEBUG.md       # 调试指南
```

### 核心模块说明

#### 1. Service Worker (后台脚本)
**文件**: `src/background/service_worker.js`

**功能**:
- 管理扩展的全局状态
- 处理来自 Popup 的启动/停止命令
- 与 Content Script 通信
- 管理心跳定时器保持活跃

**关键方法**:
```javascript
startAutopilot()  // 启动自动驾驶
stopAutopilot()   // 停止自动驾驶
```

#### 2. Content Script (内容脚本)
**文件**: `src/content/main.js`

**功能**:
- 注入到 X.com 页面
- 执行批量操作主循环
- 处理来自后台的消息
- 管理操作状态

**关键方法**:
```javascript
startBatchOperation()    // 批量操作主循环
waitForDependencies()    // 依赖加载验证
waitForPageReady()       // 页面就绪检测
```

#### 3. DOM Scanner (DOM 扫描器)
**文件**: `src/content/dom_scanner.js`

**功能**:
- 扫描页面查找可操作元素
- 识别点赞按钮和关注按钮
- 过滤已操作的元素

**关键方法**:
```javascript
findLikeCandidates()    // 查找可点赞的推文
findFollowCandidates()  // 查找可关注的用户
```

#### 4. Interaction Executor (交互执行器)
**文件**: `src/content/executor.js`

**功能**:
- 模拟真实用户的点击行为
- 触发完整的鼠标事件序列
- 处理元素滚动和可见性

**关键方法**:
```javascript
safeClick(element)  // 安全点击元素
wait(ms)           // 等待指定时间
```

#### 5. Safety Controller (安全控制器)
**文件**: `src/core/SafetyController.js`

**功能**:
- 管理速率限制
- 计算随机延迟
- 记录操作历史
- 检查每日/每小时限制

**关键方法**:
```javascript
canProceed()      // 检查是否可以继续
recordAction()    // 记录一次操作
wait()           // 等待安全延迟
loadState()      // 加载状态
saveState()      // 保存状态
```

### 消息传递流程

```
Popup                Service Worker           Content Script
  │                         │                         │
  │  START_TASK            │                         │
  ├────────────────────────>│                         │
  │                         │  START_BATCH           │
  │                         ├────────────────────────>│
  │                         │                         │
  │                         │  {status: 'started'}   │
  │                         │<────────────────────────┤
  │  {success: true}        │                         │
  │<────────────────────────┤                         │
  │                         │                         │
  │                         │  CONTENT_EVENT         │
  │  CONTENT_EVENT          │  (STATS_UPDATE)        │
  │<─────────────────────────────────────────────────┤
  │  (stats update)         │                         │
  │                         │                         │
```

### 数据存储

使用 Chrome Storage API 存储数据：

```javascript
// 存储的数据结构
{
  "sessionStats": {          // 会话统计
    "liked": 12,
    "followed": 3,
    "errors": 0
  },
  "safetyControllerState": { // 安全控制器状态
    "dailyCount": 15,
    "lastActionTime": 1705012345678,
    "consecutiveErrors": 0,
    "actionTimestamps": [...]
  },
  "lastResetDate": "Sun Jan 12 2026"
}
```

---

## ❓ 常见问题

### 安装和加载问题

#### Q1: 扩展加载后显示错误怎么办？
**A**:
1. 检查是否使用最新版 Chrome（版本 >= 88）
2. 确认 `manifest.json` 文件格式正确
3. 检查所有文件路径是否存在
4. 查看控制台错误信息

#### Q2: 点击扩展图标没有反应？
**A**:
1. 检查 `src/popup/index.html` 是否存在
2. 在 `chrome://extensions/` 检查是否有错误
3. 尝试重新加载扩展

### 功能使用问题

#### Q3: 点击 "Start Autopilot" 后无反应？
**A**:
1. 确认当前页面是 `x.com` 或 `twitter.com`
2. 打开 F12 控制台查看错误信息
3. 检查是否看到 "Content Script Loaded" 日志
4. 参考 [FINAL_TEST_GUIDE.md](FINAL_TEST_GUIDE.md) 进行故障排查

#### Q4: 显示 "Dependencies not loaded" 错误？
**A**:
1. 刷新 X.com 页面
2. 重新加载扩展
3. 在控制台运行依赖检查：
   ```javascript
   console.log({
       domScanner: !!window.domScanner,
       interactionExecutor: !!window.interactionExecutor,
       SafetyController: typeof SafetyController !== 'undefined'
   });
   ```

#### Q5: 启动成功但没有执行任何操作？
**A**:
1. 确保在有推文的页面（如主页 Timeline）
2. 滚动页面加载一些内容
3. 检查是否有可操作的元素：
   ```javascript
   console.log('Like buttons:',
     document.querySelectorAll('[data-testid="like"]').length);
   ```

#### Q6: 操作一段时间后自动停止？
**A**:
这是正常的安全机制：
- 可能达到每小时限制（45次）
- 可能达到每日限制（400次）
- 可能连续错误超过 3 次
- 查看状态栏的错误提示

### 性能和安全问题

#### Q7: 会不会被 Twitter 封号？
**A**:
- 扩展已内置严格的速率限制
- 模拟真实用户行为
- 建议不要修改默认的安全参数
- 使用时保持适度，不要 24/7 运行

#### Q8: 如何修改速率限制参数？
**A**:
修改 `src/content/main.js` 中的配置：
```javascript
const safetyController = new SafetyController({
    minDelay: 4000,      // 最小延迟（毫秒）
    maxDelay: 9000,      // 最大延迟（毫秒）
    dailyLimit: 400,     // 每日限制
    hourlyLimit: 45      // 每小时限制
});
```
⚠️ **警告**: 降低限制可能增加被检测的风险！

#### Q9: 扩展会收集我的数据吗？
**A**:
- **不会**。所有数据仅存储在本地
- 不发送任何网络请求
- 不收集个人信息
- 源代码完全开放，可自行审查

### 技术问题

#### Q10: 控制台显示 CSP 错误？
**A**:
1. 确认 `manifest.json` 包含 CSP 配置
2. 重新加载扩展
3. 参考 [CRITICAL_FIX.md](CRITICAL_FIX.md)

#### Q11: Service Worker 显示 "Context invalidated"？
**A**:
1. 关闭所有开发者工具
2. 完全卸载扩展
3. 重新加载扩展
4. 重新打开 Service Worker Console

#### Q12: 如何查看详细的调试信息？
**A**:
1. 访问 X.com 页面
2. 按 F12 打开控制台
3. 运行以下诊断命令：
   ```javascript
   // 完整诊断（见 FINAL_TEST_GUIDE.md）
   ```

---

## 📚 开发文档

### 快速开始开发

#### 1. 克隆项目
```bash
git clone https://github.com/yourusername/TwitterBatchExt.git
cd TwitterBatchExt
```

#### 2. 修改代码
使用任何代码编辑器（推荐 VS Code）：
```bash
code .
```

#### 3. 测试修改
1. 在 `chrome://extensions/` 点击刷新
2. 访问 X.com 测试功能
3. 查看控制台日志

#### 4. 调试技巧
- **Service Worker 调试**: 点击 "Service Worker" 链接
- **Content Script 调试**: 页面 F12 → Console
- **Popup 调试**: 右键 Popup → "检查"

### 核心 API 参考

#### SafetyController API
```javascript
const controller = new SafetyController({
    minDelay: 4000,
    maxDelay: 9000,
    dailyLimit: 400,
    hourlyLimit: 45
});

await controller.loadState();           // 加载状态
const canGo = await controller.canProceed();  // 检查是否可以继续
await controller.recordAction();        // 记录操作
await controller.wait();                // 等待安全延迟
await controller.saveState();           // 保存状态
```

#### DOM Scanner API
```javascript
const scanner = new DOMScanner();

const likes = scanner.findLikeCandidates();
// 返回: [{ element: HTMLElement, tweetId: string }, ...]

const follows = scanner.findFollowCandidates();
// 返回: [{ element: HTMLElement, username: string }, ...]
```

#### Interaction Executor API
```javascript
const executor = new InteractionExecutor();

const success = await executor.safeClick(element);
// 返回: true/false
```

### 相关文档

| 文档 | 说明 |
|------|------|
| [FIX_SUMMARY.md](FIX_SUMMARY.md) | 所有修复的总结报告 |
| [QUICK_TEST.md](QUICK_TEST.md) | 快速测试指南 |
| [FINAL_TEST_GUIDE.md](FINAL_TEST_GUIDE.md) | 完整测试流程 |
| [AUTOPILOT_DEBUG.md](AUTOPILOT_DEBUG.md) | 技术深度分析 |
| [CRITICAL_FIX.md](CRITICAL_FIX.md) | 关键修复详解 |
| [README_FIX.md](README_FIX.md) | 停止功能修复记录 |

---

## 🔄 更新日志

### Version 1.0.0 (2026-01-12)

#### ✨ 新功能
- ✅ 自动点赞和关注功能
- ✅ 实时统计显示
- ✅ 一键启停控制
- ✅ 速率限制保护

#### 🔧 修复
- ✅ 依赖加载验证机制
- ✅ 页面就绪检测
- ✅ 异步消息处理优化
- ✅ 错误处理和用户反馈
- ✅ Content Security Policy 配置

#### 📝 文档
- ✅ 完整的 README
- ✅ 详细的测试指南
- ✅ 技术诊断文档
- ✅ 故障排除手册

---

## ⚠️ 免责声明

1. **使用风险**
   - 本扩展仅供学习和研究目的
   - 使用自动化工具可能违反 Twitter 服务条款
   - 过度使用可能导致账号被限制或封禁
   - 作者不对使用本扩展造成的任何后果负责

2. **合理使用建议**
   - 不要修改默认的安全参数
   - 不要 24/7 持续运行
   - 保持适度使用频率
   - 定期检查账号状态

3. **隐私声明**
   - 本扩展不收集任何个人数据
   - 不发送网络请求到第三方服务器
   - 所有数据仅存储在本地浏览器

---

## 📄 许可证

MIT License

Copyright (c) 2026

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

---

## 🤝 贡献

欢迎贡献代码、报告问题或提出建议！

### 如何贡献

1. Fork 本项目
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 Pull Request

### 报告问题

提交 Issue 时请包含：
- Chrome 版本
- 扩展版本
- 详细的错误描述
- 控制台截图
- 复现步骤

---

## 📧 联系方式

- **GitHub Issues**: [提交问题](https://github.com/yourusername/TwitterBatchExt/issues)
- **Email**: your.email@example.com
- **Twitter**: [@yourusername](https://twitter.com/yourusername)

---

## 🙏 致谢

感谢以下项目和资源：
- Chrome Extension API 文档
- Twitter/X 前端工程
- 开源社区的支持

---

**⭐ 如果这个项目对您有帮助，请给个 Star！**

**最后更新**: 2026-01-12
**版本**: 1.0.0
**状态**: ✅ 稳定版
