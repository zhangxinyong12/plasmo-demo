# GitHub 热门项目抓取插件 - 架构设计文档

## 📐 整体架构

本插件采用 **事件驱动 + 单例调度器** 的架构模式，通过集中式 Background Service 协调各个组件之间的交互。

### 架构图

```
┌─────────────────────────────────────────────────────────────┐
│                         用户界面层                            │
├─────────────────┬─────────────────┬─────────────────────────┤
│  Popup (popup)  │ Options (options) │ Content Script (content) │
│                 │                 │                         │
│ - 一键启动按钮   │ - 历史记录列表   │ - DOM 抓取逻辑           │
│ - 防抖机制       │ - 日期筛选       │ - 进度提示组件           │
│ - 页面跳转       │ - 搜索过滤       │ - 错误提示组件           │
└────────┬────────┴────────┬────────┴──────────┬──────────────┘
         │                │                   │
         │ chrome.runtime.sendMessage         │
         │                │                   │
         └────────────────┼───────────────────┘
                          ▼
         ┌────────────────────────────────────────────────┐
         │         Background Service (background.ts)      │
         │                    (单例模式)                   │
         ├────────────────────────────────────────────────┤
         │  - 消息路由中心                                 │
         │  - 抓取工作流调度器                             │
         │  - 页面导航控制                                 │
         │  - 状态管理器                                   │
         │  - 存储管理器                                   │
         └────────────────────────────────────────────────┘
                          │
         ┌────────────────┼────────────────┐
         │                │                 │
         ▼                ▼                 ▼
    ┌─────────┐    ┌─────────────┐   ┌──────────────┐
    │Storage  │    │Tabs API     │   │DOM Scraper   │
    │Wrapper  │    │             │   │(单例)        │
    └─────────┘    └─────────────┘   └──────────────┘
```

## 🏗️ 核心组件设计

### 1. Background Service（后台服务）

**职责**: 集中式调度器和消息路由中心

**核心功能**:
- 监听所有组件的消息（`chrome.runtime.onMessage`）
- 监听页面更新事件（`chrome.tabs.onUpdated`）
- 协调 DOM 抓取工作流
- 管理抓取状态（运行中/已停止/错误）
- 维护全局配置和进度信息

**设计模式**: 单例模式

**关键方法**:
```typescript
class BackgroundService {
  // 消息路由
  private async handleMessage(request: any, sender: any)

  // 页面更新处理
  private async handleTabUpdate(tabId: number, url: string)

  // 抓取工作流
  private async startScraping()
  private async fetchTrendingRepos()
  private async fetchRepoDetails()

  // 状态管理
  private getScrapingState()
  private setScrapingState(state: ScrapingState)

  // 存储管理
  private async saveRecord(record: ScrapingRecord)
  private async getRecords(filters?: RecordFilters)
}
```

### 2. GitHub DOM Scraper（DOM 抓取服务）

**职责**: 单例 DOM 抓取服务，提供从 GitHub 页面提取数据的能力

**核心功能**:
- 从 GitHub Trending 页面提取热门项目列表
- 从项目详情页提取完整项目信息
- 使用 CSS 选择器定位 DOM 元素
- 数据清洗和规范化

**设计模式**: 单例模式

**关键方法**:
```typescript
class GitHubDOMScraper {
  // 获取单例实例
  static getInstance(): GitHubDOMScraper

  // 抓取热门项目列表
  async fetchTrendingRepos(): Promise<TrendingRepo[]>

  // 抓取项目详情
  async fetchRepoDetails(url: string): Promise<RepoDetails>

  // DOM 元素选择器
  private selectTrendingRepoElements()
  private selectRepoDetailElements()
}
```

### 3. Content Script（内容脚本）

**职责**: 在 GitHub 页面上下文中执行 DOM 操作和用户交互

**核心功能**:
- 监听 Background 发送的抓取指令
- 执行 DOM 抓取操作
- 显示右下角进度提示
- 显示成功/错误通知
- 返回抓取结果给 Background

**关键组件**:
```typescript
// 进度提示组件
<ProgressToast
  current={progress.current}
  total={progress.total}
  message={progress.message}
/>

// 错误提示组件
<ErrorToast
  error={error}
  onRetry={handleRetry}
/>
```

