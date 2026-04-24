const express = require('express')
const cors = require('cors')
const crypto = require('crypto')
const fs = require('fs')
const path = require('path')
const mongoose = require('mongoose')
require('dotenv').config()

const { connectDB, MONGODB_URI } = require('./config/db')
const Project = require('./models/Project')
const Task = require('./models/Task')

const app = express()
const PORT = process.env.PORT || 5003
const seedPath = path.join(__dirname, 'data', 'store.json')
const allowedStatuses = ['Pending', 'In Progress', 'Completed']
const allowedPriorities = ['Low', 'Medium', 'High']
let dataMode = 'mongodb'

app.use(cors())
app.use(express.json())

function readStore() {
  if (!fs.existsSync(seedPath)) {
    return { projects: [], tasks: [] }
  }

  const raw = fs.readFileSync(seedPath, 'utf-8')

  try {
    const parsed = JSON.parse(raw)
    return {
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
    }
  } catch (error) {
    return { projects: [], tasks: [] }
  }
}

function writeStore(store) {
  fs.writeFileSync(seedPath, JSON.stringify(store, null, 2))
}

function createId() {
  return crypto.randomUUID()
}

async function getAllTasksForProjects(projectIds) {
  if (projectIds.length === 0) {
    return []
  }

  if (dataMode === 'mongodb') {
    return Task.find({ projectId: { $in: projectIds } }).lean()
  }

  const store = readStore()
  return store.tasks.filter((task) => projectIds.includes(task.projectId))
}

async function withProjectStats(projects) {
  const projectIds = projects.map((project) => String(project._id))
  const tasks = await getAllTasksForProjects(projectIds)

  return projects.map((project) => {
    const projectId = String(project._id)
    const projectTasks = tasks.filter((task) => String(task.projectId) === projectId)
    const completedTasks = projectTasks.filter((task) => task.status === 'Completed').length
    const taskCount = projectTasks.length

    return {
      ...project,
      taskCount,
      completedTasks,
      completionRate: taskCount === 0 ? 0 : Math.round((completedTasks / taskCount) * 100),
    }
  })
}

async function seedDatabaseIfNeeded() {
  const projectCount = await Project.countDocuments()

  if (projectCount > 0 || !fs.existsSync(seedPath)) {
    return
  }

  const raw = fs.readFileSync(seedPath, 'utf-8')
  const seed = JSON.parse(raw)
  const idMap = new Map()

  for (const project of seed.projects || []) {
    const createdProject = await Project.create({
      name: project.name,
      description: project.description,
      createdAt: project.createdAt,
      updatedAt: project.createdAt,
    })

    idMap.set(project._id, createdProject._id)
  }

  if ((seed.tasks || []).length > 0) {
    const taskDocuments = seed.tasks
      .filter((task) => idMap.has(task.projectId))
      .map((task) => ({
        projectId: idMap.get(task.projectId),
        title: task.title,
        description: task.description,
        priority: task.priority,
        deadline: task.deadline,
        status: task.status,
        createdAt: task.createdAt,
        updatedAt: task.createdAt,
      }))

    if (taskDocuments.length > 0) {
      await Task.insertMany(taskDocuments)
    }
  }

  console.log('Seeded MongoDB with initial sample data')
}

function ensureStoreFile() {
  if (!fs.existsSync(seedPath)) {
    writeStore({ projects: [], tasks: [] })
  }
}

app.get('/api/health', (req, res) => {
  res.json({
    message:
      dataMode === 'mongodb'
        ? 'Backend is online and using MongoDB.'
        : 'Backend is online and using local JSON storage.',
    dataMode,
    database: dataMode === 'mongodb' ? MONGODB_URI : seedPath,
  })
})

app.get('/api/projects', async (req, res) => {
  try {
    const projects =
      dataMode === 'mongodb'
        ? await Project.find().sort({ createdAt: -1 }).lean()
        : readStore().projects
            .slice()
            .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
    const projectsWithStats = await withProjectStats(projects)
    res.json(projectsWithStats)
  } catch (error) {
    res.status(500).json({ message: 'Could not load projects.' })
  }
})

app.post('/api/projects', async (req, res) => {
  try {
    const { name, description } = req.body

    if (!name || !name.trim() || !description || !description.trim()) {
      return res.status(400).json({ message: 'Project name and description are required.' })
    }

    let project

    if (dataMode === 'mongodb') {
      project = await Project.create({
        name: name.trim(),
        description: description.trim(),
      })
    } else {
      const now = new Date().toISOString()
      const store = readStore()

      project = {
        _id: createId(),
        name: name.trim(),
        description: description.trim(),
        createdAt: now,
        updatedAt: now,
      }

      store.projects.unshift(project)
      writeStore(store)
    }

    res.status(201).json(project)
  } catch (error) {
    res.status(500).json({ message: 'Could not create project.' })
  }
})

