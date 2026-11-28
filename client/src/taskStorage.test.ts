// @vitest-environment jsdom
import { beforeEach, expect, test, vi } from 'vitest'
import { readTasks, writeTasks } from './taskStorage'

const key = 'todo-lab.tasks.v1'
const tasks = [{ id: 'a', title: 'Same' }, { id: 'b', title: 'Same' }]

beforeEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
})

test('a missing key is an empty list', () => {
  expect(readTasks()).toEqual([])
})

test('round trips ordered records with duplicate titles', () => {
  writeTasks(tasks)
  expect(readTasks()).toEqual(tasks)
})

test.each(['{', '{}', '[null]', '[{"id":"","title":"x"}]', '[{"id":"a","title":" "}]', JSON.stringify([tasks[0], tasks[0]])])(
  'rejects invalid data %s without overwriting it', (value) => {
    localStorage.setItem(key, value)
    expect(() => readTasks()).toThrow()
    expect(localStorage.getItem(key)).toBe(value)
  },
)

test('propagates read and write failures', () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementationOnce(() => { throw new Error() })
  vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => { throw new Error() })
  expect(() => readTasks()).toThrow()
  expect(() => writeTasks(tasks)).toThrow()
})
