import { create } from 'zustand'

export interface EditorFile {
  path: string
  content: string
  isDirty: boolean
  language: string
  lastModified?: Date
}

interface EditorState {
  files: EditorFile[]
  currentFile: string | null
  openFiles: string[]

  // Actions
  openFile: (filePath: string) => Promise<void>
  closeFile: (filePath: string) => void
  setCurrentFile: (filePath: string | null) => void
  updateFileContent: (filePath: string, content: string) => void
  saveFile: (filePath: string) => Promise<boolean>
  createFile: (filePath: string, content?: string) => Promise<void>
  deleteFile: (filePath: string) => Promise<void>
}

export const useEditorStore = create<EditorState>((set, get) => ({
  files: [],
  currentFile: null,
  openFiles: [],

  openFile: async (filePath: string) => {
    const { files, openFiles } = get()

    // Check if file is already open
    if (openFiles.includes(filePath)) {
      set({ currentFile: filePath })
      return
    }

    try {
      // Fetch file content from API
      const response = await fetch(`/api/fs/read?path=${encodeURIComponent(filePath)}`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to read file')
      }

      const file: EditorFile = {
        path: filePath,
        content: data.content,
        isDirty: false,
        language: getLanguageFromPath(filePath),
        lastModified: new Date(data.modified),
      }

      set({
        files: [...files, file],
        openFiles: [...openFiles, filePath],
        currentFile: filePath,
      })
    } catch (error) {
      console.error('Failed to open file:', error)
      throw error
    }
  },

  closeFile: (filePath: string) => {
    const { files, openFiles, currentFile } = get()

    const file = files.find(f => f.path === filePath)
    if (file?.isDirty) {
      // In a real app, you'd show a confirmation dialog
      const confirmed = confirm(`File ${filePath} has unsaved changes. Close anyway?`)
      if (!confirmed) return
    }

    set({
      files: files.filter(f => f.path !== filePath),
      openFiles: openFiles.filter(p => p !== filePath),
      currentFile: currentFile === filePath ? (openFiles.find(p => p !== filePath) || null) : currentFile,
    })
  },

  setCurrentFile: (filePath: string | null) => {
    set({ currentFile: filePath })
  },

  updateFileContent: (filePath: string, content: string) => {
    const { files } = get()
    const updatedFiles = files.map(file =>
      file.path === filePath
        ? { ...file, content, isDirty: true }
        : file
    )
    set({ files: updatedFiles })
  },

  saveFile: async (filePath: string) => {
    const { files } = get()
    const file = files.find(f => f.path === filePath)

    if (!file) return false

    try {
      const response = await fetch('/api/fs/write', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filePath,
          content: file.content,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to save file')
      }

      // Mark as clean
      const updatedFiles = files.map(f =>
        f.path === filePath
          ? { ...f, isDirty: false, lastModified: new Date() }
          : f
      )
      set({ files: updatedFiles })

      return true
    } catch (error) {
      console.error('Failed to save file:', error)
      return false
    }
  },

  createFile: async (filePath: string, content = '') => {
    try {
      const response = await fetch('/api/fs/write', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filePath,
          content,
          createDirs: true,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to create file')
      }

      // Add to open files
      const { files, openFiles } = get()
      const newFile: EditorFile = {
        path: filePath,
        content,
        isDirty: false,
        language: getLanguageFromPath(filePath),
        lastModified: new Date(),
      }

      set({
        files: [...files, newFile],
        openFiles: [...openFiles, filePath],
        currentFile: filePath,
      })
    } catch (error) {
      console.error('Failed to create file:', error)
      throw error
    }
  },

  deleteFile: async (filePath: string) => {
    try {
      const response = await fetch(`/api/fs/delete?path=${encodeURIComponent(filePath)}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error('Failed to delete file')
      }

      // Remove from open files
      const { files, openFiles, currentFile } = get()
      set({
        files: files.filter(f => f.path !== filePath),
        openFiles: openFiles.filter(p => p !== filePath),
        currentFile: currentFile === filePath ? null : currentFile,
      })
    } catch (error) {
      console.error('Failed to delete file:', error)
      throw error
    }
  },
}))

function getLanguageFromPath(filePath: string): string {
  const ext = filePath.split('.').pop()?.toLowerCase()
  const languageMap: Record<string, string> = {
    js: 'javascript',
    jsx: 'javascript',
    ts: 'typescript',
    tsx: 'typescript',
    py: 'python',
    java: 'java',
    cpp: 'cpp',
    c: 'c',
    cs: 'csharp',
    php: 'php',
    rb: 'ruby',
    go: 'go',
    rs: 'rust',
    html: 'html',
    css: 'css',
    json: 'json',
    md: 'markdown',
    sql: 'sql',
    yaml: 'yaml',
    yml: 'yaml',
  }
  return languageMap[ext || ''] || 'plaintext'
}
