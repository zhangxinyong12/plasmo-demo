# Plasmo 消息传递完整指南

## 📨 消息系统架构

本项目使用 Plasmo 的消息传递系统实现组件间通信，包括：

- **Popup** → **Background**: 任务控制和状态同步
- **Popup** → **Content Script**: 实时进度反馈
- **Background** → **Content Script**: 全局通知

## 🔧 核心文件说明

### 1. Background 消息处理器 (`~background/messages/*.ts`)

每个消息类型对应一个独立的文件，**文件名即消息名称**。

### 2. 消息发送方 (`popup.tsx`, `options.tsx`)

使用 `sendToBackground` 发送消息。

### 3. 消息接收方 (`content.tsx`)

使用 `onMessage` 监听消息。

## 📖 使用示例

### 发送消息（从 Popup/Options）

```typescript
import { sendToBackground } from "@plasmohq/messaging"

// 发送抓取开始消息
await sendToBackground({
  name: "scraping-start"
})

// 发送进度更新
await sendToBackground({
  name: "scraping-progress",
  body: {
    progress: {
      isRunning: true,
      currentStep: "FETCHING_REPOS",
      progress: 50,
      total: 100,
      message: "正在获取项目列表..."
    }
  }
})

// 发送完成消息
await sendToBackground({
  name: "scraping-complete",
  body: { record }
})

// 发送错误消息
await sendToBackground({
  name: "scraping-error",
  body: { error: "网络连接失败" }
})
```

### 接收消息（在 Content Script 中）

```typescript
import { onMessage } from "@plasmohq/messaging"
import { useEffect } from "react"

function ContentScript() {
  useEffect(() => {
    // 监听抓取开始
    const unwatchStart = onMessage("scraping-start", () => {
      console.log('抓取任务开始')
      showProgressToast()
    })

    // 监听进度更新
    const unwatchProgress = onMessage("scraping-progress", (msg) => {
      const progress = msg.body?.progress
      updateProgressBar(progress.progress)
      updateStatusText(progress.message)
    })

    // 监听完成
    const unwatchComplete = onMessage("scraping-complete", (msg) => {
      const record = msg.body?.record
      showSuccessToast(`成功获取 ${record.totalCount} 个项目`)
    })

    // 监听错误
    const unwatchError = onMessage("scraping-error", (msg) => {
      const error = msg.body?.error
      showErrorToast(error)
    })

    // 清理监听器
    return () => {
      unwatchStart()
      unwatchProgress()
      unwatchComplete()
      unwatchError()
    }
  }, [])

  return <div>Content Script UI</div>
}
```

### Background 消息处理器

每个消息对应一个独立的处理器文件：

**`~background/messages/scraping-start.ts`**

```typescript
import type { PlasmoMessaging } from "@plasmohq/messaging"

const handler: PlasmoMessaging.MessageHandler = async (req, res) => {
  console.log("开始抓取热门项目...")
  // 处理逻辑
  return { success: true }
}

export default handler
```

**`~background/messages/scraping-progress.ts`**

```typescript
import type { PlasmoMessaging } from "@plasmohq/messaging"

const handler: PlasmoMessaging.MessageHandler = async (req, res) => {
  const { progress } = req.body
  console.log("抓取进度:", progress)
  return { success: true }
}

export default handler
```

**`~background/messages/scraping-complete.ts`**

```typescript
import type { PlasmoMessaging } from "@plasmohq/messaging"

const handler: PlasmoMessaging.MessageHandler = async (req, res) => {
  const { record } = req.body
  console.log("抓取完成:", record)
  return { success: true }
}

export default handler
```

**`~background/messages/scraping-error.ts`**

```typescript
import type { PlasmoMessaging } from "@plasmohq/messaging"

const handler: PlasmoMessaging.MessageHandler = async (req, res) => {
  const { error } = req.body
  console.error("抓取失败:", error)
  return { success: true }
}

export default handler
```

## 🎯 消息类型清单

| 消息名称            | 文件路径                                   | 方向                       | 用途         |
| ------------------- | ------------------------------------------ | -------------------------- | ------------ |
| `scraping-start`    | `background/messages/scraping-start.ts`    | Popup → Content/Background | 启动抓取任务 |
| `scraping-progress` | `background/messages/scraping-progress.ts` | Popup → Content            | 更新抓取进度 |
| `scraping-complete` | `background/messages/scraping-complete.ts` | Popup → Content            | 通知抓取完成 |
| `scraping-error`    | `background/messages/scraping-error.ts`    | Popup → Content            | 通知抓取失败 |

## ⚠️ 注意事项

1. **文件命名规则**: Background 消息处理器文件名必须与消息名称一致，使用 kebab-case 命名
2. **错误处理**: 每个消息发送都应包含 try-catch
3. **监听器清理**: 在 useEffect 返回函数中清理监听器
4. **消息体结构**: Plasmo 消息格式为 `{ name: string, body: any }`
5. **不需要封装**: 直接使用 Plasmo 提供的 `sendToBackground` 和 `onMessage` API，无需自定义封装

## 🔗 官方文档

- [Plasmo Messaging](https://docs.plasmo.com/features/messaging)
- [Cross-Context Communication](https://docs.plasmo.com/features/messaging#cross-context-communication)

## 📚 添加新消息类型

如需添加新的消息类型：

1. 在 `~background/messages/` 目录下创建新文件（文件名即消息名）
2. 实现消息处理器逻辑
3. 在发送方使用 `sendToBackground({ name: "your-message-name", body: {...} })`
4. 在接收方使用 `onMessage("your-message-name", (msg) => {...})`
