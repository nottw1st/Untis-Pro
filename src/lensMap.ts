export const lensDisplacement = 24

export function makeCapsuleMap(width: number, height: number) {
  const resolution = Math.min(window.devicePixelRatio || 1, 2)
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(width * resolution)
  canvas.height = Math.ceil(height * resolution)
  const context = canvas.getContext('2d')
  if (!context) return undefined

  const image = context.createImageData(canvas.width, canvas.height)
  const radius = Math.min(width, height) / 2
  const bevel = Math.min(12, radius * 0.56)
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const sampleX = (x + .5) * width / canvas.width
      const sampleY = (y + .5) * height / canvas.height
      // Distance and direction from the capsule's horizontal center line.
      const dx = sampleX - Math.max(radius, Math.min(sampleX, width - radius))
      const dy = sampleY - height / 2
      const distance = Math.hypot(dx, dy)
      const depth = radius - distance
      const edgeMix = Math.max(0, Math.min(depth / 2.4, 1))
      const bend = distance && depth > 0 && depth < bevel
        ? (1 - depth / bevel) ** 2 * edgeMix ** 2 * (3 - 2 * edgeMix) / distance
        : 0
      const index = (y * canvas.width + x) * 4
      image.data[index] = 128 - dx * bend * 123
      image.data[index + 1] = 128 - dy * bend * 123
      image.data[index + 3] = 255
    }
  }
  context.putImageData(image, 0, 0)
  return canvas.toDataURL()
}
