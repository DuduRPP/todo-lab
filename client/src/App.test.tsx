// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from './App'

const key = 'todo-lab.tasks.v1'
const older = { id: 'older', title: 'Older task' }
const newer = { id: 'newer', title: 'Newer task' }
const rows = () => screen.queryAllByRole('listitem').map(row => row.textContent)
const field = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Task title' })
const add = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Add task' })
const seed = () => localStorage.setItem(key, JSON.stringify([newer, older]))

beforeEach(() => localStorage.clear())
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

test('restores the saved order on mount and remount', () => {
  seed()
  const view = render(<App />)
  expect(rows()).toEqual([newer.title, older.title])
  view.unmount()
  render(<App />)
  expect(rows()).toEqual([newer.title, older.title])
})

test('shows the empty state for a missing key', () => {
  render(<App />)
  expect(screen.getByText('No tasks yet')).toBeTruthy()
})

test.each(['malformed', 'invalid record', 'read exception'])('recovers from %s', async failure => {
  seed()
  if (failure === 'read exception') {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementationOnce(() => { throw new Error() })
  } else {
    localStorage.setItem(key, failure === 'malformed' ? '{' : '[{}]')
  }
  const original = failure === 'read exception' ? JSON.stringify([newer, older]) : localStorage.getItem(key)
  const write = vi.spyOn(Storage.prototype, 'setItem')
  const user = userEvent.setup()
  render(<App />)
  expect(screen.getByRole('alert').textContent).toBe("Couldn't load your tasks.")
  expect(field().disabled).toBe(true)
  expect(add().disabled).toBe(true)
  await user.click(add())
  expect(write).not.toHaveBeenCalled()
  expect(localStorage.getItem(key)).toBe(original)
  seed()
  await user.click(screen.getByRole('button', { name: 'Retry loading' }))
  expect(rows()).toEqual([newer.title, older.title])
  expect(add().disabled).toBe(false)
})
