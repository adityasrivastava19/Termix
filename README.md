# Termix

A terminal-based coding agent inspired by Claude Code, built in TypeScript on top of OpenAI-compatible LLM providers (Groq and Gemini).

The goal is an agent that can inspect, edit, debug, and run commands inside your workspace directly from the command line using multi-step tool calling.

## Current Status

Working today:

- Streaming responses from Groq and Gemini via a shared OpenAI-compatible provider layer
- CLI flags for prompt, provider, and model selection
- Tool-call streaming and argument parsing
- Single-round tool execution with a workspace-scoped `read` file tool

Planned:

- Multi-turn agent loop and interactive session
- Additional coding tools (write/edit files, list/search files, run shell commands and tests)
- Debugging workflows (reading errors, tracing failures, proposing and applying fixes)
- Safer error handling and tool-call confirmation controls

## Requirements

- Node.js
- API key for Groq and/or Gemini

## Setup

Install dependencies:

```bash
npm install
```

Create a `.env` file in the project root:

```env
groq=YOUR_GROQ_API_KEY
gemini=YOUR_GEMINI_API_KEY
You can have many more provider 
```

Build the project:

```bash
npm run build
```

## Usage

```bash
cli.md -p "your prompt here" 

or 

cli.md -p "your prompt here" -r provider // if you wanna change or use other provider

```

Options:

- `-p`, `--prompt` — Prompt text to send to the model (required)
- `-r`, `--provider` — Provider to use: `groq` (default) or `gemini`
- `--model` — Override the provider's default model

Examples:

```bash
node dist/main.js -p "read package.json and list the scripts"
node dist/main.js -r gemini -p "summarize src/main.ts"
node dist/main.js -r groq --model qwen/qwen3.8-27b -p "hello"
```

Default models:

- `groq`: `qwen/qwen3.8-27b`
- `gemini`: `gemini-4-hydrogen`

## Scripts

- `npm run build` — Compile TypeScript to `dist/`
- `npm run dev` — Build and run `dist/main.js`

## Project Structure

- `src/main.ts` — CLI entry point and tool call execution
- `src/cli.js` — Readline prompt helper
- `src/provider/layer.ts` — Provider registry (`groq`, `gemini`)
- `src/provider/openai_compat.ts` — OpenAI-compatible streaming and tool-call handling
- `src/tools/readTool.ts` — `read` tool restricted to the current working directory
- `src/types/type.ts` — Shared message, tool, and provider types
