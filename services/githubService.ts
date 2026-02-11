import type { GitHubRepo } from "~types"

const GITHUB_TRENDING_URL = 'https://api.github.com/search/repositories'
const REPO_COUNT = 10

export class GitHubService {
  private static instance: GitHubService
  private abortController: AbortController | null = null

  private constructor() {}

  public static getInstance(): GitHubService {
    if (!GitHubService.instance) {
      GitHubService.instance = new GitHubService()
    }
    return GitHubService.instance
  }

  public cancelCurrentRequest(): void {
    if (this.abortController) {
      this.abortController.abort()
      this.abortController = null
    }
  }

  public async fetchTrendingRepos(
    onProgress?: (message: string, progress: number) => void
  ): Promise<GitHubRepo[]> {
    this.abortController = new AbortController()
    const { signal } = this.abortController

    try {
      onProgress?.('正在连接 GitHub API...', 10)

      const query = `stars:>1000+sort:stars-desc`
      const url = `${GITHUB_TRENDING_URL}?q=${encodeURIComponent(query)}&sort=stars&order=desc&per_page=${REPO_COUNT}`

      onProgress?.('正在获取热门项目列表...', 30)

      const response = await fetch(url, {
        signal,
        headers: {
          'Accept': 'application/vnd.github.v3+json',
        }
      })

      if (!response.ok) {
        throw new Error(`GitHub API 请求失败: ${response.status} ${response.statusText}`)
      }

      const data = await response.json()
      const repos: GitHubRepo[] = data.items || []

      onProgress?.(`成功获取 ${repos.length} 个项目，正在获取详细信息...`, 50)

      const reposWithDetails: GitHubRepo[] = []

      for (let i = 0; i < repos.length; i++) {
        const repo = repos[i]
        const progress = 50 + Math.floor((i / repos.length) * 40)
        onProgress?.(`正在获取项目 ${i + 1}/${repos.length} 的详细信息...`, progress)

        try {
          const detailResponse = await fetch(
            `https://api.github.com/repos/${repo.full_name}`,
            {
              signal,
              headers: {
                'Accept': 'application/vnd.github.v3+json',
              }
            }
          )

          if (detailResponse.ok) {
            const detailData = await detailResponse.json()
            reposWithDetails.push({
              id: repo.id,
              name: repo.name,
              full_name: repo.full_name,
              description: repo.description || detailData.description || null,
              language: repo.language || detailData.language || null,
              stargazers_count: repo.stargazers_count,
              html_url: repo.html_url,
              owner: repo.owner,
              topics: detailData.topics || [],
              created_at: repo.created_at,
              updated_at: repo.updated_at
            })
          } else {
            reposWithDetails.push(repo)
          }

          await this.delay(300)
        } catch (error) {
          if (error instanceof Error && error.name === 'AbortError') {
            throw error
          }
          reposWithDetails.push(repo)
        }
      }

      onProgress?.('抓取完成！', 100)

      return reposWithDetails
    } catch (error) {
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          throw new Error('抓取已取消')
        }
        throw new Error(`抓取失败: ${error.message}`)
      }
      throw new Error('抓取失败: 未知错误')
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}

export const githubService = GitHubService.getInstance()
