import { useEffect, useState } from "react"

import { sendToBackground } from "@plasmohq/messaging"
import { Storage } from "@plasmohq/storage"

import { storageService } from "~services/storageService"
import type { ScrapingProgress, ScrapingRecord } from "~types"

import "~style.css"

const GITHUB_TRENDING_URL = "https://github.com/trending"

const storage = new Storage()

function IndexPopup() {
  const [isRunning, setIsRunning] = useState(false)
  const [progress, setProgress] = useState<ScrapingProgress>({
    isRunning: false,
    currentStep: "",
    progress: 0,
    total: 10,
    message: ""
  })
  const [latestRecord, setLatestRecord] = useState<ScrapingRecord | null>(null)
  const [error, setError] = useState<string>("")

  useEffect(() => {
    loadLatestRecord()
    loadProgress()

    const handleDataChange = (change: chrome.storage.StorageChange) => {
      loadProgress()
      loadLatestRecord()
    }

    storage.watch({
      githubData: handleDataChange
    })

    return () => {
      storage.unwatch({
        githubData: handleDataChange
      })
    }
  }, [])

  const loadLatestRecord = async () => {
    const records = await storageService.getRecords()
    if (records.length > 0) {
      setLatestRecord(records[0])
    }
  }

  const loadProgress = async () => {
    const currentProgress = await storageService.getCurrentProgress()
    setProgress(currentProgress)
    setIsRunning(currentProgress.isRunning)
  }

  const handleStartScraping = async () => {
    if (isRunning) {
      return
    }

    setError("")
    setIsRunning(true)

    try {
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true
      })

      if (!tab.id) {
        throw new Error("无法获取当前页签信息")
      }

      await chrome.tabs.update(tab.id, { url: GITHUB_TRENDING_URL })

      setProgress({
        isRunning: true,
        currentStep: "NAVIGATING_TO_TRENDING",
        progress: 0,
        total: 10,
        message: "正在跳转到 GitHub 热门页面..."
      })

      await sendToBackground({
        name: "scraping-start",
        body: { tabId: tab.id }
      })

      await storageService.setCurrentProgress({
        isRunning: true,
        currentStep: "NAVIGATING_TO_TRENDING",
        progress: 0,
        total: 10,
        message: "正在跳转到 GitHub 热门页面..."
      })
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "未知错误"
      setError(errorMessage)
      setIsRunning(false)

      await storageService.setCurrentProgress({
        isRunning: false,
        currentStep: "SCRAPING_ERROR",
        progress: 0,
        total: 10,
        message: errorMessage
      })

      await sendToBackground({
        name: "scraping-error",
        body: { error: errorMessage }
      })
    }
  }

  const handleOpenOptions = () => {
    chrome.runtime.openOptionsPage()
  }

  const formatNumber = (num: number): string => {
    if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}k`
    }
    return num.toString()
  }

  return (
    <div className="popup-container">
      <div className="popup-header">
        <h1>GitHub 热门项目抓取</h1>
        <span className="version">v0.0.1</span>
      </div>

      <div className="popup-content">
        <div className="action-section">
          <button
            className="scrape-button"
            onClick={handleStartScraping}
            disabled={isRunning}>
            {isRunning ? "抓取中..." : "开始抓取热门项目"}
          </button>
          <button className="options-button" onClick={handleOpenOptions}>
            查看历史记录
          </button>
        </div>

        {isRunning && (
          <div className="progress-section">
            <div className="progress-header">
              <span className="progress-message">{progress.message}</span>
              <span className="progress-percent">{progress.progress}%</span>
            </div>
            <div className="progress-bar">
              <div
                className="progress-fill"
                style={{ width: `${progress.progress}%` }}
              />
            </div>
          </div>
        )}

        {error && (
          <div className="error-section">
            <span className="error-icon">⚠️</span>
            <span className="error-message">{error}</span>
          </div>
        )}

        {latestRecord && !isRunning && (
          <div className="latest-section">
            <h3>最近抓取</h3>
            <div className="latest-meta">
              <span className="latest-date">{latestRecord.date}</span>
              <span className="latest-count">
                {latestRecord.totalCount} 个项目
              </span>
            </div>
            <div className="repos-list">
              {latestRecord.repos.slice(0, 3).map((repo) => (
                <a
                  key={repo.id}
                  href={repo.html_url}
                  target="_blank"
                  className="repo-item">
                  <div className="repo-header">
                    <span className="repo-name">{repo.name}</span>
                    <span className="repo-stars">
                      ⭐ {formatNumber(repo.stargazers_count)}
                    </span>
                  </div>
                  {repo.description && (
                    <div className="repo-description">
                      {repo.description.substring(0, 60)}
                      {repo.description.length > 60 ? "..." : ""}
                    </div>
                  )}
                </a>
              ))}
              {latestRecord.repos.length > 3 && (
                <div className="more-items">
                  还有 {latestRecord.repos.length - 3} 个项目...
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default IndexPopup
