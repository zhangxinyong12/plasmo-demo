import type { PlasmoMessaging } from "@plasmohq/messaging"

import type { GitHubRepo, ScrapingProgress, ScrapingRecord } from "~types"

export type ExtensionMessage =
  | ScrapeStartMessage
  | ScrapeProgressMessage
  | ScrapeCompleteMessage
  | ScrapeErrorMessage
  | GetStatusMessage
  | StatusResponseMessage

export interface ScrapeStartMessage {
  name: "SCRAPING_START"
}

export interface ScrapeProgressMessage {
  name: "SCRAPING_PROGRESS"
  body: {
    progress: ScrapingProgress
  }
}

export interface ScrapeCompleteMessage {
  name: "SCRAPING_COMPLETE"
  body: {
    record: ScrapingRecord
  }
}

export interface ScrapeErrorMessage {
  name: "SCRAPING_ERROR"
  body: {
    error: string
  }
}

export interface GetStatusMessage {
  name: "GET_STATUS"
}

export interface StatusResponseMessage {
  name: "STATUS_RESPONSE"
  body: {
    isRunning: boolean
    progress: ScrapingProgress
    latestRecord: ScrapingRecord | null
  }
}

export const MessageNames = {
  SCRAPING_START: "SCRAPING_START",
  SCRAPING_PROGRESS: "SCRAPING_PROGRESS",
  SCRAPING_COMPLETE: "SCRAPING_COMPLETE",
  SCRAPING_ERROR: "SCRAPING_ERROR",
  GET_STATUS: "GET_STATUS",
  STATUS_RESPONSE: "STATUS_RESPONSE"
} as const
