/** Gap between an anchored point and its floating element, CSS px. */
export const ANCHOR_OFFSET_PX = 14
/** Minimum distance kept from the container's top and bottom edges, CSS px. */
const EDGE_PX = 4

type Size = { width: number; height: number }

/**
 * Top-left corner for an element of `box` size floating next to `point` inside a container
 * of `container` size: above and to the right of the point, flipped to the left when it
 * would overflow the right edge, and clamped vertically to stay inside.
 */
export function placeBeside(
  point: { x: number; y: number },
  box: Size,
  container: Size,
  offset = ANCHOR_OFFSET_PX,
): { left: number; top: number } {
  const left =
    point.x + offset + box.width > container.width ? point.x - offset - box.width : point.x + offset
  const top = Math.min(
    Math.max(point.y - box.height - offset, EDGE_PX),
    container.height - box.height - EDGE_PX,
  )
  return { left, top }
}
