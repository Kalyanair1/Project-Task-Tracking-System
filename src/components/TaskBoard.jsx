const statusColumns = ['Pending', 'In Progress', 'Completed']

function formatDate(value) {
  if (!value) {
    return 'No deadline'
  }

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'No deadline'
  }

  return date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function TaskBoard({ tasks, loading, hasSelectedProject, onUpdateTask, onDeleteTask }) {
  if (!hasSelectedProject) {
    return <section className="panel empty-box">Select a project to manage tasks.</section>
  }

  if (loading) {
    return <section className="panel empty-box">Loading tasks...</section>
  }

  return (
    <section className="board">
      {statusColumns.map((status) => {
        const columnTasks = tasks.filter((task) => task.status === status)

        return (
          <article key={status} className="board-column">
            <div className="board-column__header">
              <h3>{status}</h3>
              <span>{columnTasks.length}</span>
            </div>

            {columnTasks.length === 0 ? (
              <div className="empty-box small">No tasks in this stage.</div>
            ) : (
              <div className="task-list">
                {columnTasks.map((task) => (
                  <div key={task._id} className="task-card">
                    <div className="task-card__top">
                      <div>
                        <h4>{task.title}</h4>
                        <p>{task.description}</p>
                      </div>
                      <button
                        type="button"
                        className="text-button"
                        onClick={() => onDeleteTask(task._id)}
                      >
                        Delete
                      </button>
                    </div>

                    <div className="task-card__meta">
                      <span className={`pill pill--${task.priority.toLowerCase()}`}>{task.priority} priority</span>
                      <span>Due: {formatDate(task.deadline)}</span>
                    </div>

                    <label className="status-field">
                      <span>Update status</span>
                      <select
                        value={task.status}
                        onChange={(event) => onUpdateTask(task._id, { status: event.target.value })}
                      >
                        {statusColumns.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                ))}
              </div>
            )}
          </article>
        )
      })}
    </section>
  )
}

export default TaskBoard
