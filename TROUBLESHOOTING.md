# 故障排除指南

## 常见问题和解决方案

---

## 🔴 启动问题

### 问题 1: 点击 "Start Autopilot" 后没有反应

**可能原因**:
1. 不在 Twitter/X 页面上
2. 内容脚本未加载
3. 依赖模块加载失败

**诊断步骤**:

1. **检查当前页面**
   - 确保你在 `https://twitter.com` 或 `https://x.com` 页面上
   - 不支持的页面会显示错误提示

2. **检查控制台日志**
   ```
   按 F12 打开开发者工具 → Console 标签
   ```

   查找以下日志：
   - `[CS] Content Script Loaded` - 内容脚本已加载
   - `[CS] ✓ All dependencies loaded` - 依赖加载成功
   - `[CS] ★ Starting with mode: AUTO` - 开始运行

3. **检查扩展状态**
   - 右键点击扩展图标 → "检查弹出内容"
   - 查看是否有错误消息

**解决方案**:

✅ **刷新页面并重试**
```
1. 按 F5 刷新 Twitter/X 页面
2. 等待 3-5 秒让内容脚本加载
3. 再次点击 "Start Autopilot"
```

✅ **重新加载扩展**
```
1. 打开 chrome://extensions/
2. 找到 "X-Batch Ops & Auto-Pilot"
3. 点击刷新图标 🔄
4. 刷新 Twitter/X 页面
```

✅ **清除扩展数据**
```javascript
// 在控制台中执行
chrome.storage.local.clear().then(() => {
    console.log('Storage cleared');
    location.reload();
});
```

---

### 问题 2: 显示 "Dependencies not loaded" 错误

**症状**:
启动时显示错误消息："Dependencies not loaded. Please refresh the page."

**原因**:
内容脚本的模块加载超时（可能是页面加载太慢或脚本冲突）

**诊断**:
```
打开控制台，查找：
[CS] ⏳ Waiting for dependencies...
{
  domScanner: false,           // ← 应该都是 true
  interactionExecutor: false,
  SafetyController: false,
  FollowManager: false,
  UserFilter: false,
  Whitelist: false
}
```

**解决方案**:

✅ **检查 manifest.json 中的脚本顺序**
确保脚本按正确顺序加载：
```json
"js": [
    "src/core/MessageProtocol.js",
    "src/core/SafetyController.js",
    "src/core/Whitelist.js",
    "src/core/UserFilter.js",
    "src/core/FollowManager.js",
    "src/content/executor.js",
    "src/content/dom_scanner.js",
    "src/content/main.js"
]
```

✅ **禁用其他 Twitter 相关扩展**
```
1. 打开 chrome://extensions/
2. 暂时禁用其他可能冲突的扩展
3. 刷新页面重试
```

