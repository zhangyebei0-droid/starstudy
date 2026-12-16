/**
 * 图片资源集中管理。
 * 更换用户上传的明星照片时，只需替换此处引用（或改为用户图片 URL），
 * 组件与学习数据均无需改动。
 */
import heroPortrait from './hero-portrait.svg'

export const images = {
  heroPortrait,
} as const
