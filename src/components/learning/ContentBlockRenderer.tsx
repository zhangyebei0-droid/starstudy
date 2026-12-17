import type { ContentBlock } from '../../types/domain'

interface ContentBlockRendererProps {
  blocks: ContentBlock[]
}

/** 按 ContentBlock 的 type 渲染稳定的前端组件；未知类型不抛错 */
export function ContentBlockRenderer({ blocks }: ContentBlockRendererProps) {
  return (
    <div className="flex flex-col gap-3">
      {blocks.map((block, index) => {
        switch (block.type) {
          case 'paragraph':
            return (
              <p key={index} className="text-[13px] leading-relaxed text-ink-soft">
                {block.text}
              </p>
            )
          case 'heading':
            return (
              <h3 key={index} className="font-display text-[15px] font-semibold text-ink">
                {block.text}
              </h3>
            )
          case 'list':
            return (
              <ul key={index} className="flex flex-col gap-1.5 pl-5 text-[13px] text-ink-soft">
                {block.items.map((item, itemIndex) => (
                  <li key={itemIndex} className="list-disc leading-relaxed">
                    {item}
                  </li>
                ))}
              </ul>
            )
          case 'formula':
            return (
              <div
                key={index}
                className="rounded-card border border-line bg-surface-alt px-4 py-3 text-[13px] text-ink-soft"
              >
                {block.latex}
              </div>
            )
          case 'callout':
            return (
              <div
                key={index}
                className="rounded-card border border-line bg-surface-alt px-4 py-3 text-[13px] leading-relaxed text-ink-soft"
              >
                <span className="font-semibold text-ink">提示：</span>
                {block.text}
              </div>
            )
          case 'image':
            return (
              <p key={index} className="text-[12px] text-ink-muted">
                图片暂不支持显示
              </p>
            )
          case 'table':
            return (
              <table key={index} className="w-full border-collapse text-[12px] text-ink-soft">
                <thead>
                  <tr>
                    {block.headers.map((header, headerIndex) => (
                      <th
                        key={headerIndex}
                        className="border border-line bg-surface-alt px-2 py-1.5 text-left font-semibold text-ink"
                      >
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {block.rows.map((row, rowIndex) => (
                    <tr key={rowIndex}>
                      {row.map((cell, cellIndex) => (
                        <td key={cellIndex} className="border border-line px-2 py-1.5">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          default:
            return (
              <p key={index} className="text-[12px] text-ink-muted">
                暂不支持这种内容块
              </p>
            )
        }
      })}
    </div>
  )
}
