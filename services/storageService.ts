import { Storage } from "@plasmohq/storage"

import type {
  GitHubRepo,
  ScrapingProgress,
  ScrapingRecord,
  StorageData
} from "~types"

const storage = new Storage()

export class StorageService {
  private static instance: StorageService

  private constructor() {}

  public static getInstance(): StorageService {
    if (!StorageService.instance) {
      StorageService.instance = new StorageService()
    }
    return StorageService.instance
  }

  public async getRecords(): Promise<ScrapingRecord[]> {
    const data = await storage.get<StorageData>("githubData")
    return data?.records || []
  }

  public async addRecord(record: ScrapingRecord): Promise<void> {
    const data = await storage.get<StorageData>("githubData")
    const records = data?.records || []

    records.unshift(record)

    const maxRecords = 50
    const trimmedRecords = records.slice(0, maxRecords)

    await storage.set("githubData", {
      ...data,
      records: trimmedRecords,
      lastScrapedAt: Date.now()
    } as StorageData)
  }

  public async getRecordById(id: string): Promise<ScrapingRecord | null> {
    const records = await this.getRecords()
    return records.find((r) => r.id === id) || null
  }

  public async getRecordsByDate(date: string): Promise<ScrapingRecord[]> {
    const records = await this.getRecords()
    return records.filter((r) => r.date === date)
  }

  public async getAllDates(): Promise<string[]> {
    const records = await this.getRecords()
    const dates = [...new Set(records.map((r) => r.date))]
    return dates.sort((a, b) => b.localeCompare(a))
  }

  public async deleteRecord(id: string): Promise<void> {
    const data = await storage.get<StorageData>("githubData")
    if (data?.records) {
      data.records = data.records.filter((r) => r.id !== id)
      await storage.set("githubData", data)
    }
  }

  public async clearAllRecords(): Promise<void> {
    await storage.set("githubData", {
      records: [],
      currentProgress: this.getDefaultProgress(),
      lastScrapedAt: null
    } as StorageData)
  }

  public async getCurrentProgress(): Promise<ScrapingProgress> {
    const data = await storage.get<StorageData>("githubData")
    return data?.currentProgress || this.getDefaultProgress()
  }

  public async setCurrentProgress(progress: ScrapingProgress): Promise<void> {
    const data =
      (await storage.get<StorageData>("githubData")) || ({} as StorageData)
    await storage.set("githubData", {
      ...data,
      currentProgress: progress
    } as StorageData)
  }

  public async resetProgress(): Promise<void> {
    await this.setCurrentProgress(this.getDefaultProgress())
  }

  public async getLastScrapedAt(): Promise<number | null> {
    const data = await storage.get<StorageData>("githubData")
    return data?.lastScrapedAt || null
  }

  public async isScrappingRunning(): Promise<boolean> {
    const progress = await this.getCurrentProgress()
    return progress.isRunning
  }

  private getDefaultProgress(): ScrapingProgress {
    return {
      isRunning: false,
      currentStep: "",
      progress: 0,
      total: 10,
      message: ""
    }
  }

  public async getStorageSize(): Promise<number> {
    const data = await storage.get<StorageData>("githubData")
    return JSON.stringify(data)?.length || 0
  }
}

export const storageService = StorageService.getInstance()

export { storage }