✅ **增加超时时间（如果网络慢）**
编辑 [src/content/main.js:58](src/content/main.js#L58):
```javascript
// 从 10000 增加到 20000
async function waitForDependencies(timeout = 20000) {
```

---

### 问题 3: 显示 "Connection Error"

**症状**:
Popup 显示红色的 "Connection Error"

**原因**:
无法与后台脚本通信

**解决方案**:

✅ **检查 Service Worker 状态**
```
1. 打开 chrome://extensions/
2. 找到扩展，点击 "Service Worker"
3. 查看是否有错误日志
```

✅ **重启 Chrome**
```
完全关闭 Chrome 并重新打开
```

---

## 🟡 运行时问题

### 问题 4: 操作执行很慢或卡住

**可能原因**:
1. 达到速率限制
2. Twitter 页面结构变化
3. DOM 选择器失效

**诊断**:

查看控制台中的日志：
```
✓ 正常日志：
[CS] Found 5 like candidates
[CS] Found 3 follow candidates
SafetyController: Waiting 4523ms...

⚠️ 异常日志：
[CS] Found 0 like candidates
[CS] Found 0 follow candidates
SafetyController: Daily limit reached
```

**解决方案**:

✅ **检查是否达到限制**
```
1. 打开设置页面（⚙️ 高级设置）
2. 查看 "今日统计"
3. 如果达到限制，等待明天或调整限制
```

✅ **检查页面类型**
```javascript
// 在控制台中执行
window.domScanner.getPageType()

// 应该返回: 'home', 'profile', 'following', 等
```

✅ **测试 DOM 选择器**
```javascript
// 在 Twitter 页面控制台中执行
document.querySelectorAll('[data-testid="tweet"]').length  // 应该 > 0
document.querySelectorAll('[data-testid="like"]').length   // 应该 > 0
```

---

### 问题 5: "Too many consecutive errors" 停止

**症状**:
扩展自动停止，控制台显示："Too many consecutive errors, stopping"

**原因**:
连续 3 次操作失败（可能被 Twitter 限制）

**解决方案**:

✅ **检查账号状态**
```
1. 手动尝试点赞/关注
2. 如果提示限制，等待一段时间
```

✅ **降低操作频率**
```
设置页面中：
- 增加 "最小延迟": 4000 → 6000 ms
- 增加 "最大延迟": 9000 → 12000 ms
- 降低 "每小时操作限制": 45 → 30
```

✅ **检查网络连接**
```
打开 Network 标签，查看是否有大量失败的请求
```

---

## 🟢 配置问题

### 问题 6: 设置无法保存

**症状**:
点击 "保存设置" 后刷新页面，配置恢复默认值

**解决方案**:

✅ **检查存储权限**
```
manifest.json 中应该有：
"permissions": ["storage"]
```

✅ **清除并重新保存**
```javascript
// 在控制台中执行
chrome.storage.local.get(null, (data) => {
    console.log('Current storage:', data);
});

// 清除
chrome.storage.local.clear();

// 重新设置
```

---

### 问题 7: 白名单不生效

**症状**:
添加到白名单的用户仍然被取消关注

**诊断**:
```javascript
// 在控制台中检查白名单
chrome.storage.local.get(['whitelist'], (result) => {
    console.log('Whitelist:', result.whitelist);
});
```

**解决方案**:

✅ **检查用户名格式**
```
正确: elonmusk
错误: @elonmusk, Elon Musk
```

✅ **重新添加**
```
1. 从白名单删除该用户
2. 确保输入的是纯用户名（不含 @）
3. 重新添加
```

---

## 🔧 高级调试

### 启用详细日志

编辑 [src/content/main.js](src/content/main.js)，在文件开头添加：
```javascript
const DEBUG = true;

function debugLog(...args) {
    if (DEBUG) {
        console.log('[DEBUG]', ...args);
    }
}
```

在关键位置添加日志：
```javascript
debugLog('Batch running:', batchRunning);
debugLog('Mode:', operationMode);
debugLog('FollowManager:', followManager);
```

---

### 查看扩展存储内容

```javascript
// 查看所有存储的数据
chrome.storage.local.get(null, (data) => {
    console.log('=== STORAGE DUMP ===');
    console.log(JSON.stringify(data, null, 2));
});

// 查看特定键
chrome.storage.local.get(['sessionStats', 'safetyControllerState'], (result) => {
    console.log('Stats:', result.sessionStats);
    console.log('Safety State:', result.safetyControllerState);
});
```

---

### 模拟操作（测试用）

```javascript
// 测试点赞功能
const likeCandidates = window.domScanner.findLikeCandidates();
console.log('Like candidates:', likeCandidates);

if (likeCandidates.length > 0) {
    const result = await window.interactionExecutor.safeClick(likeCandidates[0].element);
    console.log('Click result:', result);
}

// 测试关注功能
const followCandidates = window.domScanner.findFollowCandidates();
console.log('Follow candidates:', followCandidates);
```

---

### 重置到出厂设置

```javascript
// ⚠️ 警告：这会清除所有数据！
chrome.storage.local.clear().then(() => {
    console.log('✓ All data cleared');

    // 设置默认配置
    chrome.storage.local.set({
        settings: {
            minDelay: 4000,
            maxDelay: 9000,
            dailyLimit: 400,
            hourlyLimit: 45
        }
    }).then(() => {
        console.log('✓ Default settings restored');
        location.reload();
    });
});
```

---

## 📊 性能问题

### 问题 8: 扩展占用内存过高

**诊断**:
```
1. 按 Shift+Esc 打开 Chrome 任务管理器
2. 找到 "Extension: X-Batch Ops"
3. 查看内存使用
```

**正常内存使用**: 20-50 MB
**异常内存使用**: > 200 MB

**解决方案**:

✅ **清理日志数据**
```javascript
// IndexedDB 可能积累大量日志
indexedDB.deleteDatabase('XBatchOpsDB').then(() => {
    console.log('✓ Logs cleared');
});
```

✅ **限制运行时间**
```
不要让扩展连续运行超过 1 小时
定期停止并重启
```

---

## 🛡️ 安全问题

### 问题 9: 账号被 Twitter 限制

**症状**:
- 无法点赞/关注
- 显示 "You are rate limited"

**预防措施**:

✅ **使用保守的设置**
```
每日限制: 200-300（而非 400）
每小时限制: 25-35（而非 45）
最小延迟: 5000-7000 ms
```

✅ **避免长时间连续运行**
```
运行 30 分钟 → 休息 30 分钟
```

✅ **模拟人类行为**
```
- 不要只在凌晨运行
- 偶尔手动浏览内容
- 不要频繁切换模式
```

**如果已被限制**:
```
1. 立即停止扩展
2. 等待 24-48 小时
3. 降低操作频率
4. 逐步恢复正常使用
```

---

## 📞 获取帮助

### 收集诊断信息

在报告问题时，请提供：

```javascript
// 在控制台中执行这个脚本
console.log('=== DIAGNOSTIC INFO ===');
console.log('Chrome Version:', navigator.userAgent);
console.log('Extension Manifest:', chrome.runtime.getManifest());

chrome.storage.local.get(null, (data) => {
    // 移除敏感信息
    const sanitized = {...data};
    delete sanitized.whitelist; // 不要分享私人白名单

    console.log('Storage (sanitized):', JSON.stringify(sanitized, null, 2));
});

console.log('Current Page:', {
    url: location.href,
    pageType: window.domScanner?.getPageType()
});

console.log('Dependencies:', {
    domScanner: !!window.domScanner,
    interactionExecutor: !!window.interactionExecutor,
    SafetyController: typeof SafetyController !== 'undefined',
    FollowManager: typeof FollowManager !== 'undefined'
});
```

### 提交 Issue 模板

```markdown
## 问题描述
简要描述遇到的问题

## 重现步骤
1. 打开 Twitter 首页
2. 点击扩展图标
3. 选择 AUTO 模式
4. 点击 Start Autopilot
5. 观察到...

## 预期行为
应该...

## 实际行为
实际...

## 截图
如果可能，提供截图

## 诊断信息
粘贴上面脚本的输出

## 浏览器环境
- Chrome 版本:
- 操作系统:
- 扩展版本: 1.0.0
```

---

## ✅ 检查清单

使用此清单确保扩展正常工作：

- [ ] 扩展已启用（chrome://extensions/）
- [ ] 在 Twitter/X 页面上（不是 localhost 或其他网站）
- [ ] 控制台显示 `[CS] Content Script Loaded`
- [ ] 控制台显示 `[CS] ✓ All dependencies loaded`
- [ ] Popup 显示绿色连接指示器 🟢
- [ ] 设置页面可以正常打开
- [ ] 可以保存配置
- [ ] 可以添加/删除白名单用户
- [ ] 点击 Start 后能看到 `[CS] ★ Starting` 日志
- [ ] 可以看到操作统计数字增加

如果所有项都勾选，扩展应该正常工作！

---

**需要更多帮助？**

1. 查看 [BUGFIX_SUMMARY.md](BUGFIX_SUMMARY.md) 了解已修复的问题
2. 查看 [GitHub Issues](https://github.com/your-repo/issues)
3. 联系开发者

祝使用愉快！🎉
