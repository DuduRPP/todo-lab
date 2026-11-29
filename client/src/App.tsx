import { useId, useRef, useState, type FormEvent } from 'react'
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
      <TaskComposer disabled={readFailed} onCreate={createTask} />
      {readFailed && (
        <div>
          <p className="error" role="alert">Couldn't load your tasks.</p>
          <button onClick={retryLoading}>Retry loading</button>
        </div>
      )}
      {tasks !== null && <TaskList tasks={tasks} onUpdateCompletion={updateCompletion} />}
    </main>
  )
}

type UpdateCompletion = (id: Task['id'], completed: boolean) => void

function TaskList({ tasks, onUpdateCompletion }: {
  tasks: Task[]
  onUpdateCompletion: UpdateCompletion
}) {
  if (tasks.length === 0) return <p>No tasks yet</p>
  return (
    <ul role="list">
      {tasks.map(task => <TaskRow key={task.id} task={task} onUpdateCompletion={onUpdateCompletion} />)}
    </ul>
  )
}

function TaskRow({ task, onUpdateCompletion }: {
  task: Task
  onUpdateCompletion: UpdateCompletion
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
      <label className="task-completion">
        <input
          type="checkbox"
          checked={task.completed}
          onChange={event => changeCompletion(event.currentTarget.checked)}
          aria-describedby={feedback ? feedbackId : undefined}
        />
        <span>{task.title}</span>
      </label>
      {feedback && <p id={feedbackId} className="error" role="alert">{feedback}</p>}
    </li>
  )
}

function TaskComposer({ disabled, onCreate }: {
  disabled: boolean
  onCreate: (title: string) => void
}) {
  const [draft, setDraft] = useState('')
  const [feedback, setFeedback] = useState('')
  const input = useRef<HTMLInputElement>(null)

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
