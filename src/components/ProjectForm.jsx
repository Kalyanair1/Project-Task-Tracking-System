import { useState } from 'react'

const initialValues = {
  name: '',
  description: '',
}

function ProjectForm({ onSubmit }) {
  const [formValues, setFormValues] = useState(initialValues)

  function handleChange(event) {
    const { name, value } = event.target
    setFormValues((current) => ({ ...current, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (!formValues.name.trim() || !formValues.description.trim()) {
      return
    }

    await onSubmit({
      name: formValues.name.trim(),
      description: formValues.description.trim(),
    })

    setFormValues(initialValues)
  }

  return (
    <section className="panel">
      <div className="panel-heading">
        <h3>Create Project</h3>
        <p>Add a project name and short description.</p>
      </div>

      <form className="stack-form" onSubmit={handleSubmit}>
        <label>
          <span>Project name</span>
          <input
            type="text"
            name="name"
            value={formValues.name}
            onChange={handleChange}
            placeholder="Website redesign"
          />
        </label>

        <label>
          <span>Description</span>
          <textarea
            name="description"
            rows="4"
            value={formValues.description}
            onChange={handleChange}
            placeholder="Briefly describe the project"
          />
        </label>

        <button type="submit" className="primary-button">Add Project</button>
      </form>
    </section>
  )
}

export default ProjectForm
