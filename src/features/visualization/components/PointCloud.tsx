import { useEffect, useMemo } from 'react'
import { BufferAttribute, BufferGeometry, CanvasTexture, SRGBColorSpace } from 'three'

type PointCloudProps = {
  /** Flat `[x, y, z, …]` positions in world units. */
  positions: Float32Array
  /** Flat `[r, g, b, …]` colors in 0–1. Must have the same length as `positions`. */
  colors: Float32Array
  size?: number
}

/** A soft round sprite so points render as discs instead of squares. */
function createDiscTexture(): CanvasTexture {
  const px = 64
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = px
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const gradient = ctx.createRadialGradient(px / 2, px / 2, 0, px / 2, px / 2, px / 2)
    gradient.addColorStop(0, 'rgba(255,255,255,1)')
    gradient.addColorStop(0.7, 'rgba(255,255,255,1)')
    gradient.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, px, px)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

/**
 * Renders any number of points in a single draw call. It knows nothing about the domain
 * model — callers pass prepared typed arrays, so React re-renders only when buffers change.
 */
export function PointCloud({ positions, colors, size = 0.09 }: PointCloudProps) {
  const geometry = useMemo(() => {
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(positions, 3))
    g.setAttribute('color', new BufferAttribute(colors, 3))
    g.computeBoundingSphere()
    return g
  }, [positions, colors])

  const texture = useMemo(() => createDiscTexture(), [])

  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => texture.dispose(), [texture])

  return (
    <points geometry={geometry}>
      <pointsMaterial
        size={size}
        map={texture}
        vertexColors
        sizeAttenuation
        transparent
        alphaTest={0.4}
        depthWrite={false}
      />
    </points>
  )
}
