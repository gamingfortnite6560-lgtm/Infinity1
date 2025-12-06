import { create } from 'zustand'

interface AgentState {
  isRunning: boolean
  currentTask: string | null
  tasks: Array<{
    id: string
    description: string
    status: 'pending' | 'running' | 'completed' | 'failed'
  }>
  setRunning: (running: boolean) => void
  setCurrentTask: (task: string | null) => void
  addTask: (task: { id: string; description: string }) => void
  updateTask: (id: string, status: 'pending' | 'running' | 'completed' | 'failed') => void
  clearTasks: () => void
}

export const useAgentStore = create<AgentState>((set) => ({
  isRunning: false,
  currentTask: null,
  tasks: [],

  setRunning: (running) => set({ isRunning: running }),

  setCurrentTask: (task) => set({ currentTask: task }),

  addTask: (task) => set((state) => ({
    tasks: [...state.tasks, { ...task, status: 'pending' }]
  })),

  updateTask: (id, status) => set((state) => ({
    tasks: state.tasks.map(task =>
      task.id === id ? { ...task, status } : task
    )
  })),

  clearTasks: () => set({ tasks: [] }),
}))
