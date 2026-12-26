#!/usr/bin/env node
import { config } from "dotenv";
import { fileURLToPath } from "node:url";
config({ path: fileURLToPath(new URL("../.env", import.meta.url)), quiet: true });
import { parseArgs } from 'node:util';
import { getPrompt } from './cli.js';
import { getProvider } from "./provider/layer.js";
import type { assistantmessage, message } from "./types/type.js";
import { readTool } from "./tools/readTool.js";
const tools=[readTool];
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
const userPrompt = values.prompt ?? (await getPrompt());

  if (!values.prompt) {
    console.error('Error: Prompt cannot be empty.');
    process.exit(1);
  }
  const Provider=getProvider(values.provider);
  const model=values.model??Provider.defaultModel;
  const messages:message[]=[{role:"user",content:values.prompt}];

async function callModel() :Promise<assistantmessage>{
  // Use the -p flag if provided, otherwise ask via readline
  
  for await(const event of Provider.stream({message:messages,model,tools}))
  {
    if(event.type==="text_delta")
    {
      process.stdout.write(event.delta);
    }
    else if (event.type==="done"){
      const {usage,stopReason}=event.message;
      console.log(`\n\n ... ${Provider.name}..... ${model}..... ${usage.input}..... ${usage.output}.... ${stopReason}`);
      return event.message;
    }
  }
  throw new Error("stream ended without done ");
}
const fisrt =await callModel();
messages.push(fisrt);
if(fisrt.stopReason==="tool"){
  for(const block of fisrt.toolCall??[])
  {
    console.log(`-> ${block.name}(${JSON.stringify(block.arguments)})`);
    const result=await readTool.execute(block.arguments);
    messages.push({role:"toolResult",toolId:block.id,toolName:block.name,content:result,iserror:false});
  }
  // round 2: the model sees the tool result and answers
  messages.push(await callModel());
}
