// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from './App'
import { readTasks } from './taskStorage'

const key = 'todo-lab.tasks.v1'
const older = { id: 'older', title: 'Older task' }
const newer = { id: 'newer', title: 'Newer task' }
const rows = () => screen.queryAllByRole('listitem').map(row =>
  within(row).getByRole<HTMLInputElement>('checkbox').labels?.[0]?.textContent?.trim(),
)
const checks = () => screen.getAllByRole<HTMLInputElement>('checkbox')
const states = () => checks().map(checkbox => checkbox.checked)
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

const saved = (): unknown => JSON.parse(localStorage.getItem(key) ?? '[]')
const openSeed = [{ ...newer, completed: false }, { ...older, completed: false }]

test('completes only the clicked duplicate and reopens it with Space across remounts', async () => {
  const duplicate = { id: 'duplicate', title: newer.title }
  const records = [newer, older, duplicate]
  localStorage.setItem(key, JSON.stringify(records))
  const write = vi.spyOn(Storage.prototype, 'setItem')
  const user = userEvent.setup()

  const view = render(<App />)
  expect(states()).toEqual([false, false, false])
  const [, target] = screen.getAllByRole<HTMLInputElement>('checkbox', { name: newer.title })
  await user.click(target)
  expect(states()).toEqual([false, false, true])
  expect(saved()).toEqual([...openSeed, { ...duplicate, completed: true }])
  expect(write).toHaveBeenCalledTimes(1)
  view.unmount()

  const checkedView = render(<App />)
  expect(rows()).toEqual(records.map(task => task.title))
  expect(states()).toEqual([false, false, true])
  checks()[2].focus()
  await user.keyboard('[Space]')
  expect(states()).toEqual([false, false, false])
  expect(saved()).toEqual([...openSeed, { ...duplicate, completed: false }])
  expect(write).toHaveBeenCalledTimes(2)
  checkedView.unmount()

  render(<App />)
  expect(rows()).toEqual(records.map(task => task.title))
  expect(states()).toEqual([false, false, false])
})

test.each([false, true])('preserves the row and permits retry from completed=%s after a failed write', async completed => {
  const records = [{ ...newer, completed }, openSeed[1]]
  const original = JSON.stringify(records, null, 2)
  localStorage.setItem(key, original)
  const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
    throw new DOMException('Storage full', 'QuotaExceededError')
  })
  const user = userEvent.setup()
  const view = render(<App />)
  const checkbox = screen.getByRole('checkbox', { name: newer.title })
  const [row] = screen.getAllByRole('listitem')
  await user.click(checkbox)
  expect(within(row).getByRole('alert').textContent).toBe(
    completed ? "Couldn't reopen the task. Try again." : "Couldn't complete the task. Try again.",
  )
  expect(states()).toEqual([completed, false])
  expect(rows()).toEqual([newer.title, older.title])
  expect(localStorage.getItem(key)).toBe(original)

  await user.click(checkbox)
  expect(within(row).queryByRole('alert')).toBeNull()
  expect(write).toHaveBeenCalledTimes(2)
  expect(saved()).toEqual([{ ...newer, completed: !completed }, openSeed[1]])
  view.unmount()

  render(<App />)
  expect(states()).toEqual([!completed, false])
  expect(rows()).toEqual([newer.title, older.title])
})

test.each(['click', 'Enter'])('adds one task using %s and resets focus', async method => {
  seed()
  const write = vi.spyOn(Storage.prototype, 'setItem')
  const user = userEvent.setup()
  render(<App />)
  await user.type(field(), 'First')
  if (method === 'click') await user.click(add())
  else await user.keyboard('{Enter}')
  expect(write).toHaveBeenCalledTimes(1)
  expect(saved()).toEqual([{ id: expect.any(String), title: 'First', completed: false }, ...openSeed])
  expect(rows()).toEqual(['First', newer.title, older.title])
  expect(states()).toEqual([false, false, false])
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
  expect(saved()).toEqual([{ id: expect.any(String), title, completed: false }])
})

test('stores duplicate titles with distinct IDs and restores them across mounts', async () => {
  const user = userEvent.setup()
  const view = render(<App />)
  await user.type(field(), 'Same{Enter}Different{Enter}Same{Enter}')
  const records = readTasks()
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
  expect(saved()).toEqual([{ id: expect.any(String), title: 'Retry me', completed: false }, ...openSeed])
  expect(rows()).toEqual(['Retry me', newer.title, older.title])
  expect(screen.queryByRole('alert')).toBeNull()
  expect(field().value).toBe('')
  expect(document.activeElement).toBe(field())
})

const deleteActions = () => screen.getAllByRole('button', { name: /^Delete: / })
const deleteDialog = () => screen.getByRole('dialog', { name: 'Delete task?' })
const cancelDelete = () => within(deleteDialog()).getByRole('button', { name: 'Cancel' })
const confirmDelete = () => within(deleteDialog()).getByRole('button', { name: 'Delete permanently' })

