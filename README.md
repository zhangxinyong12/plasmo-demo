# GitHub 热门项目抓取插件

一个功能强大的浏览器扩展，帮助你一键抓取 GitHub 上最热门的开源项目。基于 Plasmo 框架开发，采用 **DOM 抓取技术**，支持实时进度显示和历史记录管理。

## 功能特性

### 1. 热门抓取
一键抓取 GitHub 热门项目前 10 名，基于 Star 数量排序，快速发现优质开源项目。

### 2. 深度详情
自动进入每个项目详情页，通过 DOM 选择器获取完整的项目信息：
- 项目名称和描述
- Star 数量
- 主要编程语言
- 项目主题标签（Topics）
- 作者信息和头像
- 项目链接
- 创建和更新时间

### 3. 实时反馈
页面右下角实时显示抓取进度和日志，让你随时了解抓取状态：
- 进度百分比显示
- 当前步骤说明
- 动态加载动画
- 完成和错误提示

### 4. 历史归档
在 Options 页面按日期查看所有抓取记录：
- 按日期筛选记录
- 搜索项目名称、描述或语言
- 展开查看完整项目列表
- 删除单条记录或清空所有记录
- 查看项目详情和统计信息

### 5. 智能防抖
任务进行中禁止重复点击，防止意外操作导致的重复抓取。

### 6. 自动化流程
- 自动跳转到 GitHub trending 页面
- 自动抓取项目列表
- 自动逐个打开项目详情页
- 自动保存抓取记录

## 技术栈

