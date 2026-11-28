import { useCallback, useEffect, useState } from 'react'
import { RefreshCw, CheckCircle2, Clock3, ListTodo } from 'lucide-react'

const API_URL = 'http' + '://' + '127.0.0.1:8000'

function Tasks() {
  const [tasks, setTasks] = useState([])
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchTasks = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const response = await fetch(`${API_URL}/api/tasks`)

      if (!response.ok) {
        throw new Error('Unable to retrieve tasks.')
      }

      const data = await response.json()
      setTasks(data)
    } catch (err) {
      setError(err.message || 'Could not connect to XION.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchTasks()
  }, [fetchTasks])

  const filteredTasks = tasks.filter(task => {
    if (filter === 'all') return true
    return task.status === filter
  })

  const pendingCount = tasks.filter(
    task => task.status === 'pending'
  ).length

  const completedCount = tasks.filter(
    task => task.status === 'completed'
  ).length

  return (
    <section className="page tasks-page">
      <header className="page-header">
        <div>
          <div className="eyebrow">YOUR PERSONAL WORKSPACE</div>
          <h2>Tasks</h2>
          <p>Keep track of what needs to get done.</p>
        </div>

        <button
          className="new-chat-button"
          onClick={fetchTasks}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </header>

      <div className="task-stats">
        <div className="task-stat">
          <ListTodo size={20} />
          <div>
            <strong>{tasks.length}</strong>
            <span>Total tasks</span>
          </div>
        </div>

        <div className="task-stat">
          <Clock3 size={20} />
          <div>
            <strong>{pendingCount}</strong>
            <span>Pending</span>
          </div>
        </div>

        <div className="task-stat">
          <CheckCircle2 size={20} />
          <div>
            <strong>{completedCount}</strong>
            <span>Completed</span>
          </div>
        </div>
      </div>

      <div className="task-list-header">
        <h3>Your tasks</h3>

        <div className="task-filters">
          {['all', 'pending', 'completed'].map(option => (
            <button
              key={option}
              className={filter === option ? 'active' : ''}
              onClick={() => setFilter(option)}
            >
              {option.charAt(0).toUpperCase() + option.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="task-message">Loading your tasks...</div>
      ) : error ? (
        <div className="task-message task-error">
          {error}
          <button onClick={fetchTasks}>Try again</button>
        </div>
      ) : filteredTasks.length === 0 ? (
        <div className="task-empty">
          <ListTodo size={32} />
          <h3>No tasks found</h3>
          <p>
            Ask XION in Chat to add a task, for example:
            "Add a high priority task to prepare for my placement drive."
          </p>
        </div>
      ) : (
        <div className="task-list">
          {filteredTasks.map(task => (
            <article className="task-card" key={task.id}>
              <div className="task-card-main">
                <div className="task-card-icon">
                  {task.status === 'completed'
                    ? <CheckCircle2 size={19} />
                    : <Clock3 size={19} />
                  }
                </div>

                <div className="task-card-content">
                  <h4>{task.task_name}</h4>
                  <span>
                    {task.created_at
                      ? `Created ${task.created_at}`
                      : 'Task'}
                  </span>
                </div>
              </div>

              <div className="task-card-meta">
                <span className={`priority priority-${task.priority}`}>
                  {task.priority}
                </span>
                <span className={`task-status status-${task.status}`}>
                  {task.status}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

export default Tasks
