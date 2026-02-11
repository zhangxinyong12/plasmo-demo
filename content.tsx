import type { PlasmoCSConfig } from "plasmo"
import { useEffect, useState } from "react"

import { githubDOMScraper } from "~services/githubDOMScraper"
import type { GitHubRepo, ScrapingProgress, ScrapingRecord } from "~types"

import "~style.css"

export const config: PlasmoCSConfig = {
  matches: ["https://github.com/*"]
}

interface ToastMessage {
  id: string
  type: "progress" | "success" | "error"
  message: string
  progress?: number
  timestamp: number
}

interface ScrapingState {
  repos: GitHubRepo[]
  currentRepoIndex: number
  repoList: Array<{ fullName: string; url: string; rank: number }>
  isRunning: boolean
}

function ContentScript() {
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const [isVisible, setIsVisible] = useState(false)
  const [scrapingState, setScrapingState] = useState<ScrapingState>({
    repos: [],
    currentRepoIndex: 0,
    repoList: [],
    isRunning: false
  })

  useEffect(() => {
    const handleMessage = (
      request: any,
      sender: chrome.runtime.MessageSender,
      sendResponse: (response?: any) => void
    ) => {
      switch (request.name) {
        case "start-trending-scraping":
          handleTrendingScraping()
          break

        case "start-repo-detail-scraping":
          handleRepoDetailScraping()
          break

        case "restore-scraping-state":
          const state = request.body?.state as ScrapingState
          if (state) {
            setScrapingState(state)
            if (githubDOMScraper.isRepoDetailPage()) {
              handleRepoDetailScraping()
            }
          }
          break

        case "scraping-progress":
          const progress = request.body?.progress as ScrapingProgress
          setIsVisible(true)
          updateProgressToast(progress.message, progress.progress)
          break

        case "scraping-complete":
          const record = request.body?.record as ScrapingRecord
          setIsVisible(true)
          addToast({
            type: "success",
            message: `抓取完成！成功获取 ${record.totalCount} 个热门项目`
          })

          setTimeout(() => {
            setIsVisible(false)
          }, 5000)
          break

        case "scraping-error":
          const error = request.body?.error as string
          setIsVisible(true)
          addToast({
            type: "error",
            message: error || "抓取失败"
          })

          setTimeout(() => {
            setIsVisible(false)
          }, 5000)
          break
      }

      return true
    }

    chrome.runtime.onMessage.addListener(handleMessage)

    return () => {
      chrome.runtime.onMessage.removeListener(handleMessage)
    }
  }, [scrapingState])

  const handleTrendingScraping = async () => {
    try {
      if (!githubDOMScraper.isTrendingPage()) {
        throw new Error("当前不在 GitHub 热门页面")
      }

      addToast({
        type: "progress",
        message: "正在抓取热门项目列表...",
        progress: 10
      })

      const { repos, totalCount } = await githubDOMScraper.scrapeTrendingPage(
        async (message, progress) => {
          updateProgressToast(message, progress)

          await chrome.runtime.sendMessage({
            name: "scraping-progress",
            body: {
              progress: {
                isRunning: true,
                currentStep: "SCRAPING_TRENDING_PAGE",
                progress,
                total: totalCount,
                message
              }
            }
          })
        }
      )

      const newState: ScrapingState = {
        repos: [],
        currentRepoIndex: 0,
        repoList: repos,
        isRunning: true
      }

      setScrapingState(newState)

      await chrome.runtime.sendMessage({
        name: "trending-scraping-complete",
        body: { state: newState }
      })

      updateProgressToast(
        `已找到 ${repos.length} 个项目，准备抓取详细信息...`,
        70
      )

      await githubDOMScraper.delay(2000)

      const firstRepo = repos[0]
      if (firstRepo) {
        await chrome.runtime.sendMessage({
          name: "navigate-to-repo",
          body: { url: firstRepo.url, index: 0 }
        })
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "抓取热门列表失败"

      addToast({
        type: "error",
        message: errorMessage
      })

      await chrome.runtime.sendMessage({
        name: "scraping-error",
        body: { error: errorMessage }
      })

      setTimeout(() => {
        setIsVisible(false)
      }, 5000)
    }
  }

  const handleRepoDetailScraping = async () => {
    try {
      if (!githubDOMScraper.isRepoDetailPage()) {
        throw new Error("当前不在项目详情页")
      }

      const { repoList, currentRepoIndex, repos } = scrapingState
      const currentIndex = currentRepoIndex

      updateProgressToast(
        `正在抓取项目 ${currentIndex + 1}/${repoList.length} 的详细信息...`,
        Math.floor(70 + (currentIndex / repoList.length) * 25)
      )

      const repo = await githubDOMScraper.scrapeRepoDetail(
        async (message, progress) => {
          await chrome.runtime.sendMessage({
            name: "repo-detail-progress",
            body: {
              progress: {
                isRunning: true,
                currentStep: "SCRAPING_REPO_DETAIL",
                progress: Math.floor(
                  70 + (currentIndex / repoList.length) * 25
                ),
                total: repoList.length,
                message: `项目 ${currentIndex + 1}/${repoList.length}: ${message}`
              }
            }
          })
        }
      )

      const updatedRepos = [...repos, repo]

      if (currentIndex < repoList.length - 1) {
        const nextRepo = repoList[currentIndex + 1]

        const newState: ScrapingState = {
          repos: updatedRepos,
          currentRepoIndex: currentIndex + 1,
          repoList,
          isRunning: true
        }

        setScrapingState(newState)

        await chrome.runtime.sendMessage({
          name: "repo-detail-complete",
          body: { repo, state: newState }
        })

        await githubDOMScraper.delay(1000)

        await chrome.runtime.sendMessage({
          name: "navigate-to-repo",
          body: { url: nextRepo.url, index: currentIndex + 1 }
        })
      } else {
        const now = new Date()
        const record: ScrapingRecord = {
          id: `record-${Date.now()}`,
          timestamp: Date.now(),
          date: now.toISOString().split("T")[0],
          repos: updatedRepos,
          totalCount: updatedRepos.length,
          status:
            updatedRepos.length === repoList.length ? "completed" : "partial"
        }

        const finalState: ScrapingState = {
          repos: updatedRepos,
          currentRepoIndex: currentIndex + 1,
          repoList,
          isRunning: false
        }

        setScrapingState(finalState)

        await chrome.runtime.sendMessage({
          name: "all-scraping-complete",
          body: { record, state: finalState }
        })

        addToast({
          type: "success",
          message: `抓取完成！成功获取 ${updatedRepos.length} 个热门项目`
        })

        setTimeout(() => {
          setIsVisible(false)
        }, 5000)
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "抓取项目详情失败"

      addToast({
        type: "error",
        message: errorMessage
      })

      await chrome.runtime.sendMessage({
        name: "scraping-error",
        body: { error: errorMessage }
      })

      setTimeout(() => {
        setIsVisible(false)
      }, 5000)
    }
  }

  const addToast = (toast: Omit<ToastMessage, "id" | "timestamp">) => {
    const newToast: ToastMessage = {
      ...toast,
      id: `toast-${Date.now()}`,
      timestamp: Date.now()
    }

    setToasts((prev) => {
      const filtered = prev.filter((t) => Date.now() - t.timestamp < 10000)
      return [...filtered, newToast]
    })

    if (toast.type !== "progress") {
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== newToast.id))
      }, 5000)
    }
  }

  const updateProgressToast = (message: string, progress: number) => {
    setToasts((prev) => {
      const existing = prev.find((t) => t.type === "progress")

      if (existing) {
        return prev.map((t) =>
          t.id === existing.id ? { ...t, message, progress } : t
        )
      } else {
        const newToast: ToastMessage = {
          id: `toast-${Date.now()}`,
          type: "progress",
          message,
          progress,
          timestamp: Date.now()
        }
        return [...prev, newToast]
      }
    })
  }

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }

  if (!isVisible || toasts.length === 0) {
    return null
  }

  return (
    <div className="toast-container">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast-${toast.type}`}>
          <div className="toast-content">
            {toast.type === "progress" && (
              <div className="toast-spinner">
                <div className="spinner"></div>
              </div>
            )}
            {toast.type === "success" && <div className="toast-icon">✓</div>}
            {toast.type === "error" && <div className="toast-icon">✕</div>}
            <div className="toast-message">
              <div className="toast-text">{toast.message}</div>
              {toast.type === "progress" && toast.progress !== undefined && (
                <div className="toast-progress-bar">
                  <div
                    className="toast-progress-fill"
                    style={{ width: `${toast.progress}%` }}
                  />
                </div>
              )}
            </div>
            <button
              className="toast-close"
              onClick={() => removeToast(toast.id)}>
              ×
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}

export default ContentScript