- **框架**: [Plasmo](https://docs.plasmo.com/) - 专业的浏览器扩展开发框架
- **UI**: React 18 + TypeScript
- **存储**: Plasmo Storage API
- **抓取技术**: DOM 选择器 + Chrome Tabs API
- **样式**: CSS3 (自定义主题系统)

## 项目结构

```
demo/
├── popup.tsx              # 弹窗页面 - 主要功能入口
├── options.tsx            # 选项页面 - 历史记录查看
├── content.tsx            # 内容脚本 - DOM 抓取 + 实时反馈
├── background/
│   └── background.ts      # 后台服务 - 抓取调度器
├── style.css              # 全局样式文件
├── types/
│   └── index.ts           # TypeScript 类型定义
├── services/
│   ├── githubDOMScraper.ts    # DOM 抓取服务
│   └── storageService.ts      # 存储服务封装
├── assets/
│   └── icon.png           # 扩展图标
└── package.json           # 项目配置
```

## 安装和使用

### 开发模式

1. 克隆项目并安装依赖：

```bash
cd demo
pnpm install
# 或
npm install
```

2. 启动开发服务器：

```bash
pnpm dev
# 或
npm run dev
```

3. 在浏览器中加载扩展：

   - Chrome/Edge: 打开 `chrome://extensions/` 或 `edge://extensions/`
   - 启用"开发者模式"
   - 点击"加载已解压的扩展程序"
   - 选择项目的 `build/chrome-mv3-dev` 目录

4. 使用扩展：

   - 点击浏览器工具栏中的扩展图标
   - 点击"开始抓取热门项目"按钮
   - 页面会自动跳转到 GitHub trending 页面
   - 等待自动抓取完成，右下角会显示实时进度
   - 查看最近抓取的项目列表
   - 点击"查看历史记录"进入 Options 页面查看所有记录

### 生产构建

```bash
pnpm build
# 或
npm run build
```

构建完成后，在 `build/chrome-mv3-prod` 目录中会生成生产版本的扩展。

### 打包扩展

```bash
pnpm package
# 或
npm run package
```

这会创建一个可发布的 zip 包。

## 核心功能说明

### 抓取流程

插件采用智能化的自动化抓取流程：

```
用户点击按钮
    ↓
Popup 跳转到 github.com/trending
    ↓
Background 监听页面加载完成
    ↓
Content Script 抓取热门列表（10个项目）
    ↓
Background 依次跳转到每个项目详情页
    ↓
Content Script 抓取项目详细信息
    ↓
重复直到所有项目抓取完成
    ↓
保存记录到 Storage
    ↓
显示完成通知
```

### Popup 页面

Popup 页面是扩展的主要入口，提供以下功能：

- **开始抓取**: 一键启动抓取任务，自动跳转到 GitHub trending
- **进度显示**: 实时显示抓取进度和当前步骤
- **最近记录**: 显示最近一次抓取的结果预览
- **历史记录**: 快速跳转到 Options 页面查看完整历史

### Content Script

Content Script 在 GitHub 页面注入，提供 DOM 抓取和实时反馈：

- **页面识别**: 自动判断当前是 trending 页面还是项目详情页
- **DOM 抓取**: 通过 CSS 选择器提取页面信息
- **进度反馈**: 在页面右下角显示浮窗提示
- **进度条**: 显示当前抓取进度百分比

### Background Service

后台服务作为抓取调度器，协调整个抓取流程：

- **消息中心**: 统一处理所有组件间的消息通信
- **页面跳转**: 控制标签页自动跳转
- **状态管理**: 维护抓取状态和进度
- **数据存储**: 保存抓取记录到 Storage

### Options 页面

Options 页面提供完整的历史记录管理：

- **日期筛选**: 按日期筛选抓取记录
- **搜索功能**: 搜索项目名称、描述或编程语言
- **记录展开**: 点击展开查看完整项目列表
- **删除操作**: 删除单条记录或清空所有记录
- **统计信息**: 显示总记录数和项目总数

## DOM 抓取技术

本插件使用 DOM 选择器技术抓取页面信息，相比 API 方案有以下优势：

### 优势

- ✅ **无 API 限制**: 不受 GitHub API 调用次数限制
- ✅ **真实数据**: 直接抓取页面显示的实际数据
- ✅ **稳定可靠**: 不依赖 API 接口变化
- ✅ **易于调试**: 可以直接看到抓取过程

### 抓取策略

#### Trending 页面抓取

选择器：`article.Box-row`

提取信息：
- 项目名称和链接：`h2 a`
- 项目排名：元素在列表中的位置

#### 项目详情页抓取

选择器：
- 项目描述：`[data-testid='repo-description'] p`
- Star 数量：`#repo-stars-button-star`
- 编程语言：`[data-testid='repo-language']`
- 项目标签：`a[data-topic='0']`
- 时间信息：`relative-time`

### 注意事项

⚠️ **页面结构变化**: GitHub 可能随时更新页面结构，导致选择器失效

⚠️ **网络稳定性**: 需要稳定的网络连接，页面加载失败会导致抓取中断

⚠️ **抓取速度**: 由于需要逐页跳转，完整抓取约需 30-60 秒

## 数据存储

扩展使用 Plasmo Storage API 存储数据：

- **抓取记录**: 按时间倒序存储，最多保留 50 条
- **抓取进度**: 实时同步当前抓取状态
- **最后抓取时间**: 记录最后一次抓取的时间戳

所有数据都存储在浏览器本地，不会上传到任何服务器。

## 版本信息

- **当前版本**: 0.0.1
- **Plasmo 版本**: 0.90.5
- **React 版本**: 18.2.0

## 开发说明

### 添加新功能

1. 在 `types/index.ts` 中添加类型定义
2. 在 `services/` 目录中创建服务模块
3. 在对应的页面组件中使用服务

### 选择器调试技巧

如果抓取失败，可能是 GitHub 更新了页面结构：

1. 打开 GitHub trending 或项目详情页
2. 按 F12 打开开发者工具
3. 使用 Elements 面板检查页面结构
4. 找到目标元素的 CSS 选择器
5. 在 `services/githubDOMScraper.ts` 中更新选择器

### 样式自定义

所有样式定义在 `style.css` 中，使用 CSS 变量定义主题颜色，可以根据需要自定义：

```css
:root {
  --primary-color: #5865F2;
  --success-color: #10B981;
  --error-color: #EF4444;
  /* ...更多变量 */
}
```

### 调试技巧

1. **Popup 页面**: 右键点击扩展图标 → 检查弹出内容
2. **Content Script**: 在 GitHub 页面打开开发者工具 → Console
3. **Background Service**: 扩展管理页面 → 点击"Service Worker"查看日志
4. **Options 页面**: 右键点击页面 → 检查

## 常见问题

**Q: 抓取失败怎么办？**

A: 可能是 GitHub 页面结构变化或网络问题。请检查网络连接，如果问题持续存在，可能需要更新 DOM 选择器。

**Q: 为什么抓取速度比较慢？**

A: 因为需要逐页跳转和等待页面加载，完整抓取 10 个项目大约需要 30-60 秒。这是 DOM 抓取方案的特点，但换来的是更稳定的数据来源。

**Q: 历史记录会占用多少空间？**

A: 每条记录约 5-10KB，默认最多保留 50 条，总计约 500KB。浏览器存储空间通常足够。

**Q: 数据会同步到其他设备吗？**

A: 不会。所有数据存储在本地浏览器中，不会上传或同步。如需备份，可以使用导出功能（待开发）。

**Q: 支持哪些浏览器？**

A: 支持 Chrome、Edge、Firefox、Safari 等主流浏览器（基于 Manifest V3）。

**Q: 可以同时抓取多个项目吗？**

A: 当前版本是单线程抓取，逐个处理项目。这样可以避免触发 GitHub 的反爬机制，也更容易处理错误。

## 贡献指南

欢迎提交 Issue 和 Pull Request！

## 许可证

MIT License

## 相关链接

- [Plasmo 官方文档](https://docs.plasmo.com/)
- [Plasmo GitHub](https://github.com/PlasmoHQ/plasmo)
- [GitHub Trending](https://github.com/trending)

---

Made with ❤️ using [Plasmo](https://docs.plasmo.com/)
