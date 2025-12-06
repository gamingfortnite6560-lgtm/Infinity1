'use client'

import React, { useRef, useEffect, useState } from 'react'
import Editor, { Monaco } from '@monaco-editor/react'
import { useEditorStore } from '@/stores/editorStore'
import { useAgentStore } from '@/stores/agentStore'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { InlineEditModal } from '@/components/inline-edit/InlineEditModal'
import { Edit, Play, Lightbulb, Zap, FileText } from 'lucide-react'

interface EditorProps {
  className?: string
}

export function EditorComponent({ className }: EditorProps) {
  const editorRef = useRef<any>(null)
  const monacoRef = useRef<Monaco | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [selectedCode, setSelectedCode] = useState('')
  const [selectedRange, setSelectedRange] = useState<[number, number]>([0, 0])

  const {
    currentFile,
    files,
    setCurrentFile,
    updateFileContent,
    openFile,
  } = useEditorStore()

  const { setRunning, setCurrentTask } = useAgentStore()

  useEffect(() => {
    if (editorRef.current && currentFile) {
      // Load file content when current file changes
      const file = files.find(f => f.path === currentFile)
      if (file && file.content !== undefined) {
        editorRef.current.setValue(file.content)
      }
    }
  }, [currentFile, files])

  const handleEditorDidMount = (editor: any, monaco: Monaco) => {
    editorRef.current = editor
    monacoRef.current = monaco
    setIsLoading(false)

    // Configure Monaco
    monaco.editor.defineTheme('customTheme', {
      base: 'vs-dark',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#0f172a',
      }
    })

    monaco.editor.setTheme('customTheme')

    // Set up autocompletion
    monaco.languages.registerCompletionItemProvider('javascript', {
      provideCompletionItems: async (model, position) => {
        try {
          const response = await fetch('/api/autocomplete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              code: model.getValue(),
              cursorPosition: { line: position.lineNumber, column: position.column },
              language: 'javascript',
            }),
          })

          const data = await response.json()
          return {
            suggestions: data.suggestions?.map((suggestion: any) => ({
              label: suggestion.displayText,
              kind: monaco.languages.CompletionItemKind[suggestion.kind as keyof typeof monaco.languages.CompletionItemKind] || monaco.languages.CompletionItemKind.Text,
              insertText: suggestion.text,
              detail: suggestion.detail,
              documentation: suggestion.documentation,
            })) || [],
          }
        } catch (error) {
          console.error('Autocomplete error:', error)
          return { suggestions: [] }
        }
      },
    })

    // Handle content changes
    editor.onDidChangeModelContent(() => {
      const value = editor.getValue()
      if (currentFile) {
        updateFileContent(currentFile, value)
      }
    })
  }

  const handleEditWithAI = () => {
    if (!editorRef.current || !currentFile) return

    const editor = editorRef.current
    const selection = editor.getSelection()
    const selectedText = editor.getModel().getValueInRange(selection)

    if (!selectedText.trim()) {
      alert('Please select some code to edit with AI')
      return
    }

    setSelectedCode(selectedText)
    setSelectedRange([selection.startLineNumber - 1, selection.endLineNumber - 1])
    setIsEditModalOpen(true)
  }

  const handleApplyChanges = (diffResult: any) => {
    // The changes are already applied by the modal
    // Just refresh the file content in the store
    if (currentFile && editorRef.current) {
      const newContent = editorRef.current.getValue()
      updateFileContent(currentFile, newContent)
    }
  }

  const getLanguageFromFile = (filePath: string): string => {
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

  if (!currentFile) {
    return (
      <div className={`flex items-center justify-center h-full ${className}`}>
        <div className="text-center text-muted-foreground">
          <FileText className="w-12 h-12 mx-auto mb-4" />
          <p>Select a file to start editing</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`relative h-full ${className}`}>
      {/* Toolbar */}
      <div className="flex items-center justify-between p-2 border-b border-border bg-muted/50">
        <div className="flex items-center space-x-2">
          <Badge variant="outline">{currentFile}</Badge>
          <Badge variant="secondary">{getLanguageFromFile(currentFile)}</Badge>
        </div>

        <div className="flex items-center space-x-2">
          <Button
            size="sm"
            variant="outline"
            onClick={handleEditWithAI}
            disabled={isLoading}
          >
            <Zap className="w-4 h-4 mr-2" />
            Edit with AI
          </Button>
          <Button size="sm" variant="outline" disabled={isLoading}>
            <Lightbulb className="w-4 h-4 mr-2" />
            Suggest
          </Button>
        </div>
      </div>

      {/* Editor */}
      <div className="h-[calc(100%-60px)]">
        <Editor
          height="100%"
          language={getLanguageFromFile(currentFile)}
          value=""
          onMount={handleEditorDidMount}
          options={{
            minimap: { enabled: true },
            fontSize: 14,
            lineNumbers: 'on',
            roundedSelection: false,
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 2,
            insertSpaces: true,
            wordWrap: 'on',
            folding: true,
            lineDecorationsWidth: 10,
            lineNumbersMinChars: 3,
            glyphMargin: true,
            contextmenu: true,
            quickSuggestions: {
              other: true,
              comments: true,
              strings: true,
            },
            suggestOnTriggerCharacters: true,
          }}
          loading={
            <div className="flex items-center justify-center h-full">
              <div className="text-muted-foreground">Loading editor...</div>
            </div>
          }
        />
      </div>

      {/* Inline Edit Modal */}
      <InlineEditModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        selectedCode={selectedCode}
        filePath={currentFile || ''}
        lineRange={selectedRange}
        onApplyChanges={handleApplyChanges}
      />
    </div>
  )
}
