import { NextApiRequest, NextApiResponse } from 'next'
import { Server as ServerIO } from 'socket.io'
import { Server as NetServer } from 'http'
import * as pty from 'node-pty'
import * as os from 'os'

interface SocketServer extends NetServer {
  io?: ServerIO
}

interface SocketWithIO extends SocketIO.Socket {
  server: SocketServer
}

const terminals = new Map<string, pty.IPty>()

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  // Socket.IO server setup
  const httpServer: SocketServer = res.socket?.server as any
  const io = httpServer.io

  if (!io) {
    const io = new ServerIO(httpServer, {
      path: '/api/terminal/socket',
      cors: {
        origin: '*',
        methods: ['GET', 'POST'],
      },
    })

    httpServer.io = io

    io.on('connection', (socket: SocketWithIO) => {
      console.log('Terminal socket connected:', socket.id)

      socket.on('create-terminal', (options: {
        cols?: number
        rows?: number
        cwd?: string
        env?: Record<string, string>
      } = {}) => {
        try {
          const terminalId = `term_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

          // Create PTY process
          const ptyProcess = pty.spawn(
            process.platform === 'win32' ? 'cmd.exe' : 'bash',
            [],
            {
              name: 'xterm-color',
              cols: options.cols || 80,
              rows: options.rows || 24,
              cwd: options.cwd || process.cwd(),
              env: {
                ...process.env,
                ...options.env,
                TERM: 'xterm-256color',
              },
            }
          )

          terminals.set(terminalId, ptyProcess)

          // Handle PTY output
          ptyProcess.onData((data) => {
            socket.emit('terminal-output', {
              terminalId,
              data,
            })
          })

          // Handle PTY exit
          ptyProcess.onExit(({ exitCode, signal }) => {
            socket.emit('terminal-exit', {
              terminalId,
              exitCode,
              signal,
            })
            terminals.delete(terminalId)
          })

          socket.emit('terminal-created', {
            terminalId,
            pid: ptyProcess.pid,
          })

          console.log(`Terminal ${terminalId} created with PID ${ptyProcess.pid}`)
        } catch (error) {
          console.error('Failed to create terminal:', error)
          socket.emit('terminal-error', {
            message: 'Failed to create terminal',
            error: error instanceof Error ? error.message : 'Unknown error',
          })
        }
      })

      socket.on('terminal-input', (data: {
        terminalId: string
        input: string
      }) => {
        const { terminalId, input } = data
        const ptyProcess = terminals.get(terminalId)

        if (!ptyProcess) {
          socket.emit('terminal-error', {
            terminalId,
            message: 'Terminal not found',
          })
          return
        }

        try {
          ptyProcess.write(input)
        } catch (error) {
          console.error('Failed to write to terminal:', error)
          socket.emit('terminal-error', {
            terminalId,
            message: 'Failed to write to terminal',
          })
        }
      })

      socket.on('resize-terminal', (data: {
        terminalId: string
        cols: number
        rows: number
      }) => {
        const { terminalId, cols, rows } = data
        const ptyProcess = terminals.get(terminalId)

        if (!ptyProcess) {
          socket.emit('terminal-error', {
            terminalId,
            message: 'Terminal not found',
          })
          return
        }

        try {
          ptyProcess.resize(cols, rows)
        } catch (error) {
          console.error('Failed to resize terminal:', error)
          socket.emit('terminal-error', {
            terminalId,
            message: 'Failed to resize terminal',
          })
        }
      })

      socket.on('kill-terminal', (data: { terminalId: string }) => {
        const { terminalId } = data
        const ptyProcess = terminals.get(terminalId)

        if (!ptyProcess) {
          socket.emit('terminal-error', {
            terminalId,
            message: 'Terminal not found',
          })
          return
        }

        try {
          ptyProcess.kill()
          terminals.delete(terminalId)
          socket.emit('terminal-killed', { terminalId })
        } catch (error) {
          console.error('Failed to kill terminal:', error)
          socket.emit('terminal-error', {
            terminalId,
            message: 'Failed to kill terminal',
          })
        }
      })

      socket.on('disconnect', () => {
        console.log('Terminal socket disconnected:', socket.id)
        // Clean up any terminals associated with this socket
        // Note: In a production app, you'd track which terminals belong to which sockets
      })
    })
  }

  res.end()
}
