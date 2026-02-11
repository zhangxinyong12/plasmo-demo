import type { GitHubRepo, ScrapingProgress } from "~types"

const GITHUB_TRENDING_URL = "https://github.com/trending"
const REPO_COUNT = 10

export class GitHubDOMScraper {
  private static instance: GitHubDOMScraper

  private constructor() {}

  public static getInstance(): GitHubDOMScraper {
    if (!GitHubDOMScraper.instance) {
      GitHubDOMScraper.instance = new GitHubDOMScraper()
    }
    return GitHubDOMScraper.instance
  }

  public isTrendingPage(): boolean {
    return window.location.href.includes("github.com/trending")
  }

  public isRepoDetailPage(): boolean {
    return /^https:\/\/github\.com\/[^\/]+\/[^\/]+/.test(window.location.href) && !window.location.href.includes("/issues")
  }

  public async scrapeTrendingPage(
    onProgress?: (message: string, progress: number) => void
  ): Promise<{ repos: Array<{ fullName: string; url: string; rank: number }>; totalCount: number }> {
    onProgress?.("等待页面加载完成...", 10)

    await this.waitForElement("article.Box-row", 10000)

    onProgress?.("正在分析页面结构...", 20)

    const repoElements = document.querySelectorAll("article.Box-row")

    if (repoElements.length === 0) {
      throw new Error("未找到任何项目，请检查页面结构")
    }

    onProgress?.(`找到 ${repoElements.length} 个项目，正在提取信息...`, 40)

    const repos: Array<{ fullName: string; url: string; rank: number }> = []

    repoElements.forEach((element, index) => {
      try {
        const titleElement = element.querySelector("h2 a")
        
        if (!titleElement) {
          console.warn(`项目 #${index + 1} 未找到标题元素`)
          return
        }

        const fullName = (titleElement as HTMLAnchorElement).getAttribute("href")?.slice(1)
        const url = (titleElement as HTMLAnchorElement).href

        if (fullName && url) {
          repos.push({
            fullName,
            url,
            rank: index + 1
          })
        }
      } catch (error) {
        console.error(`解析项目 #${index + 1} 时出错:`, error)
      }
    })

    if (repos.length === 0) {
      throw new Error("未能提取任何项目信息")
    }

    onProgress?.(`成功提取 ${repos.length} 个项目`, 60)

    const reposToScrape = repos.slice(0, REPO_COUNT)

    onProgress?.(`准备抓取 ${reposToScrape.length} 个项目的详细信息...`, 70)

    return {
      repos: reposToScrape,
      totalCount: reposToScrape.length
    }
  }

  public async scrapeRepoDetail(
    onProgress?: (message: string, progress: number) => void
  ): Promise<GitHubRepo> {
    onProgress?.("正在分析项目详情页...", 0)

    await this.waitForElement("article[data-testid='repo-details-top']", 5000)

    const repo: GitHubRepo = {
      id: Date.now(),
      name: "",
      full_name: "",
      html_url: window.location.href,
      description: null,
      language: null,
      stargazers_count: 0,
      owner: {
        login: "",
        avatar_url: "",
        html_url: ""
      },
      topics: [],
      created_at: "",
      updated_at: ""
    }

    try {
      const fullNameMatch = window.location.pathname.match(/^\/([^\/]+)\/([^\/]+)/)
      
      if (fullNameMatch) {
        repo.full_name = `${fullNameMatch[1]}/${fullNameMatch[2]}`
        repo.name = fullNameMatch[2]
        repo.owner.login = fullNameMatch[1]
        repo.owner.html_url = `https://github.com/${fullNameMatch[1]}`
      }

      const avatarElement = document.querySelector("a[data-testid='avatar-link'] img")
      if (avatarElement) {
        repo.owner.avatar_url = (avatarElement as HTMLImageElement).src
      }

      onProgress?.("正在提取项目描述...", 20)

      const descriptionElement = document.querySelector("[data-testid='repo-description'] p")
      if (descriptionElement) {
        repo.description = descriptionElement.textContent?.trim() || null
      }

      const starButtonElement = document.querySelector("#repo-stars-button-star")
      if (starButtonElement) {
        const starCountText = starButtonElement.textContent?.trim().replace(/,/g, "").replace(/k/g, "000")
        const starCount = parseInt(starCountText || "0")
        
        if (starCountText?.includes("k")) {
          const num = parseFloat(starCountText.replace("k", ""))
          repo.stargazers_count = Math.floor(num * 1000)
        } else {
          repo.stargazers_count = starCount
        }
      }

      const languageElement = document.querySelector("[data-testid='repo-language']")
      if (languageElement) {
        repo.language = languageElement.textContent?.trim() || null
      }

      onProgress?.("正在提取项目标签...", 40)

      const topicElements = document.querySelectorAll("a[data-topic='0']")
      repo.topics = Array.from(topicElements).map(el => el.textContent?.trim() || "").filter(Boolean)

      onProgress?.("正在提取项目时间信息...", 60)

      const timeElements = document.querySelectorAll("relative-time")
      timeElements.forEach(el => {
        const datetime = (el as HTMLElement).getAttribute("datetime")
        if (datetime) {
          if (!repo.created_at) {
            repo.created_at = datetime
          } else {
            repo.updated_at = datetime
          }
        }
      })

      onProgress?.("项目详情提取完成！", 100)

      return repo
    } catch (error) {
      console.error("抓取项目详情时出错:", error)
      throw new Error(`抓取项目详情失败: ${error instanceof Error ? error.message : "未知错误"}`)
    }
  }

  private async waitForElement(selector: string, timeout: number = 5000): Promise<Element> {
    return new Promise((resolve, reject) => {
      const element = document.querySelector(selector)
      
      if (element) {
        resolve(element)
        return
      }

      const observer = new MutationObserver(() => {
        const element = document.querySelector(selector)
        if (element) {
          observer.disconnect()
          resolve(element)
        }
      })

      observer.observe(document.body, {
        childList: true,
        subtree: true
      })

      setTimeout(() => {
        observer.disconnect()
        reject(new Error(`等待元素 "${selector}" 超时`))
      }, timeout)
    })
  }

  public async delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}

export const githubDOMScraper = GitHubDOMScraper.getInstance()
