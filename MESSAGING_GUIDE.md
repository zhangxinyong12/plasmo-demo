# Plasmo 消息传递完整指南

## 📨 消息系统架构

本项目使用集中式 Background Service + Chrome Runtime API 实现组件间通信，包括：

- **Popup** → **Background**: 任务控制和状态同步
- **Background** → **Content Script**: DOM 抓取指令和进度反馈
- **Content Script** → **Background**: 抓取结果返回
- **Background** → **Options**: 数据同步

## 🔧 核心文件说明

### 1. Background Service (`~background/background.ts`)

集中式消息处理中心，负责：

- 监听所有来自 Popup、Content Script、Options 的消息
- 协调 DOM 抓取工作流
- 管理页面导航和抓取进度
- 维护全局抓取状态

### 2. 消息发送方 (`popup.tsx`, `options.tsx`)

使用 `chrome.runtime.sendMessage` 发送消息。

### 3. 消息接收方 (`content.tsx`)

使用 `chrome.runtime.onMessage` 监听消息。

## 📖 使用示例

### 发送消息（从 Popup/Options）

```typescript
// 发送抓取开始消息
await chrome.runtime.sendMessage({
  type: "SCRAPING_START"
})

// 发送获取记录列表消息
const response = await chrome.runtime.sendMessage({
  type: "GET_RECORDS"
})
console.log(response.records)

// 发送删除记录消息
await chrome.runtime.sendMessage({
  type: "DELETE_RECORD",
  data: { recordId: "xxx" }
})
```

### 接收消息（在 Content Script 中）

```typescript
import { useEffect } from "react"
import * as Plasmo from "@plasmohq/messaging"

function ContentScript() {
  useEffect(() => {
    // 创建消息监听器
    const messageListener = (request, sender, sendResponse) => {
      switch (request.type) {
        case "FETCH_TRENDING_REPOS":
          handleFetchTrendingRepos().then(sendResponse)
          return true // 异步响应

        case "FETCH_REPO_DETAILS":
          handleFetchRepoDetails(request.data.url).then(sendResponse)
          return true

        case "SHOW_PROGRESS":
          showProgressToast(request.data.progress)
          break

        case "SHOW_ERROR":
          showErrorToast(request.data.error)
          break
      }
    }

    chrome.runtime.onMessage.addListener(messageListener)

    // 清理监听器
    return () => {
      chrome.runtime.onMessage.removeListener(messageListener)
    }
  }, [])

  return <div>Content Script UI</div>
}
```

### Background Service 消息处理

**`~background/background.ts`**

```typescript
class BackgroundService {
  private async handleMessage(request: any, sender: any) {
    const { type, data } = request

    switch (type) {
      case "SCRAPING_START":
        return await this.startScraping()

      case "GET_RECORDS":
        return await this.getRecords()

      case "DELETE_RECORD":
        return await this.deleteRecord(data.recordId)

      case "GET_STATUS":
        return await this.getStatus()

      case "TRENDING_REPOS_FETCHED":
        return await this.handleTrendingReposFetched(data.repos)

      case "REPO_DETAILS_FETCHED":
        return await this.handleRepoDetailsFetched(data.details)

      default:
        console.warn("未知消息类型:", type)
        return { success: false, error: "未知消息类型" }
    }
  }
}
```

## 🎯 消息类型清单

| 消息名称                 | 方向                       | 用途                      |
| ------------------------ | -------------------------- | ------------------------- |
| `SCRAPING_START`         | Popup → Background         | 启动抓取任务              |
| `GET_STATUS`             | Popup/Options → Background | 获取当前抓取状态          |
| `GET_RECORDS`            | Options → Background       | 获取历史记录列表          |
| `DELETE_RECORD`          | Options → Background       | 删除指定记录              |
| `FETCH_TRENDING_REPOS`   | Background → Content       | 指令 Content 抓取热门列表 |
| `FETCH_REPO_DETAILS`     | Background → Content       | 指令 Content 抓取项目详情 |
| `SHOW_PROGRESS`          | Background → Content       | 显示进度提示              |
| `SHOW_ERROR`             | Background → Content       | 显示错误提示              |
| `TRENDING_REPOS_FETCHED` | Content → Background       | 返回热门列表抓取结果      |
| `REPO_DETAILS_FETCHED`   | Content → Background       | 返回项目详情抓取结果      |

## 🔄 完整抓取流程消息序列

```
1. Popup 发送 SCRAPPING_START
   ↓
2. Background 接收，跳转到 GitHub Trending 页面
   ↓
3. 页面加载完成，Background 发送 FETCH_TRENDING_REPOS
   ↓
4. Content 抓取热门列表，返回 TRENDING_REPOS_FETCHED
   ↓
5. Background 收到列表，依次跳转到项目详情页
   ↓
6. 每个详情页加载完成，Background 发送 FETCH_REPO_DETAILS
   ↓
7. Content 抓取详情，返回 REPO_DETAILS_FETCHED
   ↓
8. 重复步骤 6-7 直到所有项目抓取完成
   ↓
9. Background 保存记录，发送 SHOW_SUCCESS 到 Content
```

## ⚠️ 注意事项

1. **消息类型常量**: 使用大写蛇形命名（UPPER_SNAKE_CASE）
2. **异步响应**: 如果消息处理器是异步的，必须返回 `true` 并稍后调用 `sendResponse`
3. **监听器清理**: Content Script 必须在 `useEffect` 清理函数中移除监听器
4. **错误处理**: 每个消息发送都应包含 try-catch
5. **状态管理**: Background Service 使用单例模式维护全局抓取状态

## 🔗 官方文档

- [Chrome Runtime Messaging](https://developer.chrome.com/docs/extensions/reference/runtime/#event-onMessage)
- [Plasmo Messaging](https://docs.plasmo.com/features/messaging)

## 📚 添加新消息类型

如需添加新的消息类型：

1. 在 `~background/background.ts` 的 `handleMessage` 方法中添加新的 case
2. 实现对应的处理逻辑
3. 在发送方使用 `chrome.runtime.sendMessage({ type: "YOUR_MESSAGE_TYPE", data: {...} })`
4. 在接收方添加对应的消息监听逻辑

### 示例：添加新的消息类型

**1. Background Service 中添加处理器**

```typescript
case "YOUR_MESSAGE_TYPE":
  return await this.handleYourMessageType(data)
```

**2. 实现处理方法**

```typescript
private async handleYourMessageType(data: any) {
  try {
    // 处理逻辑
    const result = await doSomething(data)
    return { success: true, data: result }
  } catch (error) {
    console.error("处理失败:", error)
    return { success: false, error: error.message }
  }
}
```

**3. 在需要的地方发送消息**

```typescript
const response = await chrome.runtime.sendMessage({
  type: "YOUR_MESSAGE_TYPE",
  data: {
    /* 你的数据 */
  }
})
```
