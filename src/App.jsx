import { useEffect, useMemo, useState } from 'react'
import ProjectForm from './components/ProjectForm.jsx'
import ProjectSidebar from './components/ProjectSidebar.jsx'
import TaskBoard from './components/TaskBoard.jsx'
import TaskForm from './components/TaskForm.jsx'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api'

async function readResponse(response) {
  const payload = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(payload.message || 'Something went wrong.')
  }

  return payload
}

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  })2

  return readResponse(response)
}

function App() {
  const [projects, setProjects] = useState([])
  const [selectedProjectId, setSelectedProjectId] = useState('')
  const [tasks, setTasks] = useState([])
  const [health, setHealth] = useState({ state: 'checking', message: 'Checking backend...' })
  const [loadingProjects, setLoadingProjects] = useState(true)
  const [loadingTasks, setLoadingTasks] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const selectedProject = useMemo(() => {
    return projects.find((project) => project._id === selectedProjectId) || null
  }, [projects, selectedProjectId])

  const stats = useMemo(() => {
    return tasks.reduce(
      (summary, task) => {
        summary.total += 1

        if (task.status === 'Pending') {
          summary.pending += 1
        }

        if (task.status === 'In Progress') {
          summary.inProgress += 1
        }

        if (task.status === 'Completed') {
          summary.completed += 1
        }

        return summary
      },
      { total: 0, pending: 0, inProgress: 0, completed: 0 },
    )
  }, [tasks])

  useEffect(() => {
    loadInitialData()
  }, [])

  useEffect(() => {
    if (selectedProjectId) {
      loadTasks(selectedProjectId)
    } else {
      setTasks([])
    }
  }, [selectedProjectId])

  async function loadInitialData() {
    setLoadingProjects(true)
    setError('')

    try {
      const [healthData, projectData] = await Promise.all([
        apiRequest('/health'),
        apiRequest('/projects'),
      ])

      setHealth({ state: 'online', message: healthData.message })
      setProjects(projectData)

      if (projectData.length > 0) {
        setSelectedProjectId(projectData[0]._id)
        setMessage('Project list loaded.')
      } else {
        setMessage('Create your first project to start.')
      }
    } catch (loadError) {
      setHealth({ state: 'offline', message: loadError.message })
      setError(loadError.message)
    } finally {
      setLoadingProjects(false)
    }
  }

  async function loadProjects(keepSelection = true) {
    const projectData = await apiRequest('/projects')
    setProjects(projectData)

    if (projectData.length === 0) {
      setSelectedProjectId('')
      return
    }

    if (keepSelection && projectData.some((project) => project._id === selectedProjectId)) {
      return
    }

    setSelectedProjectId(projectData[0]._id)
  }

  async function loadTasks(projectId) {
    setLoadingTasks(true)
    setError('')

    try {
      const taskData = await apiRequest(`/tasks/${projectId}`)
      setTasks(taskData)
    } catch (loadError) {
      setTasks([])
      setError(loadError.message)
    } finally {
      setLoadingTasks(false)
    }
  }

  async function handleCreateProject(formValues) {
    setError('')

    try {
      const createdProject = await apiRequest('/projects', {
        method: 'POST',
        body: JSON.stringify(formValues),
      })

      await loadProjects(false)
      setSelectedProjectId(createdProject._id)
      setMessage('Project added successfully.')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function handleDeleteProject(projectId) {
    const confirmed = window.confirm('Delete this project and all related tasks?')

    if (!confirmed) {
      return
    }

    setError('')

    try {
      await apiRequest(`/projects/${projectId}`, { method: 'DELETE' })
      await loadProjects(false)
      setMessage('Project deleted.')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function handleCreateTask(formValues) {
    setError('')

    try {
      await apiRequest('/tasks', {
        method: 'POST',
        body: JSON.stringify(formValues),
      })

      await loadProjects(true)
      await loadTasks(formValues.projectId)
      setMessage('Task added successfully.')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function handleUpdateTask(taskId, updates) {
    setError('')

    try {
      await apiRequest(`/tasks/${taskId}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      })

      await loadProjects(true)
      await loadTasks(selectedProjectId)
      setMessage('Task updated.')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function handleDeleteTask(taskId) {
    const confirmed = window.confirm('Delete this task?')

    if (!confirmed) {
      return
    }

    setError('')

    try {
      await apiRequest(`/tasks/${taskId}`, { method: 'DELETE' })
      await loadProjects(true)
      await loadTasks(selectedProjectId)
      setMessage('Task deleted.')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <p className="page-note">Full-stack project</p>
          <h1>Project &amp; Task Tracking System</h1>
          <p className="page-text">
            A basic full-stack application to manage projects and update task progress.
          </p>
        </div>

        <div className="status-box">
          <span className={health.state === 'online' ? 'status-tag status-tag--ok' : 'status-tag'}>
            {health.state === 'online' ? 'Backend connected' : 'Backend offline'}
          </span>
          <small>{health.message}</small>
        </div>
      </header>

      {(message || error) && (
        <section className={error ? 'notice notice--error' : 'notice'}>
          {error || message}
        </section>
      )}

      <main className="workspace">
        <aside className="sidebar">
          <ProjectForm onSubmit={handleCreateProject} />
          <ProjectSidebar
            projects={projects}
            selectedProjectId={selectedProjectId}
            isLoading={loadingProjects}
            onSelectProject={setSelectedProjectId}
            onDeleteProject={handleDeleteProject}
          />
        </aside>

        <section className="content">
          <section className="panel">
            <div className="panel-heading">
              <h3>Dashboard Summary</h3>
              <p>Overview of the current selected project.</p>
            </div>

            <div className="summary-grid">
              <article className="summary-item">
                <strong>{projects.length}</strong>
                <span>Total projects</span>
              </article>
              <article className="summary-item">
                <strong>{stats.total}</strong>
                <span>Total tasks</span>
              </article>
              <article className="summary-item">
                <strong>{stats.pending}</strong>
                <span>Pending</span>
              </article>
              <article className="summary-item">
                <strong>{stats.inProgress}</strong>
                <span>In progress</span>
              </article>
              <article className="summary-item">
                <strong>{stats.completed}</strong>
                <span>Completed</span>
              </article>
              <article className="summary-item">
                <strong>{selectedProject ? selectedProject.completionRate : 0}%</strong>
                <span>Completion rate</span>
              </article>
            </div>
          </section>

          <section className="panel">
            <div className="content-header">
              <div>
                <p className="page-note">Selected project</p>
                <h2>{selectedProject ? selectedProject.name : 'Choose a project'}</h2>
                <p className="section-text">
                  {selectedProject
                    ? selectedProject.description
                    : 'Select a project from the left side to view its tasks.'}
                </p>
              </div>
            </div>
          </section>

          <TaskForm
            projectId={selectedProjectId}
            onSubmit={handleCreateTask}
          />

          <TaskBoard
            tasks={tasks}
            loading={loadingTasks}
            hasSelectedProject={Boolean(selectedProject)}
            onUpdateTask={handleUpdateTask}
            onDeleteTask={handleDeleteTask}
          />
        </section>
      </main>
    </div>
  )
}

export default App
