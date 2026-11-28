import { useState } from 'react'
import { readTasks, type Task } from './taskStorage'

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

  return (
    <main>
      <h1>My tasks</h1>
      <form onSubmit={event => event.preventDefault()}>
        <label htmlFor="task-title">Task title</label>
        <div className="task-controls">
          <input id="task-title" disabled={readFailed} />
          <button disabled={readFailed}>Add task</button>
        </div>
      </form>
      {readFailed && (
        <div>
          <p className="error" role="alert">Couldn't load your tasks.</p>
          <button onClick={retryLoading}>Retry loading</button>
        </div>
      )}
      {tasks !== null && <TaskList tasks={tasks} />}
    </main>
  )
}

function TaskList({ tasks }: { tasks: Task[] }) {
  if (tasks.length === 0) return <p>No tasks yet</p>
  return <ul>{tasks.map(task => <li key={task.id}>{task.title}</li>)}</ul>
}
