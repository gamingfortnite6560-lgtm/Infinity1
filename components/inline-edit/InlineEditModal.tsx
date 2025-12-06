'use client'

import React, { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Loader2, Zap, Eye, Check, X, AlertTriangle, Lightbulb } from 'lucide-react'
import { DiffViewer } from '@/components/diff/DiffViewer'
import { useAgentStore } from '@/stores/agentStore'

interface InlineEditModalProps {
  isOpen: boolean
  onClose: () => void
  selectedCode: string
  filePath: string
  lineRange: [number, number]
  onApplyChanges: (diffResult: any) => void
}

interface EditSuggestion {
  text: string
  explanation: string
  confidence: number
}

export function InlineEditModal({
  isOpen,
  onClose,
  selectedCode,
  filePath,
  lineRange,
  onApplyChanges
}: InlineEditModalProps) {
  const [instruction, setInstruction] = useState('')
  const [suggestions, setSuggestions] = useState<EditSuggestion[]>([])
  const [selectedSuggestion, setSelectedSuggestion] = useState<EditSuggestion | null>(null)
  const [diffResult, setDiffResult] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState('edit')

  const { setRunning, setCurrentTask } = useAgentStore()

  useEffect(() => {
    if (isOpen) {
      // Reset state when modal opens
      setInstruction('')
      setSuggestions([])
      setSelectedSuggestion(null)
      setDiffResult(null)
      setError(null)
      setActiveTab('edit')
    }
  }, [isOpen])

  const generateSuggestions = async () => {
    if (!instruction.trim()) return

    setLoading(true)
    setError(null)

    try {
      setRunning(true)
      setCurrentTask('Generating AI suggestions')

      const response = await fetch('/api/agent/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: instruction,
          context: {
            filePath,
            selection: selectedCode,
            lineRange,
          },
          config: {
            enableSafetyChecks: true,
            autoApplyChanges: false,
          },
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Failed to generate suggestions')
      }

      // For now, we'll simulate multiple suggestions
      // In a real implementation, you'd get multiple options from the AI
      const mockSuggestions: EditSuggestion[] = [
        {
          text: result.result?.newCode || 'Generated code would appear here',
          explanation: 'AI-generated suggestion based on your instruction',
          confidence: 0.85,
        },
        {
          text: `// Alternative approach\n${selectedCode}\n// Modified version`,
          explanation: 'Alternative implementation approach',
          confidence: 0.75,
        },
      ]

      setSuggestions(mockSuggestions)
      setSelectedSuggestion(mockSuggestions[0])
      setActiveTab('suggestions')

    } catch (error) {
      console.error('Generate suggestions error:', error)
      setError(error instanceof Error ? error.message : 'Failed to generate suggestions')
    } finally {
      setLoading(false)
      setRunning(false)
      setCurrentTask(null)
    }
  }

  const generateDiff = async (suggestion: EditSuggestion) => {
    setLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/agent/apply-diff', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          originalCode: selectedCode,
          newCode: suggestion.text,
          options: {
            filePath,
            lineRange,
          },
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Failed to generate diff')
      }

      setDiffResult(result.diffResult)
      setActiveTab('preview')

    } catch (error) {
      console.error('Generate diff error:', error)
      setError(error instanceof Error ? error.message : 'Failed to generate diff')
    } finally {
      setLoading(false)
    }
  }

  const applyChanges = async () => {
    if (!diffResult) return

    setLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/agent/apply-diff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          diffResult,
          confirm: true,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Failed to apply changes')
      }

      onApplyChanges(diffResult)
      onClose()

    } catch (error) {
      console.error('Apply changes error:', error)
      setError(error instanceof Error ? error.message : 'Failed to apply changes')
    } finally {
      setLoading(false)
    }
  }

  const handleSuggestionSelect = (suggestion: EditSuggestion) => {
    setSelectedSuggestion(suggestion)
  }

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-green-600'
    if (confidence >= 0.6) return 'text-yellow-600'
    return 'text-red-600'
  }

  const getConfidenceLabel = (confidence: number) => {
    if (confidence >= 0.8) return 'High'
    if (confidence >= 0.6) return 'Medium'
    return 'Low'
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <Zap className="w-5 h-5 mr-2" />
            Edit with AI
          </DialogTitle>
          <DialogDescription>
            Describe how you want to modify the selected code
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 overflow-hidden">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="edit">Edit</TabsTrigger>
            <TabsTrigger value="suggestions" disabled={suggestions.length === 0}>
              Suggestions ({suggestions.length})
            </TabsTrigger>
            <TabsTrigger value="preview" disabled={!diffResult}>
              Preview
            </TabsTrigger>
          </TabsList>

          <TabsContent value="edit" className="space-y-4 mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Selected Code</CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-32">
                  <pre className="text-sm bg-muted p-3 rounded font-mono whitespace-pre-wrap">
                    {selectedCode}
                  </pre>
                </ScrollArea>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">What would you like to do?</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Textarea
                  placeholder="e.g., Add error handling, optimize performance, add comments, refactor to use async/await..."
                  value={instruction}
                  onChange={(e) => setInstruction(e.target.value)}
                  rows={3}
                />

                <div className="flex items-center justify-between">
                  <div className="text-sm text-muted-foreground">
                    File: {filePath} (lines {lineRange[0] + 1}-{lineRange[1] + 1})
                  </div>
                  <Button
                    onClick={generateSuggestions}
                    disabled={!instruction.trim() || loading}
                  >
                    {loading ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Zap className="w-4 h-4 mr-2" />
                    )}
                    Generate Suggestions
                  </Button>
                </div>
              </CardContent>
            </Card>

            {error && (
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
          </TabsContent>

          <TabsContent value="suggestions" className="space-y-4 mt-4">
            <ScrollArea className="h-96">
              <div className="space-y-3">
                {suggestions.map((suggestion, index) => (
                  <Card
                    key={index}
                    className={`cursor-pointer transition-colors ${
                      selectedSuggestion === suggestion
                        ? 'ring-2 ring-primary'
                        : 'hover:bg-muted/50'
                    }`}
                    onClick={() => handleSuggestionSelect(suggestion)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center space-x-2">
                          <Badge variant="outline">
                            Option {index + 1}
                          </Badge>
                          <span className={`text-sm ${getConfidenceColor(suggestion.confidence)}`}>
                            {getConfidenceLabel(suggestion.confidence)} confidence
                          </span>
                        </div>
                        {selectedSuggestion === suggestion && (
                          <Check className="w-4 h-4 text-primary" />
                        )}
                      </div>

                      <p className="text-sm text-muted-foreground mb-3">
                        {suggestion.explanation}
                      </p>

                      <ScrollArea className="h-24">
                        <pre className="text-xs bg-muted p-2 rounded font-mono whitespace-pre-wrap">
                          {suggestion.text}
                        </pre>
                      </ScrollArea>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </ScrollArea>

            <div className="flex justify-end space-x-2">
              <Button
                variant="outline"
                onClick={() => setActiveTab('edit')}
              >
                Back
              </Button>
              <Button
                onClick={() => selectedSuggestion && generateDiff(selectedSuggestion)}
                disabled={!selectedSuggestion || loading}
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Eye className="w-4 h-4 mr-2" />
                )}
                Preview Changes
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="preview" className="mt-4">
            {diffResult && (
              <div className="space-y-4">
                <DiffViewer
                  diffResult={diffResult}
                  onAccept={applyChanges}
                  onReject={() => setActiveTab('suggestions')}
                  readonly={false}
                />

                <div className="flex justify-end space-x-2">
                  <Button
                    variant="outline"
                    onClick={() => setActiveTab('suggestions')}
                  >
                    Back
                  </Button>
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
