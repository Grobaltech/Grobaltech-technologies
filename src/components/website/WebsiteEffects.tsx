import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import $ from 'jquery'
import 'animate.css'
import 'owl.carousel/dist/assets/owl.carousel.css'
import 'owl.carousel/dist/assets/owl.theme.default.css'

export type OwlCarouselOptions = Record<string, unknown>

type WebsiteMotionRootProps = {
  children: ReactNode
  className?: string
}

export function WebsiteMotionRoot({ children, className = '' }: WebsiteMotionRootProps) {
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!rootRef.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let cancelled = false
    let wowInstance: { init: () => void; stop?: () => void } | undefined

    void import('wow.js').then(({ default: WOW }) => {
      if (cancelled) return
      wowInstance = new WOW({
        boxClass: 'wow',
        animateClass: 'animate__animated',
        offset: 72,
        mobile: true,
        live: true,
      })
      wowInstance.init()
    }).catch((error: unknown) => {
      console.error('Unable to initialize website scroll animations:', error)
      rootRef.current?.querySelectorAll<HTMLElement>('.wow').forEach(element => { element.style.visibility = 'visible' })
    })

    return () => {
      cancelled = true
      wowInstance?.stop?.()
    }
  }, [])

  return <div ref={rootRef} className={`website-motion ${className}`}>{children}</div>
}

type OwlCarouselProps = {
  children: ReactNode
  className?: string
  options?: OwlCarouselOptions
}

const defaultOwlOptions: OwlCarouselOptions = {
  loop: true,
  margin: 22,
  nav: true,
  dots: true,
  autoplay: false,
  smartSpeed: 650,
  responsive: {
    0: { items: 1 },
    640: { items: 2 },
    1024: { items: 3 },
  },
}

export function OwlCarousel({ children, className = '', options = {} }: OwlCarouselProps) {
  const carouselRef = useRef<HTMLDivElement>(null)
  const optionsRef = useRef(options)
  optionsRef.current = options

  useEffect(() => {
    let cancelled = false
    let initialized = false
    let jquery: typeof $ | undefined

    async function initialize() {
      try {
        ;(window as Window & { jQuery?: typeof $; $?: typeof $ }).jQuery = $
        ;(window as Window & { jQuery?: typeof $; $?: typeof $ }).$ = $
        await import('owl.carousel')
        if (cancelled || !carouselRef.current) return
        jquery = $
        const carousel = $(carouselRef.current) as unknown as { owlCarousel: (settings: object) => unknown }
        carousel.owlCarousel({ ...defaultOwlOptions, ...optionsRef.current })
        initialized = true
      } catch (error) {
        console.error('Unable to initialize the school website carousel:', error)
      }
    }

    void initialize()
    return () => {
      cancelled = true
      if (initialized && carouselRef.current && jquery) {
        jquery(carouselRef.current).trigger('destroy.owl.carousel')
      }
    }
  }, [children])

  return <div ref={carouselRef} className={`owl-carousel owl-theme school-owl-carousel ${className}`}>{children}</div>
}
