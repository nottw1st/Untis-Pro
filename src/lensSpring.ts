export type LensPose = [left: number, top: number, width: number, height: number, lightX: number, lightY: number]

export function resistLensPull(distance: number, limit: number) {
  return distance / (1 + Math.abs(distance) / limit)
}

export function stretchLens(top: number, height: number, pull: number, railHeight: number) {
  const pressedGrowth = Math.max(0, railHeight + 10 - height)
  const growth = pressedGrowth + resistLensPull(Math.abs(pull), 48) * .72
  return [top - growth / 2, height + growth] as const
}

export function createLensSpring(paint: (pose: LensPose) => void) {
  let pose: LensPose = [0, 0, 0, 0, 50, 0]
  let target = pose
  const velocity: LensPose = [0, 0, 0, 0, 0, 0]
  let frame = 0
  let lastTime = 0

  function stop() {
    cancelAnimationFrame(frame)
    frame = 0
    lastTime = 0
    velocity.fill(0)
  }

  function tick(time: number) {
    let remaining = lastTime ? Math.min((time - lastTime) / 1000, .032) : 1 / 120
    lastTime = time
    // Small integration steps keep the rebound stable on slower frames.
    while (remaining > 0) {
      const step = Math.min(remaining, 1 / 120)
      for (let i = 0; i < pose.length; i++) {
        velocity[i] += (360 * (target[i] - pose[i]) - 21 * velocity[i]) * step
        pose[i] += velocity[i] * step
      }
      remaining -= step
    }
    if (pose.every((value, i) => Math.abs(value - target[i]) < .05 && Math.abs(velocity[i]) < .25)) {
      stop()
      pose = [...target]
      paint(pose)
      return
    }
    paint(pose)
    frame = requestAnimationFrame(tick)
  }

  return {
    press() {
      // A quick tap can end before the first frame. Keep its impulse centered.
      velocity[1] -= 210
      velocity[3] += 420
    },
    move(next: LensPose, immediate = false) {
      target = next
      if (immediate || !pose[2]) {
        stop()
        pose = [...target]
        paint(pose)
      } else if (!frame && pose.some((value, i) => Math.abs(value - target[i]) >= .05 || velocity[i] !== 0)) {
        frame = requestAnimationFrame(tick)
      }
    },
    stop,
  }
}
