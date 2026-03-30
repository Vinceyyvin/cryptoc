import { useEffect } from 'react'

let lockCount = 0
let savedScrollY = 0

const lockBodyScroll = () => {
  if (typeof window === 'undefined') return

  if (lockCount === 0) {
    savedScrollY = window.scrollY || window.pageYOffset || 0
    document.body.style.position = 'fixed'
    document.body.style.top = `-${savedScrollY}px`
    document.body.style.left = '0'
    document.body.style.right = '0'
    document.body.style.width = '100%'
    document.body.style.overflow = 'hidden'
  }

  lockCount += 1
}

const unlockBodyScroll = () => {
  if (typeof window === 'undefined') return
  if (lockCount === 0) return

  lockCount -= 1

  if (lockCount === 0) {
    const scrollY = Math.abs(parseInt(document.body.style.top || '0', 10)) || savedScrollY

    document.body.style.position = ''
    document.body.style.top = ''
    document.body.style.left = ''
    document.body.style.right = ''
    document.body.style.width = ''
    document.body.style.overflow = ''

    window.scrollTo(0, scrollY)
  }
}

const useBodyScrollLock = (isLocked) => {
  useEffect(() => {
    if (!isLocked) return undefined

    lockBodyScroll()

    return () => {
      unlockBodyScroll()
    }
  }, [isLocked])
}

export default useBodyScrollLock
