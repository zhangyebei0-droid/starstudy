/**
 * 从图片提取主色：只用浏览器自带 canvas / Image，不装任何取色库。
 * 图片不上传服务器，全部在本地处理，压缩后得到的 dataUrl 只交给调用方存 IndexedDB。
 */
export interface ExtractedPalette {
  dataUrl: string
  width: number
  height: number
  colors: string[]
}

const SUPPORTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const FALLBACK_ACCENT = '#9c3f2f'

function hexToRgb01(hex: string): [number, number, number] {
  const value = hex.replace('#', '')
  const r = parseInt(value.slice(0, 2), 16) / 255
  const g = parseInt(value.slice(2, 4), 16) / 255
  const b = parseInt(value.slice(4, 6), 16) / 255
  return [r, g, b]
}

/** 从图片取 5 个主色，同时得到压缩后的 dataUrl 与缩小后的尺寸 */
export async function extractPaletteFromImage(file: File): Promise<ExtractedPalette> {
  if (!SUPPORTED_TYPES.includes(file.type)) {
    throw new Error('只支持 JPG、PNG、WebP 图片')
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('图片太大，请传 5MB 以内的图片')
  }

  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image()
      image.onload = () => resolve(image)
      image.onerror = () => reject(new Error('图片读取失败'))
      image.src = objectUrl
    })

    // 长边最长 800，等比缩小
    const maxSide = Math.max(img.naturalWidth, img.naturalHeight)
    const scale = maxSide > 800 ? 800 / maxSide : 1
    const width = Math.max(1, Math.round(img.naturalWidth * scale))
    const height = Math.max(1, Math.round(img.naturalHeight * scale))

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('图片读取失败')
    // PNG 透明图转 JPEG 会变黑底，先涂白底再画
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)
    ctx.drawImage(img, 0, 0, width, height)
    const dataUrl = canvas.toDataURL('image/jpeg', 0.82)

    // 32x32 小图采样统计主色
    const sample = document.createElement('canvas')
    sample.width = 32
    sample.height = 32
    const sampleCtx = sample.getContext('2d')
    if (!sampleCtx) throw new Error('图片读取失败')
    sampleCtx.drawImage(canvas, 0, 0, 32, 32)
    const pixels = sampleCtx.getImageData(0, 0, 32, 32).data

    const counts = new Map<string, number>()
    for (let i = 0; i < pixels.length; i += 4) {
      const r = pixels[i]
      const g = pixels[i + 1]
      const b = pixels[i + 2]
      if (r > 240 && g > 240 && b > 240) continue
      if (r < 15 && g < 15 && b < 15) continue
      const key = `${Math.floor(r / 32)},${Math.floor(g / 32)},${Math.floor(b / 32)}`
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }

    const topKeys = [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([key]) => key)

    const colors = topKeys.map((key) => {
      const [rs, gs, bs] = key.split(',').map(Number)
      const toHex = (segment: number) =>
        Math.min(255, segment * 32 + 16).toString(16).padStart(2, '0')
      return `#${toHex(rs)}${toHex(gs)}${toHex(bs)}`
    })

    return { dataUrl, width, height, colors }
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

/** 取饱和度最高的颜色作为强调色；空数组返回 editorial 的 accent */
export function pickAccentColor(colors: string[]): string {
  if (colors.length === 0) return FALLBACK_ACCENT
  let best = colors[0]
  let bestSaturation = -1
  for (const color of colors) {
    const [r, g, b] = hexToRgb01(color)
    const max = Math.max(r, g, b)
    const min = Math.min(r, g, b)
    const saturation = max === 0 ? 0 : (max - min) / max
    if (saturation > bestSaturation) {
      bestSaturation = saturation
      best = color
    }
  }
  return best
}

/** 按 ratio 混合两个 hex：0 返回 hexA，1 返回 hexB，中间按比例算每个通道 */
export function mixHex(hexA: string, hexB: string, ratio: number): string {
  const t = Math.max(0, Math.min(1, ratio))
  const a = hexA.replace('#', '')
  const b = hexB.replace('#', '')
  const channel = (offset: number) => {
    const av = parseInt(a.slice(offset, offset + 2), 16)
    const bv = parseInt(b.slice(offset, offset + 2), 16)
    return Math.round(av + (bv - av) * t)
      .toString(16)
      .padStart(2, '0')
  }
  return `#${channel(0)}${channel(2)}${channel(4)}`
}

/** 相对亮度：0.2126R + 0.7152G + 0.0722B，返回 0 到 1 */
export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb01(hex)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
