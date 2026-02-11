# GitHub 热门项目抓取插件

一个功能强大的浏览器扩展，帮助你一键抓取 GitHub 上最热门的开源项目。基于 Plasmo 框架开发，支持实时进度显示和历史记录管理。

## 功能特性

### 1. 热门抓取
一键抓取 GitHub 热门项目前 10 名，基于 Star 数量排序，快速发现优质开源项目。

### 2. 深度详情
自动进入每个项目详情页，获取完整的项目信息：
- 项目名称和描述
- Star 数量
- 主要编程语言
- 项目主题标签（Topics）
- 作者信息和头像
- 项目链接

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

## 技术栈

- **框架**: [Plasmo](https://docs.plasmo.com/) - 专业的浏览器扩展开发框架
- **UI**: React 18 + TypeScript
- **存储**: Plasmo Storage API
- **API**: GitHub REST API
- **样式**: CSS3 (自定义主题系统)

## 项目结构

```
demo/
├── popup.tsx              # 弹窗页面 - 主要功能入口
├── options.tsx            # 选项页面 - 历史记录查看
├── content.tsx            # 内容脚本 - 实时反馈浮窗
├── style.css              # 全局样式文件
├── types/
│   └── index.ts           # TypeScript 类型定义
├── services/
│   ├── githubService.ts   # GitHub API 服务
│   └── storageService.ts  # 存储服务封装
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
   - 等待抓取完成，右下角会显示实时进度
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

### Popup 页面

Popup 页面是扩展的主要入口，提供以下功能：

- **开始抓取**: 一键启动 GitHub 热门项目抓取
- **进度显示**: 实时显示抓取进度和当前步骤
- **最近记录**: 显示最近一次抓取的结果预览
- **历史记录**: 快速跳转到 Options 页面查看完整历史

### Content Script

Content Script 在所有页面注入，提供实时反馈：

- 监听抓取进度消息
- 在页面右下角显示浮窗提示
- 显示进度条和当前状态
- 支持关闭单个提示

### Options 页面

Options 页面提供完整的历史记录管理：

- **日期筛选**: 按日期筛选抓取记录
- **搜索功能**: 搜索项目名称、描述或编程语言
- **记录展开**: 点击展开查看完整项目列表
- **删除操作**: 删除单条记录或清空所有记录
- **统计信息**: 显示总记录数和项目总数

## 数据存储

扩展使用 Plasmo Storage API 存储数据：

- **抓取记录**: 按时间倒序存储，最多保留 50 条
- **抓取进度**: 实时同步当前抓取状态
- **最后抓取时间**: 记录最后一次抓取的时间戳

所有数据都存储在浏览器本地，不会上传到任何服务器。

## API 限制

GitHub API 有以下限制：

- 未认证请求：每小时 60 次请求
- 认证请求：每小时 5000 次请求

如果需要频繁使用，建议在 GitHub 设置中生成 Personal Access Token，并在代码中配置。（当前版本使用公开 API，适合日常使用）

## 版本信息

- **当前版本**: 0.0.1
- **Plasmo 版本**: 0.90.5
- **React 版本**: 18.2.0

## 开发说明

### 添加新功能

1. 在 `types/index.ts` 中添加类型定义
2. 在 `services/` 目录中创建服务模块
3. 在对应的页面组件中使用服务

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

1. 打开浏览器扩展管理页面，查看扩展日志
2. Popup 页面：右键点击扩展图标 → 检查弹出内容
3. Content Script：在任意页面打开开发者工具 → Console
4. Options 页面：右键点击页面 → 检查

## 常见问题

**Q: 抓取失败怎么办？**

A: 可能是网络问题或 GitHub API 限流。请检查网络连接，稍后重试。如果频繁使用，建议配置 GitHub Token。

**Q: 历史记录会占用多少空间？**

A: 每条记录约 5-10KB，默认最多保留 50 条，总计约 500KB。浏览器存储空间通常足够。

**Q: 数据会同步到其他设备吗？**

A: 不会。所有数据存储在本地浏览器中，不会上传或同步。如需备份，可以使用导出功能（待开发）。

**Q: 支持哪些浏览器？**

A: 支持 Chrome、Edge、Firefox、Safari 等主流浏览器（基于 Manifest V3）。

## 贡献指南

欢迎提交 Issue 和 Pull Request！

## 许可证

MIT License

## 相关链接

- [Plasmo 官方文档](https://docs.plasmo.com/)
- [GitHub API 文档](https://docs.github.com/en/rest)
- [Plasmo GitHub](https://github.com/PlasmoHQ/plasmo)

---

Made with ❤️ using [Plasmo](https://docs.plasmo.com/)
