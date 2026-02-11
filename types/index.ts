export interface GitHubRepo {
  id: number
  name: string
  full_name: string
  description: string | null
  language: string | null
  stargazers_count: number
  html_url: string
  owner: {
    login: string
    avatar_url: string
  }
  topics: string[]
  created_at: string
  updated_at: string
}

export interface ScrapingRecord {
  id: string
  timestamp: number
  date: string
  repos: GitHubRepo[]
  totalCount: number
  status: "completed" | "failed" | "partial"
  errorMessage?: string
}

export interface ScrapingProgress {
  isRunning: boolean
  currentStep: string
  progress: number
  total: number
  message: string
}

export interface StorageData {
  records: ScrapingRecord[]
  currentProgress: ScrapingProgress
  lastScrapedAt: number | null
}

export type MessageType =
  | { type: "SCRAPING_START" }
  | { type: "SCRAPING_PROGRESS"; payload: ScrapingProgress }
  | { type: "SCRAPING_COMPLETE"; payload: ScrapingRecord }
  | { type: "SCRAPING_ERROR"; payload: { error: string } }
  | { type: "GET_STATUS" }
