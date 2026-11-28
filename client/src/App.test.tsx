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

const saved = () => JSON.parse(localStorage.getItem(key) ?? '[]') as typeof older[]

test.each(['click', 'Enter'])('adds one task using %s and resets focus', async method => {
  seed()
  const write = vi.spyOn(Storage.prototype, 'setItem')
  const user = userEvent.setup()
  render(<App />)
  await user.type(field(), 'First')
  if (method === 'click') await user.click(add())
  else await user.keyboard('{Enter}')
  expect(write).toHaveBeenCalledTimes(1)
  expect(saved()).toEqual([{ id: expect.any(String), title: 'First' }, newer, older])
  expect(rows()).toEqual(['First', newer.title, older.title])
  expect(field().value).toBe('')
  expect(document.activeElement).toBe(field())
})

test.each([
  ['   ', 'Enter a task title.'],
  [' ' + 'x'.repeat(121) + ' ', 'Use 120 characters or fewer.'],
])('preserves the draft and storage for invalid input', async (title, error) => {
  seed()
  const value = localStorage.getItem(key)
  const user = userEvent.setup()
  render(<App />)
  await user.type(field(), title)
  await user.click(add())
  const alert = screen.getByRole('alert')
  expect(alert.textContent).toBe(error)
  expect(field().getAttribute('aria-describedby')).toBe(alert.id)
  expect(field().value).toBe(title)
  expect(localStorage.getItem(key)).toBe(value)
  expect(rows()).toEqual([newer.title, older.title])
})

test('trims and stores the maximum title length', async () => {
  const user = userEvent.setup()
  render(<App />)
  const title = 'x'.repeat(120)
  await user.type(field(), ' ' + title + ' {Enter}')
  expect(saved().map(task => task.title)).toEqual([title])
})

test('stores duplicate titles with distinct IDs and restores them across mounts', async () => {
  const user = userEvent.setup()
  const view = render(<App />)
  await user.type(field(), 'Same{Enter}Different{Enter}Same{Enter}')
  const records = saved()
  expect(new Set(records.map(task => task.id)).size).toBe(3)
  expect(rows()).toEqual(['Same', 'Different', 'Same'])
  view.unmount()
  render(<App />)
  expect(rows()).toEqual(['Same', 'Different', 'Same'])
  expect(saved()).toEqual(records)
})

test('retains the raw draft and list when a write fails and saves once on retry', async () => {
  seed()
  const original = localStorage.getItem(key)
  const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
    throw new DOMException('Storage full', 'QuotaExceededError')
  })
  const user = userEvent.setup()
  render(<App />)
  await user.type(field(), '  Retry me  ')
  await user.click(add())
  expect(screen.getByRole('alert').textContent).toBe("Couldn't save the task. Try again.")
  expect(field().value).toBe('  Retry me  ')
  expect(rows()).toEqual([newer.title, older.title])
  expect(localStorage.getItem(key)).toBe(original)
  await user.click(add())
  expect(write).toHaveBeenCalledTimes(2)
  expect(saved()).toEqual([{ id: expect.any(String), title: 'Retry me' }, newer, older])
  expect(rows()).toEqual(['Retry me', newer.title, older.title])
  expect(screen.queryByRole('alert')).toBeNull()
  expect(field().value).toBe('')
  expect(document.activeElement).toBe(field())
})
