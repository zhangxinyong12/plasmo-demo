import { useEffect, useState } from "react"
import type { ScrapingRecord, GitHubRepo } from "~types"
import { storageService } from "~services/storageService"
import "~style.css"

function OptionsPage() {
  const [records, setRecords] = useState<ScrapingRecord[]>([])
  const [selectedDate, setSelectedDate] = useState<string>("all")
  const [availableDates, setAvailableDates] = useState<string[]>([])
  const [expandedRecords, setExpandedRecords] = useState<Set<string>>(new Set())
  const [searchTerm, setSearchTerm] = useState("")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    try {
      const [allRecords, dates] = await Promise.all([
        storageService.getRecords(),
        storageService.getAllDates()
      ])
      setRecords(allRecords)
      setAvailableDates(dates)
    } catch (error) {
      console.error('加载记录失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDateFilter = async (date: string) => {
    setSelectedDate(date)
    if (date === "all") {
      const allRecords = await storageService.getRecords()
      setRecords(allRecords)
    } else {
      const filteredRecords = await storageService.getRecordsByDate(date)
      setRecords(filteredRecords)
    }
  }

  const handleDeleteRecord = async (id: string) => {
    if (confirm('确定要删除这条记录吗？')) {
      await storageService.deleteRecord(id)
      await loadData()
    }
  }

  const handleClearAll = async () => {
    if (confirm('确定要清空所有记录吗？此操作不可撤销。')) {
      await storageService.clearAllRecords()
      await loadData()
      setExpandedRecords(new Set())
    }
  }

  const toggleRecordExpansion = (id: string) => {
    setExpandedRecords(prev => {
      const newSet = new Set(prev)
      if (newSet.has(id)) {
        newSet.delete(id)
      } else {
        newSet.add(id)
      }
      return newSet
    })
  }

  const filteredRecords = records.filter(record => {
    if (!searchTerm) return true
    const searchLower = searchTerm.toLowerCase()
    return record.repos.some(repo => 
      repo.name.toLowerCase().includes(searchLower) ||
      repo.description?.toLowerCase().includes(searchLower) ||
      repo.language?.toLowerCase().includes(searchLower)
    )
  })

  const formatNumber = (num: number): string => {
    if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}k`
    }
    return num.toString()
  }

  const formatDate = (timestamp: number): string => {
    const date = new Date(timestamp)
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <span className="status-badge status-completed">✓ 完成</span>
      case 'partial':
        return <span className="status-badge status-partial">⚠ 部分完成</span>
      case 'failed':
        return <span className="status-badge status-failed">✕ 失败</span>
      default:
        return null
    }
  }

  const RepoItem = ({ repo }: { repo: GitHubRepo }) => (
    <a
      href={repo.html_url}
      target="_blank"
      rel="noopener noreferrer"
      className="repo-item"
    >
      <div className="repo-header">
        <div className="repo-avatar">
          <img src={repo.owner.avatar_url} alt={repo.owner.login} />
        </div>
        <div className="repo-info">
          <div className="repo-name">{repo.name}</div>
          <div className="repo-owner">by {repo.owner.login}</div>
        </div>
        <div className="repo-stats">
          <div className="repo-stat">
            <span className="stat-icon">⭐</span>
            <span className="stat-value">{formatNumber(repo.stargazers_count)}</span>
          </div>
          {repo.language && (
            <div className="repo-stat">
              <span className="stat-icon">💻</span>
              <span className="stat-value">{repo.language}</span>
            </div>
          )}
        </div>
      </div>
      {repo.description && (
        <div className="repo-description">
          {repo.description}
        </div>
      )}
      {repo.topics && repo.topics.length > 0 && (
        <div className="repo-topics">
          {repo.topics.slice(0, 5).map((topic, index) => (
            <span key={index} className="topic-tag">
              {topic}
            </span>
          ))}
        </div>
      )}
    </a>
  )

  return (
    <div className="options-container">
      <div className="options-header">
        <h1>📊 抓取历史记录</h1>
        <div className="header-actions">
          <button
            className="refresh-button"
            onClick={loadData}
            disabled={loading}
          >
            {loading ? '加载中...' : '🔄 刷新'}
          </button>
          {records.length > 0 && (
            <button
              className="clear-button"
              onClick={handleClearAll}
            >
              🗑️ 清空所有
            </button>
          )}
        </div>
      </div>

      <div className="options-content">
        <div className="filters-section">
          <div className="search-box">
            <input
              type="text"
              placeholder="搜索项目名称、描述或语言..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
          </div>

          <div className="date-filter">
            <label>筛选日期：</label>
            <select
              value={selectedDate}
              onChange={(e) => handleDateFilter(e.target.value)}
              className="date-select"
            >
              <option value="all">全部日期</option>
              {availableDates.map(date => (
                <option key={date} value={date}>{date}</option>
              ))}
            </select>
          </div>

          <div className="stats-summary">
            <span className="stat-item">
              共 <strong>{records.length}</strong> 条记录
            </span>
            <span className="stat-item">
              <strong>{records.reduce((sum, r) => sum + r.totalCount, 0)}</strong> 个项目
            </span>
          </div>
        </div>

        {loading ? (
          <div className="loading-state">
            <div className="loading-spinner"></div>
            <p>加载中...</p>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📭</div>
            <h3>暂无记录</h3>
            <p>点击浏览器扩展图标，开始抓取 GitHub 热门项目吧！</p>
          </div>
        ) : (
          <div className="records-list">
            {filteredRecords.map((record) => (
              <div key={record.id} className="record-item">
                <div
                  className="record-header"
                  onClick={() => toggleRecordExpansion(record.id)}
                >
                  <div className="record-main">
                    <div className="record-toggle">
                      {expandedRecords.has(record.id) ? '▼' : '▶'}
                    </div>
                    <div className="record-info">
                      <div className="record-title">
                        <span className="record-date">{record.date}</span>
                        {getStatusBadge(record.status)}
                      </div>
                      <div className="record-meta">
                        <span className="record-time">{formatDate(record.timestamp)}</span>
                        <span className="record-count">{record.totalCount} 个项目</span>
                      </div>
                    </div>
                  </div>
                  <button
                    className="delete-button"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleDeleteRecord(record.id)
                    }}
                  >
                    🗑️
                  </button>
                </div>

                {expandedRecords.has(record.id) && (
                  <div className="record-body">
                    <div className="repos-grid">
                      {record.repos.map((repo) => (
                        <RepoItem key={repo.id} repo={repo} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default OptionsPage
