import { useEffect, useMemo } from 'react'
import { CanvasTexture, LinearFilter, SRGBColorSpace } from 'three'

type TextSpriteProps = {
  text: string
  position: [number, number, number]
  /** Height of the label in world units. */
  height?: number
  color?: string
}

const FONT_PX = 48
const PADDING_PX = 16

function createTextTexture(text: string, color: string) {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  const font = `500 ${FONT_PX}px 'Geist Variable', system-ui, sans-serif`
  let width = text.length * FONT_PX * 0.6
  if (ctx) {
    ctx.font = font
    width = ctx.measureText(text).width
  }
  canvas.width = Math.ceil(width + PADDING_PX * 2)
  canvas.height = FONT_PX + PADDING_PX * 2
  if (ctx) {
    // Resizing the canvas resets the context state.
    ctx.font = font
    ctx.fillStyle = color
    ctx.textBaseline = 'middle'
    ctx.fillText(text, PADDING_PX, canvas.height / 2)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.minFilter = LinearFilter
  return { texture, aspect: canvas.width / canvas.height }
}

/**
 * A camera-facing text label rendered from a canvas texture. Unlike drei's `<Html>`,
 * it lives entirely in WebGL, so it costs no DOM layout or extra React roots per frame.
 */
export function TextSprite({ text, position, height = 0.45, color = '#9aa4b2' }: TextSpriteProps) {
  const { texture, aspect } = useMemo(() => createTextTexture(text, color), [text, color])
  useEffect(() => () => texture.dispose(), [texture])

  return (
    <sprite position={position} scale={[height * aspect, height, 1]}>
      <spriteMaterial map={texture} transparent depthWrite={false} />
    </sprite>
  )
}