### 4. Popup（弹出窗口）

**职责**: 用户交互入口，提供一键启动功能

**核心功能**:
- 显示插件主界面
- 启动抓取任务（带防抖机制）
- 跳转到 GitHub Trending 页面
- 显示当前状态

**防抖实现**:
```typescript
const handleStartScraping = async () => {
  if (isScraping) {
    showWarning("抓取任务正在进行中...")
    return
  }

  if (isDebouncing) {
    return
  }

  isDebouncing = true
  setTimeout(() => {
    isDebouncing = false
  }, DEBOUNCE_DELAY)

  await chrome.runtime.sendMessage({ type: "SCRAPING_START" })
  chrome.tabs.create({ url: "https://github.com/trending" })
}
```

### 5. Options（选项页面）

**职责**: 历史记录管理界面

**核心功能**:
- 显示所有抓取记录
- 按日期筛选记录
- 搜索项目名称/描述
- 删除指定记录
- 导出记录（预留功能）

## 🔄 数据流向

### 抓取工作流

```
1. 用户点击 Popup 中的"开始抓取"按钮
   ↓
2. Popup 发送 SCRAPPING_START 消息到 Background
   ↓
3. Background 接收消息，初始化抓取状态
   ↓
4. Background 打开 GitHub Trending 页面
   ↓
5. Background 监听到页面加载完成（onUpdated）
   ↓
6. Background 发送 FETCH_TRENDING_REPOS 消息到 Content
   ↓
7. Content 接收消息，调用 GitHubDOMScraper 抓取热门列表
   ↓
8. Content 发送 TRENDING_REPOS_FETCHED 消息到 Background
   ↓
9. Background 接收列表，记录第一个项目 URL
   ↓
10. Background 跳转到第一个项目详情页
   ↓
11. Background 监听到页面加载完成
   ↓
12. Background 发送 FETCH_REPO_DETAILS 消息到 Content
   ↓
13. Content 调用 GitHubDOMScraper 抓取项目详情
   ↓
14. Content 发送 REPO_DETAILS_FETCHED 消息到 Background
   ↓
15. Background 保存详情，继续下一个项目
   ↓
16. 重复步骤 10-15 直到所有项目处理完成
   ↓
17. Background 保存完整记录到 Storage
   ↓
18. Background 发送 SHOW_SUCCESS 消息到 Content
   ↓
19. Content 显示成功提示
```

### 数据查询流

```
1. 用户打开 Options 页面
   ↓
2. Options 发送 GET_RECORDS 消息到 Background
   ↓
3. Background 从 Storage 读取记录
   ↓
4. Background 返回记录列表给 Options
   ↓
5. Options 渲染记录列表
```

## 💾 数据模型

### ScrapingRecord（抓取记录）

```typescript
interface ScrapingRecord {
  id: string                    // 记录唯一 ID
  timestamp: number              // 抓取时间戳
  date: string                   // 格式化日期字符串
  totalCount: number             // 总项目数
  repos: RepoDetails[]           // 项目详情列表
}
```

### TrendingRepo（热门项目列表项）

```typescript
interface TrendingRepo {
  name: string                   // 项目名称（如：facebook/react）
  fullName: string               // 完整名称
  url: string                    // 项目 URL
  description: string           // 简短描述
  language: string               // 主要编程语言
  stars: string                  // 星标数（如：10.5k）
  forks: string                  // 分支数
}
```

### RepoDetails（项目详情）

```typescript
interface RepoDetails {
  name: string                   // 项目名称
  fullName: string               // 完整名称
  owner: string                  // 所有者
  description: string           // 完整描述
  language: string               // 主要编程语言
  stars: number                  // 星标数（数值）
  forks: number                  // 分支数（数值）
  watchers: number               // 关注者数
  openIssues: number             // 开启的 Issue 数
  url: string                    // 项目 URL
  homepage?: string              // 主页 URL
  license?: string               // 许可证
  createdAt: string              // 创建时间
  updatedAt: string              // 更新时间
  topics: string[]               // 主题标签
  contributors: Contributor[]    // 贡献者列表
  latestRelease?: Release        // 最新发布信息
}
```

### ScrapingState（抓取状态）

