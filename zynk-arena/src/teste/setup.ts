import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'

beforeEach(() => {
  localStorage.clear()
  // O jsdom não desenha nem abre janelas modais: basta marcar como aberto.
  HTMLDialogElement.prototype.showModal = function () { this.open = true }
  HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new Event('close')) }
  HTMLCanvasElement.prototype.getContext = (() => null) as never
  Element.prototype.scrollIntoView = () => {}
  window.scrollTo = (() => {}) as never
})
afterEach(cleanup)
