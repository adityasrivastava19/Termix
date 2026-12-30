#!/usr/bin/env node
import { config } from "dotenv";
import { fileURLToPath } from "node:url";
config({ path: fileURLToPath(new URL("../.env", import.meta.url)), quiet: true });
import { parseArgs } from 'node:util';
import { getPrompt } from './cli.js';
import { getProvider } from "./provider/layer.js";
import type { message } from "./types/type.js";
import { agentRun } from "./agent/agent.js";
import { tools } from "./tools/index.js";

const { values } = parseArgs({
  options: {
    prompt: {
      type: 'string',
      short: 'p',
    },
    provider: {
      type: 'string',
      short: 'r',
      default: 'groq',
    },
    model: { type: "string" }
  },
});

const userPrompt = values.prompt ?? (await getPrompt());

if (!userPrompt?.trim()) {
  console.error('Error: Prompt cannot be empty.');
  process.exit(1);
}

const Provider = getProvider(values.provider);
const model = values.model ?? Provider.defaultModel;
const messages: message[] = [{ role: "user", content: userPrompt }];

await agentRun({
  provider: Provider,
  model,
  tools,
  messages,
  onEvent(event) {
    if (event.type === "text") {
      process.stdout.write(event.delta);
    } else if (event.type === "tool_start") {
      console.log(`\n-> ${event.call.name}(${JSON.stringify(event.call.arguments)})`);
    } else if (event.type === "tool_end" && event.isError) {
      console.error(`   error: ${event.result}`);
    } else if (event.type === "turn_end") {
      const { usage, stopReason } = event.message;
      console.log(`\n\n ... ${Provider.name}..... ${model}..... ${usage.input}..... ${usage.output}.... ${stopReason}`);
    }
  },
});
