const STRIP_BACKGROUND = '#FFFFFF'
const NOTICE_COLOR = '#171717'
const CREDIT_COLOR = '#525252'
const NOTICE_SIZE = 14
const CREDIT_SIZE = 11
const LINE_GAP = 6
const PADDING = 12

type ExportStrip = {
  notice: string
  credit: string
  pixelRatio: number
  fontFamily: string
}

export function mapImageWithStrip(
  source: HTMLCanvasElement,
  { notice, credit, pixelRatio, fontFamily }: ExportStrip
): string {
  const output = document.createElement('canvas')
  const context = output.getContext('2d')
  if (!context) throw new Error('Canvas 2D unavailable')

  const px = (value: number) => Math.round(value * pixelRatio)
  const stripHeight = px(PADDING * 2 + NOTICE_SIZE + LINE_GAP + CREDIT_SIZE)
  output.width = source.width
  output.height = source.height + stripHeight

  context.drawImage(source, 0, 0)
  context.fillStyle = STRIP_BACKGROUND
  context.fillRect(0, source.height, output.width, stripHeight)
  context.textAlign = 'center'
  context.textBaseline = 'top'

  const centerX = output.width / 2
  const maxWidth = output.width - px(PADDING * 2)
  const noticeY = source.height + px(PADDING)
  context.fillStyle = NOTICE_COLOR
  context.font = `600 ${px(NOTICE_SIZE)}px ${fontFamily}`
  context.fillText(notice, centerX, noticeY, maxWidth)
  context.fillStyle = CREDIT_COLOR
  context.font = `400 ${px(CREDIT_SIZE)}px ${fontFamily}`
  context.fillText(
    credit,
    centerX,
    noticeY + px(NOTICE_SIZE + LINE_GAP),
    maxWidth
  )

  return output.toDataURL('image/png')
}
