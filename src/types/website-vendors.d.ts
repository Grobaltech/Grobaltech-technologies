declare module 'wow.js' {
  interface WOWOptions {
    boxClass?: string
    animateClass?: string
    offset?: number
    mobile?: boolean
    live?: boolean
    callback?: (box: HTMLElement) => void
    scrollContainer?: string | null
  }

  export default class WOW {
    constructor(options?: WOWOptions)
    init(): void
    stop(): void
    sync(element?: HTMLElement): void
    show(box: HTMLElement): void
  }
}

declare module 'owl.carousel' {
  interface OwlCarouselOptions {
    items?: number
    margin?: number
    loop?: boolean
    center?: boolean
    mouseDrag?: boolean
    touchDrag?: boolean
    pullDrag?: boolean
    freeDrag?: boolean
    stagePadding?: number
    merge?: boolean
    mergeFit?: boolean
    autoWidth?: boolean
    startPosition?: number | string
    rtl?: boolean
    smartSpeed?: number
    fluidSpeed?: boolean | number
    dragEndSpeed?: boolean | number
    autoplay?: boolean | number
    autoplayTimeout?: number
    autoplayHoverPause?: boolean
    autoplaySpeed?: boolean | number
    nav?: boolean
    navText?: string[] | HTMLElement[]
    navSpeed?: boolean | number
    navElement?: string
    navContainer?: string | boolean
    navContainerClass?: string
    navClass?: string[]
    slideBy?: number | string
    dots?: boolean
    dotsEach?: number | boolean
    dotsData?: boolean
    dotsSpeed?: boolean | number
    dotsContainer?: string | boolean
    responsive?: Record<number, Partial<OwlCarouselOptions>>
    responsiveRefreshRate?: number
    responsiveBaseElement?: HTMLElement
    video?: boolean
    videoHeight?: number | boolean
    videoWidth?: number | boolean
    animateOut?: string | boolean
    animateIn?: string | boolean
    fallbackEasing?: string
    info?: (info: any, event: Event) => void
    nestedItemSelector?: string
    itemElement?: string
    stageElement?: string
    checkVisible?: boolean
    // Callbacks
    onInitialize?: (event: Event) => void
    onInitialized?: (event: Event) => void
    onResize?: (event: Event) => void
    onResized?: (event: Event) => void
    onRefresh?: (event: Event) => void
    onRefreshed?: (event: Event) => void
    onDrag?: (event: Event) => void
    onDragged?: (event: Event) => void
    onTranslate?: (event: Event) => void
    onTranslated?: (event: Event) => void
    onChange?: (event: Event) => void
    onChanged?: (event: Event) => void
    onLoadLazy?: (event: Event) => void
    onLoadedLazy?: (event: Event) => void
    onPlayVideo?: (event: Event) => void
    onStopVideo?: (event: Event) => void
  }

  interface JQuery {
    owlCarousel(options?: OwlCarouselOptions): JQuery
    owlCarousel(method: string, ...args: any[]): JQuery
  }
}
