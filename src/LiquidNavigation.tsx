import { type PointerEvent, type ReactNode, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { lensDisplacement, makeCapsuleMap } from './lensMap'

type Item<T extends string> = { tab: T; label: string }
type Segment<T> = { tab: T; left: number; top: number; width: number; height: number }
type Drag<T> = { pointerId: number; x: number; y: number; segment: Segment<T>; moved: boolean }

export function LiquidNavigation<T extends string>({ items, selected, glass, icon, onSelect }: {
  items: Item<T>[]
  selected: T
  glass: boolean
  icon: (tab: T) => ReactNode
  onSelect: (tab: T) => void
}) {
  const nav = useRef<HTMLElement>(null)
  const buttons = useRef(new Map<T, HTMLButtonElement>())
  const opticalLabels = useRef(new Map<T, HTMLSpanElement>())
  const segments = useRef<Segment<T>[]>([])
  const drag = useRef<Drag<T> | null>(null)
  const skipClick = useRef(false)
  const [hoverTab, setHoverTab] = useState<T | null>(null)
  const [lensSize, setLensSize] = useState({ width: 0, height: 0 })
  const { width, height } = lensSize
  const filterId = `${useId()}-${width}-${height}`
  const map = useMemo(() => glass && width > 0 && height > 0 ? makeCapsuleMap(width, height) : undefined, [glass, width, height])

  function position(segment: Segment<T>, x = segment.left) {
    const rail = nav.current
    if (!rail) return
    rail.style.setProperty('--thumb-x', `${Math.round(x)}px`)
    rail.style.setProperty('--thumb-y', `${Math.round(segment.top)}px`)
    rail.style.setProperty('--thumb-width', `${Math.round(segment.width)}px`)
    rail.style.setProperty('--thumb-height', `${Math.round(segment.height)}px`)
  }

  function sizeLens(segment: Segment<T>) {
    const width = Math.round(segment.width)
    const height = Math.round(segment.height)
    setLensSize(size => size.width === width && size.height === height ? size : { width, height })
  }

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
      rail.style.setProperty('--rail-width', `${rail.clientWidth}px`)
      rail.style.setProperty('--rail-height', `${rail.clientHeight}px`)
      for (const { tab, left, top, width, height } of segments.current) {
        const label = opticalLabels.current.get(tab)
        if (label) Object.assign(label.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` })
      }
      if (drag.current?.moved) return
      const segment = segments.current.find(item => item.tab === selected)
      if (segment) { position(segment); sizeLens(segment) }
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(rail)
    buttons.current.forEach(button => observer.observe(button))
    return () => observer.disconnect()
  }, [items, selected])

  function start(event: PointerEvent<HTMLElement>) {
    if (event.button !== 0 || !event.isPrimary) return
    skipClick.current = false
    const button = (event.target as Element).closest('button')
    const segment = segments.current.find(item => buttons.current.get(item.tab) === button)
    if (segment) drag.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, segment, moved: false }
  }

  function dragPosition(gesture: Drag<T>, clientX: number) {
    const segmentsInOrder = segments.current
    const first = segmentsInOrder[0]
    const last = segmentsInOrder.at(-1)
    if (!first || !last) return { x: gesture.segment.left, target: gesture.segment }
    const x = Math.max(first.left, Math.min(gesture.segment.left + clientX - gesture.x,
      last.left + last.width - gesture.segment.width))
    const center = x + gesture.segment.width / 2
    const distance = (segment: Segment<T>) => Math.abs(center - segment.left - segment.width / 2)
    const target = segmentsInOrder.reduce((best, segment) => distance(segment) < distance(best) ? segment : best)
    return { x, target }
  }

  function move(event: PointerEvent<HTMLElement>) {
    const gesture = drag.current
    if (!gesture || gesture.pointerId !== event.pointerId) return
    if (!gesture.moved) {
      const horizontal = Math.abs(event.clientX - gesture.x)
      if (horizontal < 6 || horizontal < Math.abs(event.clientY - gesture.y)) return
      gesture.moved = true
      skipClick.current = true
      event.currentTarget.setPointerCapture(event.pointerId)
      sizeLens(gesture.segment)
    }
    const { x, target } = dragPosition(gesture, event.clientX)
    position(gesture.segment, x)
    setHoverTab(target.tab)
  }

  function finish(event: PointerEvent<HTMLElement>, commit: boolean) {
    const gesture = drag.current
    if (!gesture || gesture.pointerId !== event.pointerId) return
    drag.current = null
    if (!gesture.moved) return
    const target = commit ? dragPosition(gesture, event.clientX).target : segments.current.find(item => item.tab === selected)
    setHoverTab(null)
    if (target) {
      position(target)
      sizeLens(target)
      if (commit && target.tab !== selected) onSelect(target.tab)
    }
  }

  return <nav ref={nav} className="app-nav" aria-label="Hauptnavigation" data-dragging={hoverTab !== null}
    onPointerDown={start} onPointerMove={move} onPointerUp={event => finish(event, true)}
    onPointerCancel={event => finish(event, false)} onLostPointerCapture={event => finish(event, false)}
    onClickCapture={event => {
      if (!skipClick.current || event.detail === 0) return
      skipClick.current = false
      event.preventDefault()
      event.stopPropagation()
    }}>
    {map && <svg className="nav-filter" width="0" height="0" aria-hidden="true"><defs>
      <filter id={filterId} x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feImage href={map} preserveAspectRatio="none" result="bend" />
        <feDisplacementMap in="SourceGraphic" in2="bend" scale={lensDisplacement} xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </defs></svg>}
    <span className="nav-thumb" aria-hidden="true">
      <span className="nav-thumb-optics">
        <span className="nav-thumb-sample" style={map ? { filter: `url(#${filterId})` } : undefined}>
          {/* This copy is visible only through the lens. The real buttons remain interactive. */}
          <span className="nav-thumb-scene">
            {items.map(({ tab, label }) => <span key={tab} className="nav-optical-label"
              ref={node => { if (node) opticalLabels.current.set(tab, node); else opticalLabels.current.delete(tab) }}>
              {icon(tab)}<span>{label}</span>
            </span>)}
          </span>
        </span>
      </span>
    </span>
    {items.map(({ tab, label }) => <button key={tab} type="button"
      ref={button => { if (button) buttons.current.set(tab, button); else buttons.current.delete(tab) }}
      className={tab === (hoverTab ?? selected) ? 'active' : ''} aria-current={tab === selected ? 'page' : undefined}
      onClick={() => onSelect(tab)}>{icon(tab)}<span>{label}</span></button>)}
  </nav>
}