```typescript
interface ScrapingState {
  isRunning: boolean             // 是否正在运行
  currentStep: ScrapingStep      // 当前步骤
  progress: number               // 进度百分比
  total: number                  // 总项目数
  current: number                // 当前处理的项目索引
  message: string                // 当前状态消息
  error?: string                 // 错误信息
}

enum ScrapingStep {
  IDLE = "IDLE",                 // 空闲
  NAVIGATING = "NAVIGATING",     // 导航中
  FETCHING_REPOS = "FETCHING_REPOS",   // 抓取列表
  FETCHING_DETAILS = "FETCHING_DETAILS", // 抓取详情
  COMPLETED = "COMPLETED",       // 已完成
  ERROR = "ERROR"                // 错误
}
```

## 🎯 关键设计决策

### 1. 为什么选择 DOM 抓取而不是 GitHub API？

**优势**:
- ✅ **无 API 限制**: 不受 GitHub API 调用次数限制
- ✅ **真实数据**: 直接抓取页面显示的实际数据
- ✅ **稳定可靠**: 不依赖 API 接口变化
- ✅ **易于调试**: 可以直接看到抓取过程

**劣势**:
- ⚠️ 页面结构变化需要更新选择器
- ⚠️ 抓取速度受页面加载速度影响

**缓解措施**:
- 使用稳定的 CSS 选择器（data-testid 属性）
- 添加页面加载等待逻辑
- 实现健壮的错误处理

### 2. 为什么使用集中式 Background Service？

**优势**:
- ✅ **状态集中管理**: 避免状态分散在不同组件
- ✅ **消息路由统一**: 便于调试和维护
- ✅ **工作流协调**: 集中控制复杂的抓取流程
- ✅ **单一职责**: Background 只负责协调，具体逻辑在专门的服务中

**替代方案**:
- Plasmo 独立消息处理器（已被废弃）
- 分布式状态管理（增加复杂度）

### 3. 为什么使用单例模式？

**优势**:
- ✅ **状态一致性**: 确保全局只有一个实例
- ✅ **资源优化**: 避免重复创建对象
- ✅ **访问便捷**: 提供全局访问点

**应用场景**:
- Background Service（只有一个后台脚本）
- GitHubDOMScraper（DOM 抓取服务）

### 4. 为什么使用 Chrome Runtime API 而不是 Plasmo Messaging？

**原因**:
- Content Script 中使用 `@plasmohq/messaging` 的 `onMessage` 存在导入问题
- Chrome Runtime API 更稳定，与浏览器原生兼容性更好
- 集中式 Background Service 不需要 Plasmo 的消息处理器机制

### 5. 防抖机制的实现

**目的**: 防止用户重复点击按钮

**实现**:
```typescript
const DEBOUNCE_DELAY = 2000  // 2秒
let isDebouncing = false

const handleStartScraping = async () => {
  if (isDebouncing) return

  isDebouncing = true
  setTimeout(() => {
    isDebouncing = false
  }, DEBOUNCE_DELAY)

  // 执行启动逻辑
}
```

## 🔒 安全性考虑

1. **Content Security Policy (CSP)**: 使用 Plasmo 框架自动处理
2. **权限最小化**: 只请求必要的权限（`tabs`, `storage`）
3. **数据隐私**: 所有数据存储在本地，不上传到外部服务器
4. **跨域限制**: 通过 Background Service 绕过 Content Script 的跨域限制

## 🚀 性能优化

1. **并发控制**: 依次抓取项目详情，避免过快请求
2. **页面缓存**: 利用浏览器缓存机制
3. **懒加载**: Options 页面的记录列表实现虚拟滚动（预留）
4. **状态缓存**: 使用 Plasmo Storage API 缓存状态

## 🧪 测试策略

1. **单元测试**: 测试 GitHubDOMScraper 的选择器逻辑
2. **集成测试**: 测试 Background Service 的消息处理
3. **E2E 测试**: 测试完整的抓取工作流
4. **手动测试**: 在真实 GitHub 环境中验证

## 📚 相关文档

- [README.md](./README.md) - 项目介绍和使用说明
- [MESSAGING_GUIDE.md](./MESSAGING_GUIDE.md) - 消息传递使用指南
- [Plasmo 官方文档](https://docs.plasmo.com/)
- [Chrome Extension API](https://developer.chrome.com/docs/extensions/)
