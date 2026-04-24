import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const rootDir = path.resolve(__dirname, '..')

const children = []

function startProcess(name, command, args, cwd) {
  const child = spawn(command, args, {
    cwd,
    env: process.env,
    shell: process.platform === 'win32',
    stdio: 'inherit',
  })

  child.on('exit', (code) => {
    if (code !== 0) {
      console.error(`${name} exited with code ${code ?? 'unknown'}`)
      shutdown(code ?? 1)
    }
  })

  children.push(child)
}

function shutdown(exitCode = 0) {
  for (const child of children) {
    if (!child.killed) {
      child.kill('SIGTERM')
    }
  }

  process.exit(exitCode)
}

process.on('SIGINT', () => shutdown(0))
process.on('SIGTERM', () => shutdown(0))

console.log('Starting Project & Task Tracking System frontend and backend...')

startProcess('backend', 'npm', ['run', 'dev'], path.join(rootDir, 'backend'))
startProcess('frontend', 'npm', ['run', 'dev:client'], rootDir)
