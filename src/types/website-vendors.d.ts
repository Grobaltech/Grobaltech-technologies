declare module 'wow.js' {
  type WOWOptions = {
    boxClass?: string
    animateClass?: string
    offset?: number
    mobile?: boolean
    live?: boolean
  }

  export default class WOW {
    constructor(options?: WOWOptions)
    init(): void
    stop(): void
  }
}

declare module 'owl.carousel'

interface JQuery {
  owlCarousel(options?: Record<string, unknown>): JQuery
}
