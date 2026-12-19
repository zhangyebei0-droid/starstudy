import * as pdfjsLib from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import mammoth from 'mammoth'
import JSZip from 'jszip'
import type { ParsedMaterial } from './parseTextFile'
pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl

const MAX_OFFICE_FILE_SIZE = 10 * 1024 * 1024
const MAX_TEXT_LENGTH = 12000

function toMaterial(fileName: string, fullText: string): ParsedMaterial {
  const dotIndex = fileName.lastIndexOf('.')
  const title = dotIndex > 0 ? fileName.slice(0, dotIndex) : fileName
  return {
    fileName,
    title,
    text: fullText.slice(0, MAX_TEXT_LENGTH),
    truncated: fullText.length > MAX_TEXT_LENGTH,
  }
}

async function parsePdfFile(file: File): Promise<ParsedMaterial> {
  if (file.size > MAX_OFFICE_FILE_SIZE) {
    throw new Error('文件太大，请传 10MB 以内的文件')
  }
  const data = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data }).promise
  let text = ''
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i)
    const content = await page.getTextContent()
    const line = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .join('')
    if (line.trim()) text += line + '\n'
  }
  if (text.trim().length < 50) {
    throw new Error('这个 PDF 里没有可选中的文字，可能是扫描版图片，请先转成文字版再导入')
  }
  return toMaterial(file.name, text)
}

async function parseDocxFile(file: File): Promise<ParsedMaterial> {
  if (file.size > MAX_OFFICE_FILE_SIZE) {
    throw new Error('文件太大，请传 10MB 以内的文件')
  }
  const arrayBuffer = await file.arrayBuffer()
  const result = await mammoth.extractRawText({ arrayBuffer })
  const text = result.value
  if (text.trim().length < 50) {
    throw new Error('这个 DOCX 里没有读到文字')
  }
  return toMaterial(file.name, text)
}

async function parsePptxFile(file: File): Promise<ParsedMaterial> {
  if (file.size > MAX_OFFICE_FILE_SIZE) {
    throw new Error('文件太大，请传 10MB 以内的文件')
  }
  const arrayBuffer = await file.arrayBuffer()
  const zip = await JSZip.loadAsync(arrayBuffer)
  const slideNames = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name))
    .sort((a, b) => {
      const numA = Number(a.match(/slide(\d+)\.xml$/)?.[1] ?? 0)
      const numB = Number(b.match(/slide(\d+)\.xml$/)?.[1] ?? 0)
      return numA - numB
    })
  if (slideNames.length === 0) {
    throw new Error('不是有效的 PPTX 文件')
  }
  const parser = new DOMParser()
  const slideTexts: string[] = []
  for (const name of slideNames) {
    const xmlText = await zip.file(name)!.async('text')
    const xml = parser.parseFromString(xmlText, 'text/xml')
    const runs = Array.from(xml.getElementsByTagName('a:t'))
    const slideText = runs.map((el) => el.textContent ?? '').join('')
    if (slideText.trim()) slideTexts.push(slideText)
  }
  const text = slideTexts.join('\n\n')
  if (text.trim().length < 50) {
    throw new Error('这个 PPTX 里没有读到文字')
  }
  return toMaterial(file.name, text)
}

export async function parseOfficeFile(file: File): Promise<ParsedMaterial> {
  const name = file.name.toLowerCase()
  if (name.endsWith('.pdf')) return parsePdfFile(file)
  if (name.endsWith('.docx')) return parseDocxFile(file)
  if (name.endsWith('.pptx')) return parsePptxFile(file)
  throw new Error('只支持 .pdf、.docx 和 .pptx 文件')
}
