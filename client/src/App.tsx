import { useEffect, useId, useRef, useState, type FormEvent, type RefObject } from 'react'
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
  const dialogRef = useRef<HTMLDialogElement>(null)

  function confirmDeletion(id: Task['id'], index: number) {
    onDelete(id)
    if (dialogRef.current?.open) dialogRef.current.close()
    setPendingId(null)
    const adjacent = tasks[index + 1] ?? tasks[index - 1]
    const focusTarget = adjacent ? deleteButtons.current.get(adjacent.id) : titleInput.current
    focusTarget?.focus()
  }

  const pendingIndex = tasks.findIndex(task => task.id === pendingId)
  const pendingTask = pendingIndex >= 0 ? tasks[pendingIndex] : null

  if (tasks.length === 0) return <p>No tasks yet</p>
  return (
    <>
      {pendingTask && (
        <DeleteConfirmation
          key={pendingTask.id}
          dialogRef={dialogRef}
          title={pendingTask.title}
          onCancel={() => {
            if (dialogRef.current?.open) dialogRef.current.close()
            setPendingId(null)
            deleteButtons.current.get(pendingTask.id)?.focus()
          }}
          onConfirm={() => confirmDeletion(pendingTask.id, pendingIndex)}
        />
      )}
      <ul role="list">
        {tasks.map(task => (
          <TaskRow
            key={task.id}
            task={task}
            onUpdateCompletion={onUpdateCompletion}
            deleteButtonRef={button => {
              if (button) deleteButtons.current.set(task.id, button)
              else deleteButtons.current.delete(task.id)
            }}
            onRequestDelete={() => setPendingId(task.id)}
          />
        ))}
      </ul>
    </>
  )
}

function TaskRow({
  task, onUpdateCompletion, deleteButtonRef, onRequestDelete,
}: {
  task: Task
  onUpdateCompletion: UpdateCompletion
  deleteButtonRef: (button: HTMLButtonElement | null) => void
  onRequestDelete: () => void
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
          type="button"
          className="delete-trigger"
          aria-label={`Delete: ${task.title}`}
          onClick={onRequestDelete}
        >
          ×
        </button>
      </div>
      {feedback && <p id={feedbackId} className="error" role="alert">{feedback}</p>}
    </li>
  )
}

function DeleteConfirmation({ dialogRef, title, onCancel, onConfirm }: {
  dialogRef: RefObject<HTMLDialogElement | null>
  title: string
  onCancel: () => void
  onConfirm: () => void
}) {
  const [failed, setFailed] = useState(false)
  const headingId = useId()
  const titleId = useId()
  const cancelRef = useRef<HTMLButtonElement>(null)
  const confirmRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (!dialog.open) dialog.showModal()
    cancelRef.current?.focus()
    return () => {
      if (dialog.open) dialog.close()
    }
  }, [])

  function confirm() {
    try {
      onConfirm()
    } catch {
      setFailed(true)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="delete-confirmation"
      aria-labelledby={headingId}
      aria-describedby={titleId}
      onCancel={event => {
        event.preventDefault()
        onCancel()
      }}
      onKeyDown={event => {
        if (event.key === 'Escape') {
          event.preventDefault()
          onCancel()
        } else if (event.key === 'Tab') {
          if (event.shiftKey && document.activeElement === cancelRef.current) {
            event.preventDefault()
            confirmRef.current?.focus()
          } else if (!event.shiftKey && document.activeElement === confirmRef.current) {
            event.preventDefault()
            cancelRef.current?.focus()
          }
        }
      }}
    >
      <h2 id={headingId}>Delete task?</h2>
      <p id={titleId} className="delete-task-title">{title}</p>
      <div className="delete-controls">
        <button ref={cancelRef} type="button" className="cancel-delete" onClick={onCancel}>
          Cancel
        </button>
        <button ref={confirmRef} type="button" className="confirm-delete" onClick={confirm}>
          Delete permanently
        </button>
      </div>
      {failed && <p className="error" role="alert">Couldn't delete. Try again.</p>}
    </dialog>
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
        <button className="add-task" aria-label="Add task" disabled={disabled}>+</button>
      </div>
      <div id="task-feedback" className="error" role={feedback ? "alert" : undefined}>{feedback}</div>
    </form>
  )
}
