import '@testing-library/jest-dom'

function reportLostFocusLikeBrowsers(event: FocusEvent) {
  if (event.relatedTarget === document) {
    Object.defineProperty(event, 'relatedTarget', { value: null })
  }
}

for (const type of ['blur', 'focusout'] as const) {
  window.addEventListener(type, reportLostFocusLikeBrowsers, true)
}
