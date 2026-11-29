import { useId, useRef, useState, type FormEvent, type RefObject } from 'react'
import { readTasks, titleLimit, writeTasks, type Task } from './taskStorage'

function tryReadTasks() {
  try {
    return readTasks()
  } catch {
    return null
  }
}

export default function App() {
  const [tasks, setTasks] = useState(tryReadTasks)
  const [readFailed, setReadFailed] = useState(tasks === null)
  const titleInput = useRef<HTMLInputElement>(null)

  function retryLoading() {
    const loaded = tryReadTasks()
    setReadFailed(loaded === null)
    if (loaded !== null) setTasks(loaded)
  }

  function saveTasks(next: Task[]) {
    writeTasks(next)
    setTasks(next)
  }

  function createTask(title: string) {
    saveTasks([{ id: crypto.randomUUID(), title, completed: false }, ...(tasks ?? [])])
  }

  function updateCompletion(id: Task['id'], completed: boolean) {
    if (tasks === null) return
    saveTasks(tasks.map(task => task.id === id ? { ...task, completed } : task))
  }

  return (
    <main>
      <h1>My tasks</h1>
      <TaskComposer disabled={readFailed} onCreate={createTask} input={titleInput} />
      {readFailed && (
        <div>
          <p className="error" role="alert">Couldn't load your tasks.</p>
          <button onClick={retryLoading}>Retry loading</button>
        </div>
      )}
      {tasks !== null && (
        <TaskList
          tasks={tasks}
          onUpdateCompletion={updateCompletion}
          onDelete={id => saveTasks(tasks.filter(task => task.id !== id))}
          titleInput={titleInput}
        />
      )}
    </main>
  )
}

type UpdateCompletion = (id: Task['id'], completed: boolean) => void

function TaskList({ tasks, onUpdateCompletion, onDelete, titleInput }: {
  tasks: Task[]
  onUpdateCompletion: UpdateCompletion
  onDelete: (id: Task['id']) => void
  titleInput: RefObject<HTMLInputElement | null>
}) {
  const [pendingId, setPendingId] = useState<Task['id'] | null>(null)
  const deleteButtons = useRef(new Map<Task['id'], HTMLButtonElement>())

  function confirmDeletion(id: Task['id'], index: number) {
    onDelete(id)
    setPendingId(null)
    const adjacent = tasks[index + 1] ?? tasks[index - 1]
    const focusTarget = adjacent ? deleteButtons.current.get(adjacent.id) : titleInput.current
    focusTarget?.focus()
  }

  if (tasks.length === 0) return <p>No tasks yet</p>
  return (
    <ul role="list">
      {tasks.map((task, index) => (
        <TaskRow
          key={task.id}
          task={task}
          onUpdateCompletion={onUpdateCompletion}
          confirming={pendingId === task.id}
          deleteButtonRef={button => {
            if (button) deleteButtons.current.set(task.id, button)
            else deleteButtons.current.delete(task.id)
          }}
          onRequestDelete={() => setPendingId(task.id)}
          onCancelDelete={() => {
            setPendingId(null)
            deleteButtons.current.get(task.id)?.focus()
          }}
          onConfirmDelete={() => confirmDeletion(task.id, index)}
        />
      ))}
    </ul>
  )
}

function TaskRow({
  task, onUpdateCompletion, confirming, deleteButtonRef, onRequestDelete, onCancelDelete, onConfirmDelete,
}: {
  task: Task
  onUpdateCompletion: UpdateCompletion
  confirming: boolean
  deleteButtonRef: (button: HTMLButtonElement | null) => void
  onRequestDelete: () => void
  onCancelDelete: () => void
  onConfirmDelete: () => void
}) {
  const [feedback, setFeedback] = useState('')
  const feedbackId = useId()

  function changeCompletion(completed: boolean) {
    try {
      onUpdateCompletion(task.id, completed)
    } catch {
      setFeedback(completed ? "Couldn't complete the task. Try again." : "Couldn't reopen the task. Try again.")
      return
    }
    setFeedback('')
  }

  return (
    <li>
      <div className="task-row">
        <label className="task-completion">
          <input
            type="checkbox"
            checked={task.completed}
            onChange={event => changeCompletion(event.currentTarget.checked)}
            aria-describedby={feedback ? feedbackId : undefined}
          />
          <span>{task.title}</span>
        </label>
        <button
          ref={deleteButtonRef}
          className="delete-trigger"
          aria-label={`Delete: ${task.title}`}
          aria-expanded={confirming}
          onClick={onRequestDelete}
        >
          Delete
        </button>
      </div>
      {feedback && <p id={feedbackId} className="error" role="alert">{feedback}</p>}
      {confirming && <DeleteConfirmation title={task.title} onCancel={onCancelDelete} onConfirm={onConfirmDelete} />}
    </li>
  )
}

function DeleteConfirmation({ title, onCancel, onConfirm }: {
  title: string
  onCancel: () => void
  onConfirm: () => void
}) {
  const [failed, setFailed] = useState(false)
  const messageId = useId()

  function confirm() {
    try {
      onConfirm()
    } catch {
      setFailed(true)
    }
  }

  return (
    <div
      className="delete-confirmation"
      role="group"
      aria-labelledby={messageId}
      onKeyDown={event => {
        if (event.key === 'Escape') onCancel()
      }}
    >
      <p id={messageId}>Permanently delete “{title}”?</p>
      <div className="delete-controls">
        <button className="cancel-delete" autoFocus aria-label={`Cancel deletion of ${title}`} onClick={onCancel}>
          Cancel
        </button>
        <button className="confirm-delete" aria-label={`Delete task: ${title}`} onClick={confirm}>
          Delete task
        </button>
      </div>
      {failed && <p className="error" role="alert">Couldn't delete the task. Try again.</p>}
    </div>
  )
}

function TaskComposer({ disabled, onCreate, input }: {
  disabled: boolean
  onCreate: (title: string) => void
  input: RefObject<HTMLInputElement | null>
}) {
  const [draft, setDraft] = useState('')
  const [feedback, setFeedback] = useState('')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (disabled) return

    const title = draft.trim()
    if (title.length === 0) {
      setFeedback('Enter a task title.')
      return
    }
    if (title.length > titleLimit) {
      setFeedback('Use 120 characters or fewer.')
      return
    }

    try {
      onCreate(title)
    } catch {
      setFeedback("Couldn't save the task. Try again.")
      return
    }
    setDraft('')
    setFeedback('')
    input.current?.focus()
  }

  return (
    <form onSubmit={submit}>
      <label htmlFor="task-title">Task title</label>
      <div className="task-controls">
        <input
          id="task-title"
          ref={input}
          value={draft}
          disabled={disabled}
          onChange={event => setDraft(event.target.value)}
          aria-invalid={feedback ? true : undefined}
          aria-describedby={feedback ? 'task-feedback' : undefined}
        />
        <button disabled={disabled}>Add task</button>
      </div>
      <div id="task-feedback" className="error" role={feedback ? "alert" : undefined}>{feedback}</div>
    </form>
  )
}
