export const lensDisplacement = 18

export function makeCapsuleMap(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) return undefined

  const image = context.createImageData(width, height)
  const radius = Math.min(width, height) / 2
  const bevel = Math.min(10, radius * 0.53)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      // Distance and direction from the capsule's horizontal center line.
      const dx = x + 0.5 - Math.max(radius, Math.min(x + 0.5, width - radius))
      const dy = y + 0.5 - height / 2
      const distance = Math.hypot(dx, dy)
      const depth = radius - distance
      const bend = distance && depth > 0 && depth < bevel
        ? (1 - depth / bevel) ** 2 * Math.min(depth / 1.1, 1) / distance
        : 0
      const index = (y * width + x) * 4
      image.data[index] = 128 - dx * bend * 123
      image.data[index + 1] = 128 - dy * bend * 123
      image.data[index + 3] = 255
    }
  }
  context.putImageData(image, 0, 0)
  return canvas.toDataURL()
}
