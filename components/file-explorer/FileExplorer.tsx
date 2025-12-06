'use client'

import React, { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from '@/components/ui/context-menu'
import {
  Folder,
  FolderOpen,
  File,
  FileText,
  Image,
  Code,
  Plus,
  Search,
  RefreshCw,
  MoreVertical,
  Edit,
  Trash2,
  Copy,
  Scissors,
  Download
} from 'lucide-react'
import { useEditorStore } from '@/stores/editorStore'

interface FileItem {
  name: string
  path: string
  type: 'file' | 'directory'
  size?: number
  modified?: Date
  children?: FileItem[]
  isExpanded?: boolean
}

interface FileExplorerProps {
  className?: string
  rootPath?: string
}

export function FileExplorer({ className, rootPath = process.cwd() }: FileExplorerProps) {
  const [files, setFiles] = useState<FileItem[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [selectedPath, setSelectedPath] = useState<string | null>(null)

  const { openFile, createFile, deleteFile } = useEditorStore()

  useEffect(() => {
    loadDirectory(rootPath)
  }, [rootPath])

  const loadDirectory = async (path: string, recursive: boolean = false) => {
    try {
      setLoading(true)
      const response = await fetch(`/api/fs/list?path=${encodeURIComponent(path)}&recursive=${recursive}`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error)
      }

      const fileItems = data.items.map((item: any) => ({
        name: item.name,
        path: item.path,
        type: item.type,
        size: item.size,
        modified: item.modified ? new Date(item.modified) : undefined,
        children: item.type === 'directory' ? [] : undefined,
        isExpanded: false,
      }))

      setFiles(fileItems)
    } catch (error) {
      console.error('Failed to load directory:', error)
    } finally {
      setLoading(false)
    }
  }

  const toggleDirectory = async (fileItem: FileItem) => {
    if (fileItem.type !== 'directory') return

    if (fileItem.children && fileItem.children.length > 0) {
      // Toggle expansion
      fileItem.isExpanded = !fileItem.isExpanded
      setFiles([...files])
    } else {
      // Load children
      try {
        const response = await fetch(`/api/fs/list?path=${encodeURIComponent(fileItem.path)}`)
        const data = await response.json()

        if (response.ok) {
          fileItem.children = data.items.map((item: any) => ({
            name: item.name,
            path: item.path,
            type: item.type,
            size: item.size,
            modified: item.modified ? new Date(item.modified) : undefined,
            children: item.type === 'directory' ? [] : undefined,
            isExpanded: false,
          }))
          fileItem.isExpanded = true
          setFiles([...files])
        }
      } catch (error) {
        console.error('Failed to load subdirectory:', error)
      }
    }
  }

  const handleFileClick = async (fileItem: FileItem) => {
    setSelectedPath(fileItem.path)

    if (fileItem.type === 'directory') {
      await toggleDirectory(fileItem)
    } else {
      // Open file in editor
      await openFile(fileItem.path)
    }
  }

  const handleCreateFile = async () => {
    const fileName = prompt('Enter file name:')
    if (!fileName) return

    const filePath = `${selectedPath || rootPath}/${fileName}`
    await createFile(filePath)
    await loadDirectory(rootPath) // Refresh
  }

  const handleDeleteFile = async (filePath: string) => {
    if (!confirm(`Are you sure you want to delete ${filePath}?`)) return

    await deleteFile(filePath)
    await loadDirectory(rootPath) // Refresh
  }

  const getFileIcon = (fileItem: FileItem) => {
    if (fileItem.type === 'directory') {
      return fileItem.isExpanded ? (
        <FolderOpen className="w-4 h-4 text-blue-500" />
      ) : (
        <Folder className="w-4 h-4 text-blue-500" />
      )
    }

    const ext = fileItem.name.split('.').pop()?.toLowerCase()

    switch (ext) {
      case 'js':
      case 'jsx':
      case 'ts':
      case 'tsx':
      case 'py':
      case 'java':
      case 'cpp':
      case 'c':
      case 'cs':
      case 'php':
      case 'rb':
      case 'go':
      case 'rs':
        return <Code className="w-4 h-4 text-green-500" />
      case 'json':
      case 'xml':
      case 'yaml':
      case 'yml':
        return <FileText className="w-4 h-4 text-purple-500" />
      case 'md':
        return <FileText className="w-4 h-4 text-blue-500" />
      case 'jpg':
      case 'jpeg':
      case 'png':
      case 'gif':
      case 'svg':
        return <Image className="w-4 h-4 text-pink-500" />
      default:
        return <File className="w-4 h-4 text-gray-500" />
    }
  }

  const filteredFiles = files.filter(file =>
    file.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const renderFileItem = (fileItem: FileItem, depth: number = 0) => (
    <ContextMenu key={fileItem.path}>
      <ContextMenuTrigger>
        <div
          className={`flex items-center space-x-2 px-2 py-1 rounded cursor-pointer hover:bg-muted/50 ${
            selectedPath === fileItem.path ? 'bg-muted' : ''
          }`}
          style={{ paddingLeft: `${depth * 16 + 8}px` }}
          onClick={() => handleFileClick(fileItem)}
        >
          {getFileIcon(fileItem)}
          <span className="text-sm truncate flex-1">{fileItem.name}</span>
          {fileItem.size && (
            <span className="text-xs text-muted-foreground">
              {(fileItem.size / 1024).toFixed(1)}KB
            </span>
          )}
        </div>
      </ContextMenuTrigger>

      <ContextMenuContent>
        <ContextMenuItem onClick={() => handleFileClick(fileItem)}>
          Open
        </ContextMenuItem>
        <ContextMenuItem onClick={() => navigator.clipboard.writeText(fileItem.name)}>
          <Copy className="w-4 h-4 mr-2" />
          Copy Name
        </ContextMenuItem>
        <ContextMenuItem onClick={() => navigator.clipboard.writeText(fileItem.path)}>
          <Copy className="w-4 h-4 mr-2" />
          Copy Path
        </ContextMenuItem>
        <ContextMenuItem onClick={handleCreateFile}>
          <Plus className="w-4 h-4 mr-2" />
          New File
        </ContextMenuItem>
        <ContextMenuItem onClick={() => handleDeleteFile(fileItem.path)}>
          <Trash2 className="w-4 h-4 mr-2" />
          Delete
        </ContextMenuItem>
      </ContextMenuContent>

      {/* Render children if expanded */}
      {fileItem.isExpanded && fileItem.children && (
        <div>
          {fileItem.children.map(child => renderFileItem(child, depth + 1))}
        </div>
      )}
    </ContextMenu>
  )

  return (
    <div className={`flex flex-col h-full ${className}`}>
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold">Files</h2>
          <div className="flex items-center space-x-1">
            <Button variant="ghost" size="sm" onClick={() => loadDirectory(rootPath)}>
              <RefreshCw className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={handleCreateFile}>
              <Plus className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search files..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* File List */}
      <ScrollArea className="flex-1">
        <div className="p-2">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="w-5 h-5 animate-spin text-muted-foreground" />
            </div>
          ) : filteredFiles.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              {searchQuery ? 'No files found' : 'No files in directory'}
            </div>
          ) : (
            filteredFiles.map(file => renderFileItem(file))
          )}
        </div>
      </ScrollArea>
    </div>
  )
}
