'use client'

import React, { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Check, X, Eye, EyeOff, Plus, Minus, Edit } from 'lucide-react'
import { DiffResult } from '@/lib/agent/DiffEngine'

interface DiffViewerProps {
  diffResult: DiffResult
  onAccept?: () => void
  onReject?: () => void
  onPreview?: () => void
  readonly?: boolean
}

export function DiffViewer({
  diffResult,
  onAccept,
  onReject,
  onPreview,
  readonly = false
}: DiffViewerProps) {
  const [showPreview, setShowPreview] = useState(false)
  const [acceptedChanges, setAcceptedChanges] = useState<Set<number>>(new Set())

  const toggleChangeAcceptance = (index: number) => {
    const newAccepted = new Set(acceptedChanges)
    if (newAccepted.has(index)) {
      newAccepted.delete(index)
    } else {
      newAccepted.add(index)
    }
    setAcceptedChanges(newAccepted)
  }

  const acceptAllChanges = () => {
    setAcceptedChanges(new Set(diffResult.changes.map((_, i) => i)))
  }

  const rejectAllChanges = () => {
    setAcceptedChanges(new Set())
  }

  const getChangeIcon = (type: string) => {
    switch (type) {
      case 'add':
        return <Plus className="w-4 h-4 text-green-500" />
      case 'remove':
        return <Minus className="w-4 h-4 text-red-500" />
      case 'modify':
        return <Edit className="w-4 h-4 text-yellow-500" />
      default:
        return <Edit className="w-4 h-4" />
    }
  }

  const getChangeColor = (type: string) => {
    switch (type) {
      case 'add':
        return 'text-green-600 bg-green-50 border-green-200'
      case 'remove':
        return 'text-red-600 bg-red-50 border-red-200'
      case 'modify':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200'
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200'
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <div className="flex items-center space-x-4">
          <h3 className="text-lg font-semibold">Code Changes</h3>
          <Badge variant="outline">{diffResult.filePath}</Badge>
          <div className="flex items-center space-x-2 text-sm text-muted-foreground">
            <span>+{diffResult.summary.additions}</span>
            <span>-{diffResult.summary.deletions}</span>
            <span>~{diffResult.summary.modifications}</span>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowPreview(!showPreview)}
          >
            {showPreview ? <EyeOff className="w-4 h-4 mr-2" /> : <Eye className="w-4 h-4 mr-2" />}
            {showPreview ? 'Hide' : 'Show'} Preview
          </Button>

          {!readonly && (
            <>
              <Button variant="outline" size="sm" onClick={acceptAllChanges}>
                Accept All
              </Button>
              <Button variant="outline" size="sm" onClick={rejectAllChanges}>
                Reject All
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 flex">
        {/* Changes List */}
        <div className="w-1/2 border-r border-border">
          <ScrollArea className="h-full">
            <div className="p-4 space-y-2">
              {diffResult.changes.map((change, index) => (
                <Card
                  key={index}
                  className={`p-3 cursor-pointer transition-colors ${
                    acceptedChanges.has(index)
                      ? 'ring-2 ring-green-500 bg-green-50'
                      : 'hover:bg-muted/50'
                  } ${getChangeColor(change.type)}`}
                  onClick={() => !readonly && toggleChangeAcceptance(index)}
                >
                  <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0 mt-0.5">
                      {getChangeIcon(change.type)}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">
                          Line {change.lineNumber}
                        </span>
                        {!readonly && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation()
                              toggleChangeAcceptance(index)
                            }}
                            className="h-6 w-6 p-0"
                          >
                            {acceptedChanges.has(index) ? (
                              <Check className="w-3 h-3 text-green-600" />
                            ) : (
                              <X className="w-3 h-3 text-gray-400" />
                            )}
                          </Button>
                        )}
                      </div>

                      <div className="mt-2 space-y-1">
                        {change.oldContent && (
                          <div className="text-sm opacity-75 line-through">
                            {change.oldContent}
                          </div>
                        )}
                        {change.newContent && (
                          <div className="text-sm font-medium">
                            {change.newContent}
                          </div>
                        )}
                      </div>

                      {change.context && change.context.length > 0 && (
                        <details className="mt-2">
                          <summary className="text-xs text-muted-foreground cursor-pointer">
                            Context ({change.context.length} lines)
                          </summary>
                          <pre className="mt-1 text-xs bg-muted p-2 rounded overflow-x-auto">
                            {change.context.join('\n')}
                          </pre>
                        </details>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </ScrollArea>
        </div>

        {/* Preview */}
        {showPreview && (
          <div className="w-1/2">
            <ScrollArea className="h-full">
              <div className="p-4">
                <h4 className="text-sm font-medium mb-3">Preview</h4>
                <pre className="text-sm bg-muted p-4 rounded-lg overflow-x-auto whitespace-pre-wrap">
                  {diffResult.newContent}
                </pre>
              </div>
            </ScrollArea>
          </div>
        )}
      </div>

      {/* Footer */}
      {!readonly && (
        <div className="flex items-center justify-between p-4 border-t border-border">
          <div className="text-sm text-muted-foreground">
            {acceptedChanges.size} of {diffResult.changes.length} changes selected
          </div>

          <div className="flex items-center space-x-2">
            {onPreview && (
              <Button variant="outline" onClick={onPreview}>
                Preview
              </Button>
            )}
            {onReject && (
              <Button variant="outline" onClick={onReject}>
                Reject
              </Button>
            )}
            {onAccept && (
              <Button
                onClick={onAccept}
                disabled={acceptedChanges.size === 0}
              >
                Apply Changes ({acceptedChanges.size})
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
