import { t } from './language'
import { createContext, useContext, useMemo, type PointerEvent, type ReactNode, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { createLensSpring, resistLensPull, stretchLens, type LensPose } from './lensSpring'
import { listenForTouchDrag } from './touchDrag'
import { createWaterLens } from './waterLens'

type Item<T extends string> = { tab: T; label: string }
type Segment<T> = { tab: T; left: number; top: number; width: number; height: number }
type Drag<T> = { pointerId: number | null; x: number; y: number; segment: Segment<T>; railHeight: number; moved: boolean; canPull: boolean }
const lensProperties = ['--lens-x', '--lens-y', '--lens-width', '--lens-height', '--lens-light-x', '--lens-light-y']

export const GlassEnabled = createContext(true)

export function LiquidOptions<T extends string>({ label, options, selected, onSelect }: {
  label: string
  options: readonly (readonly [T, string])[]
  selected: T
  onSelect: (value: T) => void
}) {
  const glass = useContext(GlassEnabled)
  // Keep the lens and its texture across renders while labels and order stay the same.
  const key = JSON.stringify(options)
  const items = useMemo(() => (JSON.parse(key) as [T,string][]).map(([tab,label])=>({tab,label})), [key])
  return <div className="option-scroll"><LiquidNavigation items={items} selected={selected}
    glass={glass} groupLabel={label} onSelect={onSelect}/></div>
}

export function LiquidNavigation<T extends string>({ items, selected, glass, icon, groupLabel, onSelect }: {
  items: Item<T>[]
  selected: T
  glass: boolean
  icon?: (tab: T) => ReactNode
  groupLabel?: string
  onSelect: (tab: T) => void
}) {
  const nav = useRef<HTMLElement>(null)
  const water = useRef<HTMLCanvasElement>(null)
  const optics = useRef<ReturnType<typeof createWaterLens>>(undefined)
  const lastPose = useRef<LensPose>(null)
  const buttons = useRef(new Map<T, HTMLButtonElement>())
  const segments = useRef<Segment<T>[]>([])
  const drag = useRef<Drag<T> | null>(null)
  const spring = useRef<ReturnType<typeof createLensSpring>>(null)
  const reduceMotion = useRef<MediaQueryList>(null)
  const skipClick = useRef(false)
  const [hoverTab, setHoverTab] = useState<T | null>(null)

  function position(segment: Segment<T>, pose?: LensPose) {
    const extra = glass ? 4 : 0
    spring.current?.move(pose ?? [segment.left, segment.top - extra / 2, segment.width, segment.height + extra, 45, 0],
      !glass || reduceMotion.current?.matches)
  }

  useLayoutEffect(() => {
    const rail = nav.current
    if (!rail) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const animation = createLensSpring(pose => {
      lastPose.current = pose
      lensProperties.forEach((property, i) => {
        rail.style.setProperty(property, `${pose[i].toFixed(2)}${i < 4 ? 'px' : '%'}`)
      })
      optics.current?.paint(pose, Boolean(drag.current?.moved) && !motion.matches)
    })
    spring.current = animation
    reduceMotion.current = motion
    return () => animation.stop()
  }, [])

  useLayoutEffect(() => {
    const rail = nav.current
    const canvas = water.current
    if (!rail || !canvas || !glass) return
    const sync = () => {
      const lens = optics.current
      if (!lens) return
      lens.sync(rail, buttons.current.values())
      if (lastPose.current) lens.paint(lastPose.current, Boolean(drag.current?.moved) && !reduceMotion.current?.matches)
    }
    const open = () => {
      optics.current = createWaterLens(canvas)
      rail.toggleAttribute('data-refraction', Boolean(optics.current))
      sync()
    }
    const lose = (event: Event) => {
      event.preventDefault()
      optics.current = undefined
      rail.removeAttribute('data-refraction')
    }
    canvas.addEventListener('webglcontextlost', lose)
    canvas.addEventListener('webglcontextrestored', open)
    open()
    const palette = new MutationObserver(sync)
    palette.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    const layout = new ResizeObserver(sync)
    layout.observe(rail)
    buttons.current.forEach(button => layout.observe(button))
    return () => {
      layout.disconnect()
      palette.disconnect()
      canvas.removeEventListener('webglcontextlost', lose)
      canvas.removeEventListener('webglcontextrestored', open)
      optics.current?.dispose()
      optics.current = undefined
      rail.removeAttribute('data-refraction')
    }
  }, [glass, items])

  useLayoutEffect(() => {
    const rail = nav.current
    if (!rail) return
    const measure = () => {
      const box = rail.getBoundingClientRect()
      segments.current = items.flatMap(({ tab }) => {
        const button = buttons.current.get(tab)?.getBoundingClientRect()
        return button ? [{ tab, left: button.left - box.left - rail.clientLeft,
          top: button.top - box.top - rail.clientTop, width: button.width, height: button.height }] : []
      })
      if (drag.current) return
      const segment = segments.current.find(item => item.tab === selected)
      if (segment) position(segment)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(rail)
    buttons.current.forEach(button => observer.observe(button))
    return () => observer.disconnect()
  }, [items, selected, glass])

  function start(target: EventTarget | null, x: number, y: number, pointerId: number | null) {
    if (drag.current || !(target instanceof Element)) return false
    skipClick.current = false
    const button = target.closest('button')
    const segment = segments.current.find(item => buttons.current.get(item.tab) === button)
    if (!segment) return false
    const scroller = groupLabel && nav.current?.parentElement
    if (pointerId === null && scroller && scroller.scrollWidth > scroller.clientWidth && segment.tab !== selected) return false
    const canPull = glass && !reduceMotion.current?.matches && segment.tab === selected
    const railHeight = nav.current?.offsetHeight ?? segment.height
    drag.current = { pointerId, x, y, segment, railHeight, moved: false, canPull }
    if (glass && !reduceMotion.current?.matches) {
      const [top, height] = stretchLens(segment.top, segment.height, 0, railHeight)
      spring.current?.press()
      position(segment, [segment.left - 4, top, segment.width + 8, height, 45, 0])
    }
    return true
  }

  function dragPosition(gesture: Drag<T>, clientX: number) {
    const segmentsInOrder = segments.current
    const first = segmentsInOrder[0]
    const last = segmentsInOrder.at(-1)
    if (!first || !last) return { x: gesture.segment.left, target: gesture.segment }
    const requestedX = gesture.segment.left + clientX - gesture.x
    const x = Math.max(first.left, Math.min(requestedX, last.left + last.width - gesture.segment.width))
    const center = x + gesture.segment.width / 2
    const distance = (segment: Segment<T>) => Math.abs(center - segment.left - segment.width / 2)
    const target = segmentsInOrder.reduce((best, segment) => distance(segment) < distance(best) ? segment : best)
    return { x, overflow: requestedX - x, target }
  }

  function move(pointerId: number | null, clientX: number, clientY: number, capture?: () => void) {
    const gesture = drag.current
    if (!gesture || gesture.pointerId !== pointerId) return false
    if (!gesture.moved) {
      const horizontal = Math.abs(clientX - gesture.x)
      const vertical = Math.abs(clientY - gesture.y)
      if (!gesture.canPull && vertical >= 6 && vertical >= horizontal) return finish(pointerId)
      if (gesture.canPull ? Math.max(horizontal, vertical) < 5 : horizontal < 6 || horizontal <= vertical) return false
      gesture.moved = true
      skipClick.current = true
      capture?.()
      if (lastPose.current && !reduceMotion.current?.matches) optics.current?.paint(lastPose.current, true)
    }
    const { x, overflow = 0, target } = dragPosition(gesture, clientX)
    const segment = gesture.segment
    if (glass && !reduceMotion.current?.matches) {
      const pullY = resistLensPull(clientY - gesture.y, 52)
      const pullX = resistLensPull(overflow, 24)
      const [top, height] = stretchLens(segment.top, segment.height, clientY - gesture.y, gesture.railHeight)
      const stretchX = 8 + resistLensPull(Math.abs(clientX - gesture.x), 18) * .65 - (height - gesture.railHeight - 10) * .47
      position(segment, [x + pullX - stretchX / 2, top,
        segment.width + stretchX, height, 45 + resistLensPull(clientX - gesture.x, 33), 4 + pullY * .30])
    } else {
      const extra = glass ? 4 : 0
      position(segment, [x, segment.top - extra / 2, segment.width, segment.height + extra, 45, 0])
    }
    setHoverTab(target.tab)
    return true
  }

  function finish(pointerId: number | null, clientX?: number) {
    const gesture = drag.current
    if (!gesture || gesture.pointerId !== pointerId) return false
    drag.current = null
    if (!gesture.moved) {
      const active = segments.current.find(item => item.tab === selected)
      if (active) position(active)
      return false
    }
    if (lastPose.current) optics.current?.paint(lastPose.current, false)
    const target = clientX === undefined ? segments.current.find(item => item.tab === selected) : dragPosition(gesture, clientX).target
    setHoverTab(null)
    if (target) {
      position(target)
      if (clientX !== undefined && target.tab !== selected) onSelect(target.tab)
    }
    return true
  }

  const startTouch = useEffectEvent((target: EventTarget, x: number, y: number) => start(target, x, y, null))
  const moveTouch = useEffectEvent((x: number, y: number) => move(null, x, y))
  const finishTouch = useEffectEvent((x?: number) => finish(null, x))

  useEffect(() => {
    const rail = nav.current
    if (rail) return listenForTouchDrag(rail, {
      start: (target, x, y) => startTouch(target, x, y),
      move: (x, y) => moveTouch(x, y),
      finish: x => finishTouch(x),
    })
  }, [])

  function movePointer(event: PointerEvent<HTMLElement>) {
    if (event.pointerType === 'touch') return
    if (drag.current) {
      move(event.pointerId, event.clientX, event.clientY, () => event.currentTarget.setPointerCapture(event.pointerId))
      return
    }
    if (glass && event.pointerType === 'mouse' && !event.buttons && !reduceMotion.current?.matches) {
      const segment = segments.current.find(item => item.tab === selected)
      const button = buttons.current.get(selected)
      const box = button?.getBoundingClientRect()
      if (!segment || !box) return
      const x = (event.clientX - box.left) / box.width
      const y = (event.clientY - box.top) / box.height
      if (x >= 0 && x <= 1 && y >= 0 && y <= 1) {
        position(segment, [segment.left - 6 + (x - .5) * 10, segment.top - 7,
          segment.width + 12, segment.height + 14, 12 + x * 76, -5 + y * 18])
      } else {
        position(segment)
      }
    }
  }

  return <nav ref={nav} className={groupLabel ? 'app-nav option-rail' : 'app-nav'} role={groupLabel ? 'group' : undefined} aria-label={groupLabel ?? t("Hauptnavigation")} data-dragging={hoverTab !== null}
    onPointerDown={event => {
      if (event.pointerType !== 'touch' && event.button === 0 && event.isPrimary) {
        start(event.target, event.clientX, event.clientY, event.pointerId)
      }
    }}
    onPointerMove={movePointer} onPointerUp={event => finish(event.pointerId, event.clientX)}
    onPointerLeave={event => {
      if (drag.current?.moved || drag.current?.pointerId === null) return
      finish(event.pointerId)
      const segment = segments.current.find(item => item.tab === selected)
      if (segment) position(segment)
    }}
    onPointerCancel={event => finish(event.pointerId)} onLostPointerCapture={event => finish(event.pointerId)}
    onClickCapture={event => {
      if (!skipClick.current || event.detail === 0) return
      skipClick.current = false
      event.preventDefault()
      event.stopPropagation()
    }}>
    <span className="nav-thumb" aria-hidden="true" />
    {glass && <canvas ref={water} className="nav-water" aria-hidden="true" />}
    {items.map(({ tab, label }) => <button key={tab} type="button"
      ref={button => { if (button) buttons.current.set(tab, button); else buttons.current.delete(tab) }}
      className={tab === (hoverTab ?? selected) ? 'active' : ''} aria-current={!groupLabel && tab === selected ? 'page' : undefined}
      aria-pressed={groupLabel ? selected===tab : undefined}
      onClick={() => onSelect(tab)}>{icon?.(tab)}<span>{t(label)}</span></button>)}
  </nav>
}
