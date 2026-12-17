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
  return (
    <Card
      title={point.title}
      action={
        <span className="shrink-0 rounded-pill bg-surface-alt px-2.5 py-1 text-[10px] text-ink-soft">
          {typeLabels[point.type]}
        </span>
      }
    >
      <ContentBlockRenderer blocks={point.blocks} />
    </Card>
  )
}
