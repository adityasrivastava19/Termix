# Project X

A minimal TypeScript CLI that streams responses from OpenAI-compatible LLM providers (Groq and Gemini) with support for tool calling.

## Features

- Streaming text output to the terminal
- Provider switching via CLI flags (`groq`, `gemini`)
- Single-round tool execution with a workspace-scoped `read` file tool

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
```

Build the project:

```bash
npm run build
```

## Usage

```bash
node dist/main.js -p "your prompt here"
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
