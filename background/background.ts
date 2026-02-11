import { Storage } from "@plasmohq/storage"

import { storageService } from "~services/storageService"
import type { GitHubRepo, ScrapingProgress, ScrapingRecord } from "~types"

interface ScrapingState {
  repos: GitHubRepo[]
  currentRepoIndex: number
  repoList: Array<{ fullName: string; url: string; rank: number }>
  isRunning: boolean
  targetTabId?: number
}

const storage = new Storage()

class ScrapingScheduler {
  private static instance: ScrapingScheduler
  private currentState: ScrapingState | null = null
  private currentTabId: number | null = null

  private constructor() {
    this.initializeMessageListeners()
  }

  public static getInstance(): ScrapingScheduler {
    if (!ScrapingScheduler.instance) {
      ScrapingScheduler.instance = new ScrapingScheduler()
    }
    return ScrapingScheduler.instance
  }

  private initializeMessageListeners() {
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      this.handleMessage(request, sender).then(sendResponse)
      return true
    })

    chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
      if (changeInfo.status === "complete" && tab.url && tab.url.includes("github.com")) {
        this.handleTabUpdate(tabId, tab.url)
      }
    })
  }

  private async handleMessage(request: any, sender: chrome.runtime.MessageSender) {
    try {
      switch (request.name) {
        case "scraping-start":
          return await this.handleStartScraping(request.body)

        case "trending-scraping-complete":
          return await this.handleTrendingScrapingComplete(request.body)

        case "navigate-to-repo":
          return await this.handleNavigateToRepo(request.body)

        case "repo-detail-complete":
          return await this.handleRepoDetailComplete(request.body)

        case "all-scraping-complete":
          return await this.handleAllScrapingComplete(request.body)

        case "scraping-progress":
        case "repo-detail-progress":
          return await this.handleProgressUpdate(request.body)

        case "scraping-error":
          return await this.handleScrapingError(request.body)
      }
    } catch (error) {
      console.error("处理消息时出错:", error)
      return { success: false, error: error instanceof Error ? error.message : "未知错误" }
    }
  }

  private async handleStartScraping(body: any) {
    const { tabId } = body
    this.currentTabId = tabId

    await this.updateProgress({
      isRunning: true,
      currentStep: "WAITING_FOR_PAGE_LOAD",
      progress: 5,
      total: 10,
      message: "等待页面加载完成..."
    })

    return { success: true }
  }

  private async handleTabUpdate(tabId: number, url: string) {
    if (this.currentTabId !== tabId) {
      return
    }

    if (url.includes("github.com/trending")) {
      await this.delay(2000)
      await this.sendToTab(tabId, {
        name: "start-trending-scraping"
      })
    } else if (/^https:\/\/github\.com\/[^\/]+\/[^\/]+$/.test(url) && !url.includes("/issues")) {
      await this.delay(2000)
      await this.sendToTab(tabId, {
        name: "start-repo-detail-scraping"
      })
    }
  }

  private async handleTrendingScrapingComplete(body: any) {
    const { state } = body
    this.currentState = state

    await this.updateProgress({
      isRunning: true,
      currentStep: "TRENDING_PAGE_COMPLETE",
      progress: 75,
      total: state.repoList.length,
      message: `已找到 ${state.repoList.length} 个项目，开始抓取详情...`
    })

    return { success: true }
  }

  private async handleNavigateToRepo(body: any) {
    const { url, index } = body

    if (!this.currentTabId) {
      throw new Error("未找到目标页签")
    }

    await chrome.tabs.update(this.currentTabId, { url })

    await this.updateProgress({
      isRunning: true,
      currentStep: "NAVIGATING_TO_REPO",
      progress: Math.floor(75 + (index / 10) * 5),
      total: 10,
      message: `正在跳转到项目 ${index + 1} 的详情页...`
    })

    return { success: true }
  }

  private async handleRepoDetailComplete(body: any) {
    const { repo, state } = body
    this.currentState = state

    await this.updateProgress({
      isRunning: true,
      currentStep: "REPO_DETAIL_COMPLETE",
      progress: Math.floor(75 + (state.currentRepoIndex / state.repoList.length) * 20),
      total: state.repoList.length,
      message: `已抓取 ${state.currentRepoIndex}/${state.repoList.length} 个项目详情...`
    })

    return { success: true }
  }

  private async handleAllScrapingComplete(body: any) {
    const { record } = body

    await storageService.addRecord(record)
    await storageService.resetProgress()

    await this.updateProgress({
      isRunning: false,
      currentStep: "SCRAPING_COMPLETE",
      progress: 100,
      total: record.totalCount,
      message: "抓取完成！"
    })

    await this.sendToAllTabs({
      name: "scraping-complete",
      body: { record }
    })

    this.currentState = null
    this.currentTabId = null

    return { success: true }
  }

  private async handleProgressUpdate(body: any) {
    const { progress } = body
    await this.updateProgress(progress)

    await this.sendToAllTabs({
      name: "scraping-progress",
      body: { progress }
    })

    return { success: true }
  }

  private async handleScrapingError(body: any) {
    const { error } = body

    await storageService.setCurrentProgress({
      isRunning: false,
      currentStep: "SCRAPING_ERROR",
      progress: 0,
      total: 10,
      message: error
    })

    await this.sendToAllTabs({
      name: "scraping-error",
      body: { error }
    })

    this.currentState = null
    this.currentTabId = null

    return { success: true }
  }

  private async sendToTab(tabId: number, message: any) {
    try {
      await chrome.tabs.sendMessage(tabId, message)
    } catch (error) {
      console.error(`发送消息到页签 ${tabId} 失败:`, error)
    }
  }

  private async sendToAllTabs(message: any) {
    try {
      const tabs = await chrome.tabs.query({})
      
      for (const tab of tabs) {
        if (tab.id && tab.url && tab.url.includes("github.com")) {
          await this.sendToTab(tab.id, message)
        }
      }
    } catch (error) {
      console.error("发送消息到所有页签失败:", error)
    }
  }

  private async updateProgress(progress: ScrapingProgress) {
    await storageService.setCurrentProgress(progress)
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}

export const scrapingScheduler = ScrapingScheduler.getInstance()
