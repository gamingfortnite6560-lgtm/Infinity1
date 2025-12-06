# AI Cursor IDE

A fully original AI-powered coding IDE inspired by Cursor, with unlimited usage and no token restrictions.

## 🚀 Features

- **AI Chat Panel**: Unlimited conversations with AI assistant
- **AI Code Agent**: Intelligent code editing and task planning
- **Inline AI Edits**: Highlight code and edit with AI
- **AI Autocomplete**: Multi-line intelligent code completion
- **File System Integration**: Full read/write/create/delete operations
- **Git Integration**: Commit, branch, merge, diff, and history
- **Terminal**: Realtime sandbox terminal with websockets
- **Vector Search**: Semantic code search using embeddings

## 🛠 Tech Stack

### Frontend
- Next.js 14 (App Router)
- React 18
- Tailwind CSS
- Shadcn/ui components
- Monaco Editor
- Zustand (state management)
- Socket.IO client

### Backend
- Next.js API routes
- Node.js file system APIs
- Socket.IO server
- Simple Git library

### AI Integration
- Flexible provider system (OpenAI, Anthropic, Local LLM)
- FAISS vector database
- Custom embedding generation

## 📦 Installation

### Prerequisites

- Node.js 18+ and npm
- Git (optional, for version control features)

### Quick Start

1. **Clone and install dependencies:**
```bash
git clone <repository-url>
cd ai-cursor-ide
npm install
```

2. **Set up environment variables:**
```bash
cp .env.example .env.local
```

Edit `.env.local` with your API keys:

```env
# AI Provider API Keys (choose one or more)
OPENAI_API_KEY=your_openai_api_key_here
ANTHROPIC_API_KEY=your_anthropic_api_key_here

# Optional: Local LLM Configuration
LOCAL_LLM_URL=http://localhost:11434

# Optional: Custom vector database path
VECTOR_DB_PATH=./data/vectors
```

3. **Run the development server:**
```bash
npm run dev
```

4. **Open your browser:**
Navigate to `http://localhost:3000`

## 🔧 Configuration

### AI Providers

The IDE supports multiple AI providers with automatic routing:

#### OpenAI (Default)
- Set `OPENAI_API_KEY` in your environment
- Supports GPT-4, GPT-3.5-turbo
- Used for chat, code editing, and autocomplete

#### Anthropic
- Set `ANTHROPIC_API_KEY` in your environment
- Supports Claude models
- Excellent for code analysis and reasoning

#### Local LLM
- Set `LOCAL_LLM_URL` to your local LLM server (e.g., Ollama)
- Run models locally for privacy
- Supports any Ollama-compatible model

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `OPENAI_API_KEY` | OpenAI API key | - |
| `ANTHROPIC_API_KEY` | Anthropic API key | - |
| `LOCAL_LLM_URL` | Local LLM server URL | `http://localhost:11434` |
| `VECTOR_DB_PATH` | Vector database storage path | `./data/vectors` |
| `DEFAULT_AI_PROVIDER` | Default AI provider | `openai` |

## 🎯 Usage

### Basic Workflow

1. **Open a project:**
   - The IDE will scan your current directory
   - File explorer shows your project structure

2. **Chat with AI:**
   - Use the chat panel to ask questions
   - Request code changes or explanations
   - No usage limits or token restrictions

3. **Edit code with AI:**
   - Open files in the Monaco editor
   - Highlight code and click "Edit with AI"
   - The AI agent will plan and execute changes

4. **Use terminal:**
   - Realtime terminal with full shell access
   - Run commands, install packages, etc.

5. **Git operations:**
   - Create commits, branches, merges
   - View diffs and history

### AI Agent Commands

The AI agent can understand natural language commands:

- "Add error handling to the login function"
- "Optimize this database query"
- "Create a new React component for user profile"
- "Refactor this class to use dependency injection"
- "Add unit tests for the API endpoints"

### Keyboard Shortcuts

- `Ctrl+Enter`: Send chat message
- `Ctrl+S`: Save current file
- `Ctrl+Shift+P`: Command palette (future feature)
- `Ctrl+B`: Toggle file explorer

## 🔌 API Endpoints

### Chat
- `POST /api/chat` - Send messages to AI

### Agent
- `POST /api/agent/run` - Execute AI agent tasks
- `POST /api/agent/plan` - Plan tasks without execution
- `POST /api/agent/apply-diff` - Apply code changes

### File System
- `GET /api/fs/read` - Read file contents
- `POST /api/fs/write` - Write/create files
- `GET /api/fs/list` - List directory contents
- `GET /api/fs/search` - Search files/code
- `POST /api/fs/rename` - Rename/move files
- `DELETE /api/fs/delete` - Delete files/directories

### Git
- `POST /api/git/commit` - Create commits
- `GET /api/git/branches` - List branches
- `POST /api/git/branches` - Create branches

### Autocomplete
- `POST /api/autocomplete` - Get AI-powered completions

### Terminal
- `GET /api/terminal/socket` - WebSocket terminal connection

## 🏗 Architecture

### Core Systems

1. **AI Provider System** (`lib/ai/`)
   - Pluggable provider architecture
   - Automatic model routing
   - Streaming support

2. **Agent System** (`lib/agent/`)
   - Task planning and execution
   - Safety checks and validation
   - Code rewriting engine
   - Diff generation and application

3. **Vector Search** (`lib/vector/`)
   - FAISS-based semantic search
   - Code embeddings for context
   - Efficient similarity search

4. **File System Integration**
   - Secure file operations
   - Path validation and sanitization
   - Real-time file watching

### State Management

- **Zustand stores** for client state
- **Persistent chat history**
- **File editor state**
- **Agent execution tracking**

## 🔒 Security

- **No token limits**: Unlimited AI usage
- **Path validation**: Prevents access to sensitive files
- **Command sanitization**: Safe terminal operations
- **Input validation**: All API endpoints validate inputs

## 🚀 Deployment

### Development
```bash
npm run dev
```

### Production Build
```bash
npm run build
npm start
```

### Docker (Optional)
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

## 🧪 Testing

Run the test suite:
```bash
npm test
```

## 📚 Expansion Guides

### Adding New AI Providers

1. Create provider class in `lib/ai/providers/`
2. Implement the `AIProvider` interface
3. Add to `modelRouter.ts`
4. Update environment configuration

### Adding Agent Tools

1. Create tool class in `lib/agent/tools/`
2. Implement tool interface
3. Register in `AgentManager`
4. Update safety checks if needed

### Adding UI Features

1. Create component in `components/`
2. Add to main layout
3. Connect to Zustand store
4. Update routing if needed

### Customizing Themes

1. Modify `tailwind.config.js`
2. Update CSS variables in `globals.css`
3. Customize Monaco theme in editor component

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- Inspired by Cursor IDE
- Built with Next.js, Monaco Editor, and modern web technologies
- AI integration powered by various LLM providers
