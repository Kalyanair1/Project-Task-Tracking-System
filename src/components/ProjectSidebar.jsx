function ProjectSidebar({
  projects,
  selectedProjectId,
  isLoading,
  onSelectProject,
  onDeleteProject,
}) {
  return (
    <section className="panel">
      <div className="panel-heading">
        <h3>Projects</h3>
        <p>Click a project to view its tasks.</p>
      </div>

      {isLoading ? (
        <div className="empty-box">Loading projects...</div>
      ) : projects.length === 0 ? (
        <div className="empty-box">No projects added yet.</div>
      ) : (
        <div className="project-list">
          {projects.map((project) => (
            <article
              key={project._id}
              className={project._id === selectedProjectId ? 'project-card project-card--active' : 'project-card'}
            >
              <button
                type="button"
                className="project-card__main"
                onClick={() => onSelectProject(project._id)}
              >
                <strong>{project.name}</strong>
                <span>{project.description}</span>
                <small>
                  {project.taskCount} tasks | {project.completedTasks} completed
                </small>
              </button>

              <button
                type="button"
                className="text-button"
                onClick={() => onDeleteProject(project._id)}
              >
                Delete
              </button>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

export default ProjectSidebar
