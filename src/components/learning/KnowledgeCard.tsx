import { useEffect, useState } from 'react'
import { getPointProgress, setPointMastered, syncMasteredPoints } from '../../data/localDb/pointProgress'
import type { KnowledgePoint, KnowledgePointType } from '../../types/domain'
import { Card } from '../ui/Card'
import { ContentBlockRenderer } from './ContentBlockRenderer'

interface KnowledgeCardProps {
  point: KnowledgePoint
}

const typeLabels: Record<KnowledgePointType, string> = {
  concept: '概念',
  vocabulary: '词汇',
  formula: '公式',
  calculation: '计算',
  case: '案例',
  procedure: '步骤',
  comparison: '对比',
}

export function KnowledgeCard({ point }: KnowledgeCardProps) {
  const [mastered, setMastered] = useState(false)

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const row = await getPointProgress(point.courseId, point.pointId)
        if (alive) setMastered(row?.mastered === true)
      } catch (err) {
        console.error('读取知识点掌握状态失败', err)
      }
    })()
    return () => {
      alive = false
    }
  }, [point.courseId, point.pointId])

  const handleToggle = async () => {
    const previous = mastered
    const next = !mastered
    try {
      await setPointMastered(point.courseId, point.pointId, next)
      setMastered(next)
      await syncMasteredPoints(point.courseId)
    } catch (err) {
      setMastered(previous)
      console.error('保存知识点掌握状态失败', err)
    }
  }

  return (
    <Card
      title={point.title}
      action={
        <div className="flex shrink-0 items-center gap-2">
          <span className="rounded-pill bg-surface-alt px-2.5 py-1 text-[10px] text-ink-soft">
            {typeLabels[point.type]}
          </span>
          <button
            type="button"
            onClick={() => void handleToggle()}
            className="rounded-pill border border-line px-2.5 py-1 text-[10px] font-medium text-ink-soft hover:bg-surface-alt hover:text-accent"
          >
            {mastered ? '已掌握 ✓' : '标记已掌握'}
          </button>
        </div>
      }
    >
      <ContentBlockRenderer blocks={point.blocks} />
    </Card>
  )
}
