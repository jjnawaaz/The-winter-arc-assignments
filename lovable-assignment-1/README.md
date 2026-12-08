# Lovable Assignment

Your task is to build a file-based chat agent using Express.

## Setup

```bash
bun install
cp .env.example .env        # Then paste your OpenRouter API key
bun run seed                 # Creates sample data in /data/
bun run start                # Starts the server on port 3000
```

---

## Phase 1 File-Based Storage

Implement the helper functions in `src/storage/index.ts`.

- [ ] **1.1** Implement `generateId()` — return `crypto.randomUUID()`
- [ ] **1.2** Implement `saveProject(project)` — write JSON to `/data/<id>.json` using `Bun.write()`
- [ ] **1.3** Implement `loadProject(id)` — read from `/data/<id>.json` using `Bun.file()`, return `null` if not found
- [ ] **1.4** Implement `listProjects()` — read all `.json` files from `/data/`, parse and return them
- [ ] **1.5** Implement `deleteProject(id)` — delete the JSON file using `unlink()`

**Verify:**
```bash
bun test tests/phase1.test.ts
```

---

## Phase 2 AI Agent Setup

- [ ] **2.1** Set your `API_KEY` in `.env`
- [ ] **2.2** Implement `src/testAI.ts` — send one prompt via OpenRouter SDK, print the response
- [ ] **2.3** Implement `convertStoredMessagesToInputs()` in `src/agent/convert.ts` — converts our stored Message[] into the InputsUnion1[] format the Responses API expects. Your CLI agent kept inputs in memory; now they're on disk, so you need to rebuild them.
- [ ] **2.4** Implement `writeFileExecute()` in `src/agent/tools.ts` — write a file, create parent dirs, block path traversal
- [ ] **2.5** Implement `readFileExecute()` in `src/agent/tools.ts` — read a file, return error if missing, block path traversal
- [ ] **2.6** Implement `listFilesExecute()` in `src/agent/tools.ts` — list directory contents, return error if missing, block path traversal
- [ ] **2.7** Implement `runAgentLoop()` in `src/agent/loop.ts` — same loop as your CLI agent, but takes inputs + projectDir and returns `{ content, toolCalls }`. Must handle all 4 tools: bash, writeFile, readFile, listFiles

**What's already provided** (same as your CLI agent):
- `tools.ts` — `bashExecute` + tool definitions for all 4 tools (you implement the 3 new executors)
- `prompt.ts` — system prompt
- `convert.ts` — `convertOutputItemToInput` + type guard helpers (you add `convertStoredMessagesToInputs`)

**Verify:**
```bash
bun run src/testAI.ts         # Should print an AI response
bun test tests/phase2.test.ts
```

---

## Phase 3 Implement API Routes

### Project Routes (`src/routes/projects.ts`)

- [ ] **3.1** `POST /api/projects` — create a project (validate name, generate ID, create directory, save, return 201)
- [ ] **3.2** `GET /api/projects` — list all projects (strip messages, return id/name/createdAt only)
- [ ] **3.3** `GET /api/projects/:id` — get a single project with full message history (404 if not found)

### Chat Route (`src/routes/chat.ts`)

- [ ] **3.4** `POST /api/projects/:id/chat` — send a message, run agent loop, save response, return assistant message

### File Routes (`src/routes/files.ts`)

- [ ] **3.5** `GET /api/projects/:id/files` — list files in project directory
- [ ] **3.6** `GET /api/projects/:id/files/*` — read a specific file (with path traversal protection!)

**Verify:**
```bash
bun test tests/phase3.test.ts
```

---

## Phase 4 End-to-End Test with curl

Start the server: `bun run start`

Then run through these commands one by one:

### 1. Create a project
```bash
curl -s -X POST http://localhost:3000/api/projects \
  -H "Content-Type: application/json" \
  -d '{"name":"my-app"}' | jq .
```
- [ ] Returns 201 with project object (id, name, messages: [], createdAt)
- [ ] Save the `id` from the response — you'll use it below

### 2. Chat with the agent
```bash
curl -s -X POST http://localhost:3000/api/projects/YOUR_PROJECT_ID/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"create an index.html with a hello world page"}' | jq .
```
- [ ] Returns assistant message with content
- [ ] May include `toolCalls` showing what commands the agent ran

### 3. List files in the project
```bash
curl -s http://localhost:3000/api/projects/YOUR_PROJECT_ID/files | jq .
```
- [ ] Shows `index.html` (and any other files the agent created)

### 4. Read the created file
```bash
curl -s http://localhost:3000/api/projects/YOUR_PROJECT_ID/files/index.html
```
- [ ] Returns the HTML content the agent wrote

### 5. Send a follow-up message
```bash
curl -s -X POST http://localhost:3000/api/projects/YOUR_PROJECT_ID/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"add a styles.css file and link it in index.html"}' | jq .
```
- [ ] Agent remembers the previous context (conversation history works)
- [ ] Creates styles.css and updates index.html

### 6. Verify the new files
```bash
curl -s http://localhost:3000/api/projects/YOUR_PROJECT_ID/files | jq .
```
- [ ] Shows both `index.html` and `styles.css`

### 7. List all projects
```bash
curl -s http://localhost:3000/api/projects | jq .
```
- [ ] Returns array of projects (without messages)
- [ ] Your project is in the list

### 8. Get project with full history
```bash
curl -s http://localhost:3000/api/projects/YOUR_PROJECT_ID | jq .
```
- [ ] Shows full project with all messages (user + assistant)
- [ ] Messages have correct roles, content, and toolCalls

---

## Phase 5  Bonus (Optional)

- [ ] **5.1** `DELETE /api/projects/:id` — delete the project JSON and its directory
- [ ] **5.2** Add more tools to the agent (e.g., `searchFiles` using grep, `runTests` using bun test)
- [ ] **5.3** Add input validation — return 400 with descriptive error messages for all bad requests
- [ ] **5.4** Add token usage tracking — store token count per message, return total in project response

---

## Quick Reference

| Command | What it does |
|---|---|
| `bun install` | Install dependencies |
| `bun run start` | Start the server on port 3000 |
| `bun run seed` | Create sample data in /data/ |
| `bun test` | Run all tests |
| `bun test tests/phase1.test.ts` | Run Phase 1 tests only |
| `bun test tests/phase2.test.ts` | Run Phase 2 tests only |
| `bun test tests/phase3.test.ts` | Run Phase 3 tests only |
| `bun run src/testAI.ts` | Test your API key |
