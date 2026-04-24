import { useState } from 'react'

const initialValues = {
  title: '',
  description: '',
  priority: 'Medium',
  deadline: '',
}

function TaskForm({ projectId, onSubmit }) {
  const [formValues, setFormValues] = useState(initialValues)

  function handleChange(event) {
    const { name, value } = event.target
    setFormValues((current) => ({ ...current, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (!projectId || !formValues.title.trim() || !formValues.description.trim()) {
      return
    }

    await onSubmit({
      projectId,
      title: formValues.title.trim(),
      description: formValues.description.trim(),
      priority: formValues.priority,
      deadline: formValues.deadline || null,
    })

    setFormValues(initialValues)
  }

  return (
    <section className="panel">
      <div className="panel-heading">
        <h3>Add Task</h3>
        <p>Create a task for the selected project.</p>
      </div>

      <form className="stack-form" onSubmit={handleSubmit}>
        <label>
          <span>Task title</span>
          <input
            type="text"
            name="title"
            value={formValues.title}
            onChange={handleChange}
            placeholder="Design login page"
            disabled={!projectId}
          />
        </label>

        <label>
          <span>Description</span>
          <textarea
            name="description"
            rows="3"
            value={formValues.description}
            onChange={handleChange}
            placeholder="Write short task details"
            disabled={!projectId}
          />
        </label>

        <div className="inline-fields">
          <label>
            <span>Priority</span>
            <select
              name="priority"
              value={formValues.priority}
              onChange={handleChange}
              disabled={!projectId}
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>
          </label>

          <label>
            <span>Deadline</span>
            <input
              type="date"
              name="deadline"
              value={formValues.deadline}
              onChange={handleChange}
              disabled={!projectId}
            />
          </label>
        </div>

        <button type="submit" className="primary-button" disabled={!projectId}>
          Add task
        </button>
      </form>
    </section>
  )
}

export default TaskForm
