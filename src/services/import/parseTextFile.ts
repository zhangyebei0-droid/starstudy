/**
 * 纯文本 / Markdown 文件解析。
 * 只做取标题与截断，不做章节切分——章节划分交给 AI 生成阶段处理。
 * 不引入任何新依赖，不支持 PDF / DOCX / PPTX。
 */
export interface ParsedMaterial {
  fileName: string
  title: string
  text: string
  truncated: boolean
}

const MAX_FILE_SIZE = 2 * 1024 * 1024
const MAX_TEXT_LENGTH = 12000

/** 读取 .txt / .md 文件，返回预览所需的元信息与受长度限制的正文明文 */
export async function parseTextFile(file: File): Promise<ParsedMaterial> {
  const name = file.name.toLowerCase()
  if (!name.endsWith('.txt') && !name.endsWith('.md')) {
    throw new Error('只支持 .txt 和 .md 文件')
  }
  if (file.size > MAX_FILE_SIZE) {
    throw new Error('文件太大，请传 2MB 以内的文件')
  }

  const fullText = await file.text()

  // 默认标题：去掉扩展名
  const dotIndex = file.name.lastIndexOf('.')
  let title = dotIndex > 0 ? file.name.slice(0, dotIndex) : file.name

  // Markdown 优先用正文第一个 "# " 开头的标题行
  if (name.endsWith('.md')) {
    const lines = fullText.split(/\r?\n/)
    const heading = lines.find((line) => line.startsWith('# '))
    if (heading) {
      const headingTitle = heading.slice(2).trim()
      if (headingTitle) title = headingTitle
    }
  }

  return {
    fileName: file.name,
    title,
    text: fullText.slice(0, MAX_TEXT_LENGTH),
    truncated: fullText.length > MAX_TEXT_LENGTH,
  }
}
