#!/usr/bin/env node
import { config } from "dotenv";
import { fileURLToPath } from "node:url";
config({ path: fileURLToPath(new URL("../.env", import.meta.url)), quiet: true });
import { parseArgs } from 'node:util';
import OpenAI from 'openai';
import { getPrompt } from './cli.js';
import { getProvider } from "./provider/layer.js";
import type { message } from "./types/type.js";
 const groq = new OpenAI({
  apiKey: process.env.groq,
  baseURL: 'https://api.groq.com/openai/v1',
});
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
    model:{type:"string"}
  },
});

async function main() {
  // Use the -p flag if provided, otherwise ask via readline
  const userPrompt = values.prompt ?? (await getPrompt());

  if (!values.prompt) {
    console.error('Error: Prompt cannot be empty.');
    process.exit(1);
  }
  const Provider=getProvider(values.provider);
  const model=values.model??Provider.defaultModel;
  const messages:message[]=[{role:"user",content:values.prompt}];
  for await(const event of Provider.stream({message:messages,model}))
  {
    if(event.type==="text_delta")
    {
      process.stdout.write(event.delta);
    }
    else{
      const {usage,stopReason}=event.message;
      console.log(`\n\n ... ${Provider.name}..... ${model}..... ${usage.input}..... ${usage.output}.... ${stopReason}`);
    }
  }
}

main();