import type { SVGProps } from 'react'

/** Line icons drawn to match the reference screens (24px grid, 1.8 stroke). */
const PATHS = {
  home: 'M3 10.5 12 3l9 7.5M5.5 9v11h4.5v-6h4v6h4.5V9',
  camera: 'M4 8h3l1.6-2.4h6.8L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Zm8 2.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z',
  books: 'M4 6.5C4 5 5 4 6.5 4H19v5H6.5C5 9 4 8 4 6.5Zm0 0v4C4 12 5 13 6.5 13H20v5H6.5C5 18 4 17 4 15.5v-5M10 18v3l1.5-1 1.5 1v-3',
  globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 0c2.6 2.4 3.9 5.4 3.9 9s-1.3 6.6-3.9 9m0-18C9.4 5.4 8.1 8.4 8.1 12s1.3 6.6 3.9 9M3.5 9h17M3.5 15h17',
  arrowLeft: 'M20 12H4m6-6-6 6 6 6',
  arrowRight: 'M4 12h16m-6-6 6 6-6 6',
  chevronRight: 'm9 5 7 7-7 7',
  chevronLeft: 'm15 5-7 7 7 7',
  chevronDown: 'm5 9 7 7 7-7',
  video: 'M3 7a1 1 0 0 1 1-1h11a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7Zm13 3.5 5-3v9l-5-3',
  mic: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Zm-6 9a6 6 0 0 0 12 0M12 18v3',
  flip: 'M4 8h3l1.6-2.4h6.8L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Zm4.5 6.5a3.5 3.5 0 0 0 6.3 1.6M15.5 12.5a3.5 3.5 0 0 0-6.3-1.6M15 16.5h1.2V15.3M9 10.5H7.8v1.2',
  play: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm-2 5.5v7l6-3.5-6-3.5Z',
  book: 'M3 5.5c3-1 6-1 9 1 3-2 6-2 9-1v13c-3-1-6-1-9 1-3-2-6-2-9-1v-13ZM12 6.5v13',
  pot: 'M4 11h16v5a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-5Zm-2 0h20M9 4c-.8.8-.8 1.7 0 2.5S9.8 8.2 9 9m3-5c-.8.8-.8 1.7 0 2.5s.8 1.7 0 2.5m3-5c-.8.8-.8 1.7 0 2.5s.8 1.7 0 2.5',
  bowl: 'M3 11h18a9 9 0 0 1-18 0Zm9-1 6-6m-4.5 1.5L19 11',
  question: 'M4 12a8 8 0 1 1 3.6 6.7L4 20l1.2-3.4A8 8 0 0 1 4 12Zm6-2.5a2 2 0 1 1 2.8 1.8c-.6.3-.8.8-.8 1.4v.3M12 16h.01',
  alert: 'M4 12a8 8 0 1 1 3.6 6.7L4 20l1.2-3.4A8 8 0 0 1 4 12Zm8-4.5v5M12 16h.01',
  check: 'm5 12.5 4.5 4.5L19 7.5',
  bookmark: 'M6 3h12v18l-6-4.5L6 21V3Z',
  share: 'M12 15V3m0 0-4 4m4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm9 16-4-4',
  speaker: 'M4 9h4l5-4v14l-5-4H4V9Zm12.5-.5a5 5 0 0 1 0 7m2.5-9.5a8.5 8.5 0 0 1 0 12',
  list: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01',
  plus: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 5v8m-4-4h8',
  preserve: 'M6 3h9l4 4v14H6V3Zm9 0v4h4M9 10c1.5-1 3-1 4.5 0M9 13.5h5M14.5 18.5l1.8 1.8 3.2-3.2',
  wave: 'M3 12h1m3-4v8m3-11v14m3-10v6m3-9v12m3-8v4m3-1v-2',
} as const

export type IconName = keyof typeof PATHS

export function Icon({ name, className = 'h-6 w-6', ...rest }: { name: IconName } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
      {...rest}
    >
      <path d={PATHS[name]} />
    </svg>
  )
}
