// Safari before 15.4 has no pop-up dialogs. There they open as a plain sheet, without the dark backdrop.

export function showDialog(element) {
  if (element.open) return
  // The page keeps its width while the pop-up hides its scroll bar
  const page = document.documentElement
  page.style.setProperty('--scroll-bar', `${window.innerWidth - page.clientWidth}px`)
  if (element.showModal) element.showModal()
  else element.setAttribute('open', '')
}

export function hideDialog(element) {
  if (element.close) element.close()
  else element.removeAttribute('open')
}