app.delete('/api/projects/:projectId', async (req, res) => {
  try {
    const { projectId } = req.params
    let deletedProject = null

    if (dataMode === 'mongodb') {
      deletedProject = await Project.findByIdAndDelete(projectId)
    } else {
      const store = readStore()
      const projectIndex = store.projects.findIndex((project) => project._id === projectId)

      if (projectIndex !== -1) {
        deletedProject = store.projects[projectIndex]
        store.projects.splice(projectIndex, 1)
        store.tasks = store.tasks.filter((task) => task.projectId !== projectId)
        writeStore(store)
      }
    }

    if (!deletedProject) {
      return res.status(404).json({ message: 'Project not found.' })
    }

    if (dataMode === 'mongodb') {
      await Task.deleteMany({ projectId })
    }

    res.json({ message: 'Project deleted successfully.' })
  } catch (error) {
    res.status(500).json({ message: 'Could not delete project.' })
  }
})

app.get('/api/tasks/:projectId', async (req, res) => {
  try {
    const { projectId } = req.params
    const tasks =
      dataMode === 'mongodb'
        ? await Task.find({ projectId }).sort({ createdAt: -1 })
        : readStore()
            .tasks
            .filter((task) => task.projectId === projectId)
            .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
    res.json(tasks)
  } catch (error) {
    res.status(500).json({ message: 'Could not load tasks.' })
  }
})

app.post('/api/tasks', async (req, res) => {
  try {
    const { projectId, title, description, priority = 'Medium', deadline = null } = req.body

    if (!projectId || typeof projectId !== 'string') {
      return res.status(400).json({ message: 'Select a valid project first.' })
    }

    const projectExists =
      dataMode === 'mongodb'
        ? mongoose.isValidObjectId(projectId) && (await Project.exists({ _id: projectId }))
        : readStore().projects.some((project) => project._id === projectId)

    if (!projectExists) {
      return res.status(404).json({ message: 'Select a valid project first.' })
    }

    if (!title || !title.trim() || !description || !description.trim()) {
      return res.status(400).json({ message: 'Task title and description are required.' })
    }

    const safePriority = allowedPriorities.includes(priority) ? priority : 'Medium'

    let task

    if (dataMode === 'mongodb') {
      task = await Task.create({
        projectId,
        title: title.trim(),
        description: description.trim(),
        priority: safePriority,
        deadline,
        status: 'Pending',
      })
    } else {
      const now = new Date().toISOString()
      const store = readStore()

      task = {
        _id: createId(),
        projectId,
        title: title.trim(),
        description: description.trim(),
        priority: safePriority,
        deadline,
        status: 'Pending',
        createdAt: now,
        updatedAt: now,
      }

      store.tasks.unshift(task)
      writeStore(store)
    }

    res.status(201).json(task)
  } catch (error) {
    res.status(500).json({ message: 'Could not create task.' })
  }
})

app.patch('/api/tasks/:taskId', async (req, res) => {
  try {
    const { taskId } = req.params
    let task
    let store

    if (dataMode === 'mongodb') {
      task = await Task.findById(taskId)
    } else {
      store = readStore()
      task = store.tasks.find((item) => item._id === taskId) || null
    }

    if (!task) {
      return res.status(404).json({ message: 'Task not found.' })
    }

    if (req.body.status && !allowedStatuses.includes(req.body.status)) {
      return res.status(400).json({ message: 'Invalid task status.' })
    }

    if (req.body.priority && !allowedPriorities.includes(req.body.priority)) {
      return res.status(400).json({ message: 'Invalid task priority.' })
    }

    task.title = req.body.title?.trim() || task.title
    task.description = req.body.description?.trim() || task.description
    task.status = req.body.status || task.status
    task.priority = req.body.priority || task.priority
    task.deadline = Object.prototype.hasOwnProperty.call(req.body, 'deadline') ? req.body.deadline : task.deadline

    if (dataMode === 'mongodb') {
      await task.save()
    } else {
      task.updatedAt = new Date().toISOString()
      writeStore(store)
    }

    res.json(task)
  } catch (error) {
    res.status(500).json({ message: 'Could not update task.' })
  }
})

app.delete('/api/tasks/:taskId', async (req, res) => {
  try {
    const { taskId } = req.params
    let deletedTask = null

    if (dataMode === 'mongodb') {
      deletedTask = await Task.findByIdAndDelete(taskId)
    } else {
      const store = readStore()
      const taskIndex = store.tasks.findIndex((task) => task._id === taskId)

      if (taskIndex !== -1) {
        deletedTask = store.tasks[taskIndex]
        store.tasks.splice(taskIndex, 1)
        writeStore(store)
      }
    }

    if (!deletedTask) {
      return res.status(404).json({ message: 'Task not found.' })
    }

    res.json({ message: 'Task deleted successfully.' })
  } catch (error) {
    res.status(500).json({ message: 'Could not delete task.' })
  }
})

app.use((req, res) => {
  res.status(404).json({ message: 'Route not found.' })
})

async function startServer() {
  const mongoConnected = await connectDB()

  if (mongoConnected) {
    dataMode = 'mongodb'
    await seedDatabaseIfNeeded()
  } else {
    dataMode = 'json'
    ensureStoreFile()
    console.log(`Falling back to local JSON storage at ${seedPath}`)
  }

  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`)
  })
}

startServer()
