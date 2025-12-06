'use client'

import React, { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { TerminalIcon, Square, RotateCcw, Settings } from 'lucide-react'
import { io, Socket } from 'socket.io-client'

interface TerminalProps {
  className?: string
}

interface TerminalSession {
  id: string
  cwd: string
  active: boolean
}

export function Terminal({ className }: TerminalProps) {
  const terminalRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const socketRef = useRef<Socket | null>(null)

  const [sessions, setSessions] = useState<TerminalSession[]>([])
  const [currentSession, setCurrentSession] = useState<string | null>(null)
  const [output, setOutput] = useState<string>('')
  const [command, setCommand] = useState('')
  const [isConnected, setIsConnected] = useState(false)
  const [history, setHistory] = useState<string[]>([])
  const [historyIndex, setHistoryIndex] = useState(-1)

  useEffect(() => {
    // Initialize socket connection
    const socket = io('/api/terminal/socket', {
      transports: ['websocket', 'polling'],
    })

    socket.on('connect', () => {
      console.log('Terminal socket connected')
      setIsConnected(true)
    })

    socket.on('disconnect', () => {
      console.log('Terminal socket disconnected')
      setIsConnected(false)
    })

    socket.on('terminal-created', (data: { terminalId: string; pid: number }) => {
      const newSession: TerminalSession = {
        id: data.terminalId,
        cwd: process.cwd(),
        active: true,
      }

      setSessions(prev => [...prev, newSession])
      setCurrentSession(data.terminalId)

      // Clear output for new session
      setOutput(`Terminal session started (PID: ${data.pid})\n$ `)
    })

    socket.on('terminal-output', (data: { terminalId: string; data: string }) => {
      if (data.terminalId === currentSession) {
        setOutput(prev => prev + data.data)
      }
    })

    socket.on('terminal-exit', (data: { terminalId: string; exitCode: number; signal?: string }) => {
      setSessions(prev => prev.map(session =>
        session.id === data.terminalId
          ? { ...session, active: false }
          : session
      ))

      if (data.terminalId === currentSession) {
        setOutput(prev => prev + `\nTerminal exited with code ${data.exitCode}\n`)
      }
    })

    socket.on('terminal-error', (data: { terminalId?: string; message: string }) => {
      console.error('Terminal error:', data.message)
      setOutput(prev => prev + `\nError: ${data.message}\n$ `)
    })

    socketRef.current = socket

    // Create initial terminal session
    socket.emit('create-terminal', {
      cols: 80,
      rows: 24,
      cwd: process.cwd(),
    })

    return () => {
      socket.disconnect()
    }
  }, [])

  useEffect(() => {
    // Auto-scroll to bottom when output changes
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight
    }
  }, [output])

  const handleCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!command.trim() || !currentSession || !socketRef.current) return

    // Add command to history
    setHistory(prev => [...prev, command])
    setHistoryIndex(-1)

    // Send command to terminal
    socketRef.current.emit('terminal-input', {
      terminalId: currentSession,
      input: command + '\n',
    })

    // Clear command input
    setCommand('')
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (history.length > 0) {
        const newIndex = historyIndex === -1 ? history.length - 1 : Math.max(0, historyIndex - 1)
        setHistoryIndex(newIndex)
        setCommand(history[newIndex])
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (historyIndex >= 0) {
        const newIndex = historyIndex + 1
        if (newIndex >= history.length) {
          setHistoryIndex(-1)
          setCommand('')
        } else {
          setHistoryIndex(newIndex)
          setCommand(history[newIndex])
        }
      }
    }
  }

  const createNewTerminal = () => {
    if (!socketRef.current) return

    socketRef.current.emit('create-terminal', {
      cols: 80,
      rows: 24,
      cwd: process.cwd(),
    })
  }

  const killTerminal = (sessionId: string) => {
    if (!socketRef.current) return

    socketRef.current.emit('kill-terminal', { terminalId: sessionId })
  }

  const switchSession = (sessionId: string) => {
    setCurrentSession(sessionId)
    // Load session output (would need to be stored/implemented)
  }

  const currentSessionData = sessions.find(s => s.id === currentSession)

  return (
    <div className={`flex flex-col h-full ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <div className="flex items-center space-x-4">
          <TerminalIcon className="w-5 h-5" />
          <h2 className="font-semibold">Terminal</h2>

          <Badge variant={isConnected ? "default" : "destructive"}>
            {isConnected ? "Connected" : "Disconnected"}
          </Badge>

          {currentSessionData && (
            <Badge variant="outline">
              {currentSessionData.cwd}
            </Badge>
          )}
        </div>

        <div className="flex items-center space-x-2">
          <Button variant="outline" size="sm" onClick={createNewTerminal}>
            New Terminal
          </Button>
          <Button variant="outline" size="sm">
            <Settings className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Sessions Tabs */}
      {sessions.length > 1 && (
        <div className="flex items-center space-x-1 p-2 border-b border-border bg-muted/50">
          {sessions.map((session) => (
            <Button
              key={session.id}
              variant={currentSession === session.id ? "default" : "ghost"}
              size="sm"
              onClick={() => switchSession(session.id)}
              className="relative"
            >
              Terminal {sessions.indexOf(session) + 1}
              {!session.active && (
                <div className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full" />
              )}
              {currentSession === session.id && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="ml-1 h-4 w-4 p-0"
                  onClick={(e) => {
                    e.stopPropagation()
                    killTerminal(session.id)
                  }}
                >
                  <Square className="w-3 h-3" />
                </Button>
              )}
            </Button>
          ))}
        </div>
      )}

      {/* Terminal Output */}
      <div
        ref={terminalRef}
        className="flex-1 p-4 font-mono text-sm bg-black text-green-400 overflow-auto"
        style={{
          fontFamily: 'Monaco, Menlo, "Ubuntu Mono", monospace',
          fontSize: '14px',
          lineHeight: '1.4',
        }}
      >
        <pre className="whitespace-pre-wrap">{output}</pre>
      </div>

      {/* Command Input */}
      <form onSubmit={handleCommandSubmit} className="p-4 border-t border-border">
        <div className="flex items-center space-x-2">
          <span className="text-green-400 font-mono">$</span>
          <Input
            ref={inputRef}
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Enter command..."
            className="flex-1 font-mono"
            disabled={!currentSession || !isConnected}
            autoFocus
          />
          <Button
            type="submit"
            disabled={!command.trim() || !currentSession || !isConnected}
          >
            Run
          </Button>
        </div>

        <div className="text-xs text-muted-foreground mt-2">
          Use ↑↓ arrows for command history • Ctrl+C to interrupt commands
        </div>
      </form>
    </div>
  )
}
