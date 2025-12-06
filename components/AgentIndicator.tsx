'use client'

import React, { useState, useEffect } from 'react'
import { useAgentStore } from '@/stores/agentStore'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Progress } from '@/components/ui/progress'
import { Loader2, CheckCircle, XCircle, AlertCircle, Info, Zap } from 'lucide-react'

export function AgentIndicator() {
  const { isRunning, currentTask, tasks } = useAgentStore()
  const [showDetails, setShowDetails] = useState(false)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    if (isRunning && tasks.length > 0) {
      const completedTasks = tasks.filter(task => task.status === 'completed').length
      const totalTasks = tasks.length
      setProgress((completedTasks / totalTasks) * 100)
    } else {
      setProgress(0)
    }
  }, [isRunning, tasks])

  if (!isRunning && !currentTask && tasks.length === 0) {
    return null
  }

  const runningTasks = tasks.filter(task => task.status === 'running')
  const completedTasks = tasks.filter(task => task.status === 'completed')
  const failedTasks = tasks.filter(task => task.status === 'failed')

  const getStatusIcon = () => {
    if (failedTasks.length > 0) {
      return <XCircle className="w-4 h-4 text-red-500" />
    }
    if (isRunning) {
      return <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
    }
    if (completedTasks.length > 0) {
      return <CheckCircle className="w-4 h-4 text-green-500" />
    }
    return <Info className="w-4 h-4 text-gray-500" />
  }

  const getStatusVariant = (): "default" | "secondary" | "destructive" => {
    if (failedTasks.length > 0) return "destructive"
    if (isRunning) return "default"
    return "secondary"
  }

  const getStatusText = () => {
    if (failedTasks.length > 0) {
      return `Failed (${failedTasks.length})`
    }
    if (isRunning) {
      return currentTask || `Running (${runningTasks.length})`
    }
    if (completedTasks.length > 0) {
      return `Completed (${completedTasks.length})`
    }
    return 'Ready'
  }

  return (
    <Popover open={showDetails} onOpenChange={setShowDetails}>
      <PopoverTrigger asChild>
        <Badge
          variant={getStatusVariant()}
          className="flex items-center space-x-2 cursor-pointer hover:opacity-80 transition-opacity"
        >
          {getStatusIcon()}
          <span className="text-xs">{getStatusText()}</span>
          {tasks.length > 0 && (
            <Badge variant="outline" className="ml-1 text-xs px-1 py-0">
              {tasks.length}
            </Badge>
          )}
        </Badge>
      </PopoverTrigger>

      <PopoverContent className="w-80" align="end">
        <div className="space-y-4">
          <div className="flex items-center space-x-2">
            <Zap className="w-5 h-5 text-primary" />
            <h4 className="font-semibold">AI Agent Status</h4>
          </div>

          {isRunning && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Progress</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>
          )}

          <div className="space-y-2">
            <h5 className="text-sm font-medium">Tasks</h5>
            <div className="space-y-1">
              {tasks.length === 0 ? (
                <p className="text-sm text-muted-foreground">No active tasks</p>
              ) : (
                tasks.slice(0, 5).map((task) => (
                  <div key={task.id} className="flex items-center justify-between text-sm">
                    <span className="truncate flex-1 mr-2">{task.description}</span>
                    <Badge
                      variant={
                        task.status === 'completed' ? 'default' :
                        task.status === 'running' ? 'secondary' :
                        task.status === 'failed' ? 'destructive' : 'outline'
                      }
                      className="text-xs"
                    >
                      {task.status}
                    </Badge>
                  </div>
                ))
              )}
              {tasks.length > 5 && (
                <p className="text-xs text-muted-foreground">
                  ... and {tasks.length - 5} more tasks
                </p>
              )}
            </div>
          </div>

          {currentTask && (
            <div className="pt-2 border-t">
              <p className="text-sm">
                <span className="font-medium">Current:</span> {currentTask}
              </p>
            </div>
          )}

          <div className="flex justify-between text-xs text-muted-foreground pt-2 border-t">
            <span>Running: {runningTasks.length}</span>
            <span>Completed: {completedTasks.length}</span>
            <span>Failed: {failedTasks.length}</span>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
