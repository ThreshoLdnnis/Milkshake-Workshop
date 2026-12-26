// 在项目根目录运行 node studio/check.mjs。只读检查，不需要 ffprobe。
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const ffmpeg = process.env.FFMPEG || 'ffmpeg'
const flavours = { avocado: '牛油果', mango: '芒果', strawberry: '草莓' }
const clips = Array.from({ length: 7 }, (_, i) => (i + 1) + '.mp4')

function check(file) {
  const path = fileURLToPath(new URL('../media/' + file, import.meta.url))
  if (!existsSync(path)) return ['找不到文件']

  // 完整解码到空输出，避免仅凭文件头判断中途截断的视频。
  const { error, status, stdout, stderr } = spawnSync(ffmpeg, [
    '-hide_banner', '-nostdin', '-nostats', '-xerror', '-i', path,
    '-map', '0:v:0', '-progress', 'pipe:1', '-f', 'null', '-'
  ], { encoding: 'utf8', windowsHide: true })
  if (error) {
    console.error('无法启动 FFmpeg，请检查 PATH 或 FFMPEG 环境变量。', error.code)
    process.exit(1)
  }
  if (status !== 0) return ['解码失败', stderr.trim().split(/\r?\n/).at(-1)]

  // 输出也包含视频流描述，读取输入部分才能判断源编码和音轨。
  const input = stderr.split('Stream mapping:')[0]
  const video = input.match(/^\s*Stream #.*?Video: (.+)$/m)?.[1] || ''
  const frames = Number([...stdout.matchAll(/^frame=\s*(\d+)/gm)].at(-1)?.[1])
  const thumbnail = file.endsWith('.webp')
  const expected = thumbnail ? '270x280' : '1920x1080'
  const issues = []
  if (!video.includes(' ' + expected + ',')) issues.push('分辨率应为 ' + expected)
  if (/^\s*Stream #.*?Audio:/m.test(input)) issues.push('包含音轨')
  if (thumbnail) {
    if (!video.startsWith('webp') || frames !== 1) issues.push('缩略图应为一张静态 WebP')
  } else {
    if (!video.startsWith('h264')) issues.push('编码应为 H.264')
    if (!/\s25(?:\.0+)? fps\b/.test(video)) issues.push('帧率应为 25 fps')
    if (!input.includes('Duration: 00:00:04.24')) issues.push('时长应为 4.24 秒')
    if (frames !== 106) issues.push('应有 106 帧，实际解码 ' + frames + ' 帧')
  }
  return issues
}

let failed = 0
for (const [dir, label] of Object.entries(flavours)) {
  const before = failed
  for (const name of [...clips, 'taste.webp']) {
    const file = dir + '/' + name
    const issues = check(file)
    if (issues.length) {
      console.error('未通过', file, issues.join('，'))
      failed++
    }
  }
  if (before === failed) console.log(label, '7 段视频和 1 张缩略图均通过')
}
if (failed) {
  console.error('共有 ' + failed + ' 个文件需要检查。')
  process.exitCode = 1
} else {
  console.log('全部通过。21 段 H.264 视频均为 1920×1080、25 fps、4.24 秒、无音轨，3 张 WebP 均为 270×280。')
}