beforeEach(() => {
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function showModal() {
      this.setAttribute('open', '')
    }
  }
  if (!HTMLDialogElement.prototype.close) {
    HTMLDialogElement.prototype.close = function close() {
      this.removeAttribute('open')
    }
  }
})

test('cancels a completed duplicate by button and Escape without writing', async () => {
  const records = [...openSeed, { ...newer, id: 'duplicate', completed: true }]
  localStorage.setItem(key, JSON.stringify(records))
  const write = vi.spyOn(Storage.prototype, 'setItem')
  const user = userEvent.setup()
  render(<App />)
  const target = deleteActions()[2]
  expect(target.getAttribute('aria-label')).toBe('Delete: Newer task')

  expect(add().textContent).toBe('+')
  expect(deleteActions().every(button => button.textContent === '×')).toBe(true)

  target.focus()
  await user.keyboard('{Enter}')
  expect(deleteDialog()).toBeTruthy()
  expect(within(deleteDialog()).getByText('Newer task')).toBeTruthy()
  expect(document.activeElement).toBe(cancelDelete())
  await user.keyboard('{Tab}')
  expect(document.activeElement).toBe(confirmDelete())
  await user.keyboard('{Tab}')
  expect(document.activeElement).toBe(cancelDelete())
  await user.keyboard('{Shift>}{Tab}{/Shift}')
  expect(document.activeElement).toBe(confirmDelete())
  await user.keyboard('{Shift>}{Tab}{/Shift}')
  expect(document.activeElement).toBe(cancelDelete())
  await user.click(cancelDelete())
  expect(document.activeElement).toBe(target)

  await user.keyboard('{Enter}{Tab}{Escape}')
  expect(document.activeElement).toBe(target)
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(states()).toEqual([false, false, true])
  expect(saved()).toEqual(records)
  expect(write).not.toHaveBeenCalled()
})

test('deletes only confirmed IDs and restores focus as the list shrinks', async () => {
  const completedDuplicate = { ...newer, id: 'duplicate', completed: true }
  localStorage.setItem(key, JSON.stringify([openSeed[0], completedDuplicate, openSeed[1]]))
  const write = vi.spyOn(Storage.prototype, 'setItem')
  const user = userEvent.setup()
  const view = render(<App />)

  await user.click(deleteActions()[0])
  await user.click(deleteActions()[1])
  expect(write).not.toHaveBeenCalled()
  await user.click(confirmDelete())
  expect(saved()).toEqual(openSeed)
  expect(rows()).toEqual([newer.title, older.title])
  expect(document.activeElement).toBe(deleteActions()[1])
  view.unmount()

  const reloaded = render(<App />)
  expect(rows()).toEqual([newer.title, older.title])
  expect(states()).toEqual([false, false])
  deleteActions()[1].focus()
  await user.keyboard('{Enter}{Tab}{Enter}')
  expect(saved()).toEqual([openSeed[0]])
  expect(document.activeElement).toBe(deleteActions()[0])

  await user.keyboard('{Enter}{Tab}{Enter}')
  expect(document.activeElement).toBe(field())
  expect(screen.getByText('No tasks yet')).toBeTruthy()
  expect(saved()).toEqual([])
  expect(write).toHaveBeenCalledTimes(3)
  reloaded.unmount()
  render(<App />)
  expect(screen.getByText('No tasks yet')).toBeTruthy()
})

test.each(['retry', 'cancel'])('keeps an unsuccessful deletion available for %s', async action => {
  const records = [openSeed[0], { ...older, completed: true }]
  const original = JSON.stringify(records, null, 2)
  localStorage.setItem(key, original)
  const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
    throw new DOMException('Storage full', 'QuotaExceededError')
  })
  const user = userEvent.setup()
  const view = render(<App />)
  await user.click(deleteActions()[1])
  await user.click(confirmDelete())

  expect(within(deleteDialog()).getByRole('alert').textContent).toBe("Couldn't delete. Try again.")
  expect(rows()).toEqual([newer.title, older.title])
  expect(states()).toEqual([false, true])
  expect(localStorage.getItem(key)).toBe(original)
  expect(write).toHaveBeenCalledTimes(1)

  if (action === 'retry') {
    await user.click(confirmDelete())
    expect(write).toHaveBeenCalledTimes(2)
    expect(saved()).toEqual([openSeed[0]])
  } else {
    await user.click(cancelDelete())
    expect(document.activeElement).toBe(deleteActions()[1])
    expect(write).toHaveBeenCalledTimes(1)
    expect(localStorage.getItem(key)).toBe(original)
  }
  expect(screen.queryByRole('alert')).toBeNull()
  view.unmount()
  render(<App />)
  expect(rows()).toEqual(action === 'retry' ? [newer.title] : [newer.title, older.title])
})
