export function listenForTouchDrag(rail: HTMLElement, handlers: {
  start: (target: EventTarget, x: number, y: number) => boolean
  move: (x: number, y: number) => boolean
  finish: (x?: number) => boolean
}) {
  let touchId: number | null = null
  const changedTouch = (event: TouchEvent) => Array.from(event.changedTouches).find(touch => touch.identifier === touchId)

  function cancel() {
    if (touchId === null) return
    touchId = null
    handlers.finish()
  }

  function start(event: TouchEvent) {
    if (event.touches.length !== 1) return cancel()
    const touch = event.changedTouches[0]
    if (touch && handlers.start(touch.target, touch.clientX, touch.clientY)) touchId = touch.identifier
  }

  function move(event: TouchEvent) {
    if (event.touches.length !== 1) return cancel()
    const touch = changedTouch(event)
    if (touch && handlers.move(touch.clientX, touch.clientY) && event.cancelable) event.preventDefault()
  }

  function end(event: TouchEvent) {
    const touch = changedTouch(event)
    if (!touch) return
    touchId = null
    if (handlers.finish(touch.clientX) && event.cancelable) event.preventDefault()
  }

  function cancelTouch(event: TouchEvent) {
    if (changedTouch(event)) cancel()
  }

  // Safari needs a non-passive touch listener to cancel scrolling once a horizontal drag starts.
  rail.addEventListener('touchstart', start, { passive: true })
  rail.addEventListener('touchmove', move, { passive: false })
  rail.addEventListener('touchend', end, { passive: false })
  rail.addEventListener('touchcancel', cancelTouch)
  return () => {
    rail.removeEventListener('touchstart', start)
    rail.removeEventListener('touchmove', move)
    rail.removeEventListener('touchend', end)
    rail.removeEventListener('touchcancel', cancelTouch)
  }
}
