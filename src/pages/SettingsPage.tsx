/**
 * 全局设置页：AI 配置 + 测试连接 + 数据备份。
 * 密钥只存会话内存，其他字段存 localStorage；数据备份只操作本地 IndexedDB。
 */
import { useState, type ChangeEvent } from 'react'
import { setSessionKey } from '../services/ai/credentials'
import { exportBackup, importBackup } from '../services/data/backup'
import {
  buildAIService,
  loadAISettings,
  saveAISettings,
  type AISettingsForm,
} from '../services/ai/settings'

const inputClass =
  'rounded-card border border-line bg-surface px-3 py-2.5 text-[13px] text-ink outline-none focus:border-accent'

const providerOptions: Array<{ value: AISettingsForm['providerId']; label: string }> = [
  { value: 'openai', label: 'OpenAI GPT' },
  { value: 'deepseek', label: 'DeepSeek' },
  { value: 'claude', label: 'Claude（兼容端点）' },
  { value: 'custom', label: '自定义兼容端点' },
]

export default function SettingsPage() {
  const [form, setForm] = useState<AISettingsForm>(() => loadAISettings())
  const [keyInput, setKeyInput] = useState('')
  const [testResult, setTestResult] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [backupMessage, setBackupMessage] = useState<string | null>(null)
  const [backupError, setBackupError] = useState<string | null>(null)
  const [importing, setImporting] = useState(false)

  const update = <K extends keyof AISettingsForm>(key: K, value: AISettingsForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    setSaved(false)
  }

  const handleSave = () => {
    saveAISettings(form)
    setSaved(true)
  }

  const handleTest = async () => {
    if (form.transport === 'direct' && !keyInput.trim()) {
      setTestResult('请先输入密钥')
      return
    }
    setTestResult(null)
    try {
      const service = buildAIService()
      const result = await service.testConnection()
      setTestResult(result.ok ? '连接成功' : `连接失败：${result.message}`)
    } catch (err) {
      setTestResult(`连接失败：${err instanceof Error ? err.message : '未知错误'}`)
    }
  }

  const handleClearKey = () => {
    setSessionKey(undefined)
    setKeyInput('')
  }

  const handleExport = async () => {
    setBackupMessage(null)
    setBackupError(null)
    try {
      await exportBackup()
      setBackupMessage('备份已下载')
    } catch (err) {
      setBackupError(err instanceof Error ? err.message : '导出失败')
    }
  }

  const handleImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!window.confirm('导入会清空当前浏览器里的全部学习数据，再用备份文件替换，确定吗？')) {
      return
    }
    setBackupMessage(null)
    setBackupError(null)
    setImporting(true)
    try {
      const result = await importBackup(file)
      setBackupMessage(`已恢复 ${result.courses} 门课程，请刷新页面查看`)
    } catch (err) {
      setBackupError(err instanceof Error ? err.message : '导入失败')
    } finally {
      setImporting(false)
    }
  }

  return (
    <div className="max-w-[720px]">
      <p className="eyebrow">Settings / 全局设置</p>
      <h2 className="mt-1.5 font-display text-[26px] font-semibold tracking-tight text-ink">
        全局设置
      </h2>

      <section className="panel mt-6 flex flex-col gap-5 p-6">
        <p className="text-[13px] font-semibold text-ink">AI 配置</p>

        <label className="flex flex-col gap-2">
          <span className="text-[12px] font-semibold text-ink-soft">服务商</span>
          <select
            value={form.providerId}
            onChange={(e) => update('providerId', e.target.value as AISettingsForm['providerId'])}
            className={`${inputClass} w-fit`}
          >
            {providerOptions.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-2">
          <span className="text-[12px] font-semibold text-ink-soft">模型名称</span>
          <input
            type="text"
            value={form.model}
            onChange={(e) => update('model', e.target.value)}
            placeholder="例如 deepseek-chat"
            className={inputClass}
          />
        </label>

        <label className="flex flex-col gap-2">
          <span className="text-[12px] font-semibold text-ink-soft">API Base URL</span>
          <input
            type="text"
            value={form.baseUrl}
            onChange={(e) => update('baseUrl', e.target.value)}
            placeholder="https://api.deepseek.com/v1"
            className={inputClass}
          />
        </label>

        <label className="flex flex-col gap-2">
          <span className="text-[12px] font-semibold text-ink-soft">调用方式</span>
          <select
            value={form.transport}
            onChange={(e) => update('transport', e.target.value as AISettingsForm['transport'])}
            className={`${inputClass} w-fit`}
          >
            <option value="direct">浏览器直连（direct）</option>
            <option value="proxy">自有服务端代理（proxy）</option>
          </select>
          <span className="text-[11px] text-ink-soft">
            proxy 模式下浏览器不持有密钥，密钥在你的代理服务器上
          </span>
        </label>

        <label className="flex flex-col gap-2">
          <span className="text-[12px] font-semibold text-ink-soft">API 密钥</span>
          <input
            type="password"
            value={keyInput}
            onChange={(e) => {
              setKeyInput(e.target.value)
              setSessionKey(e.target.value)
              setTestResult(null)
            }}
            placeholder="只保存在本次会话，刷新后需重新输入"
            className={inputClass}
          />
          <span className="text-[11px] text-ink-soft">
            密钥不会写进数据库、localStorage 或 GitHub，只存在内存里
          </span>
        </label>

        {saved && <p className="text-[12px] text-accent">已保存（密钥除外）</p>}
        {testResult && <p className="text-[12px] text-ink">{testResult}</p>}

        <div className="flex flex-wrap gap-3 pt-1">
          <button type="button" onClick={handleSave} className="rounded-pill bg-accent px-5 py-2 text-[12px] font-semibold text-white">
            保存设置
          </button>
          <button type="button" onClick={handleTest} className="rounded-pill border border-line px-5 py-2 text-[12px] font-medium text-ink-soft hover:bg-surface-alt">
            测试连接
          </button>
          <button type="button" onClick={handleClearKey} className="rounded-pill border border-line px-5 py-2 text-[12px] font-medium text-ink-soft hover:bg-surface-alt">
            清除会话密钥
          </button>
        </div>
      </section>

      <section className="panel mt-6 flex flex-col gap-5 p-6">
        <div className="flex flex-col gap-1">
          <p className="text-[13px] font-semibold text-ink">数据备份</p>
          <p className="text-[11px] text-ink-soft">
            学习数据只存在当前浏览器里。换浏览器或换网址后，用备份文件恢复。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="rounded-pill bg-accent px-5 py-2 text-[12px] font-semibold text-white"
          >
            导出备份
          </button>
          <label className="flex items-center gap-2">
            <input type="file" accept=".json" onChange={handleImport} disabled={importing} className="text-[12px] text-ink-soft" />
            <span className="text-[12px] text-ink-soft">导入备份</span>
          </label>
        </div>

        {backupMessage && <p className="text-[12px] text-accent">{backupMessage}</p>}
        {backupError && <p className="text-[12px] text-red-600">{backupError}</p>}
      </section>
    </div>
  )
}
