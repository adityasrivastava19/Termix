import type{ provider } from "../types/type.js";
import { createOpenAi } from "./openai_compat.js";
const providers:Record<string,()=>provider>={
    groq:()=>createOpenAi("groq","https://api.groq.com/openai/v1",process.env.groq!,"qwen/qwen3.8-27b"),
    gemini:()=>createOpenAi("gemini","https://generativelanguage.googleapis.com/v1beta/openai/",process.env.gemini!, "gemini-4-hydrogen")
}
export function getProvider(name:string):provider {
    const create=providers[name];
    if (!create) {
        throw new Error(`Unknown provider: ${name}`);
    }
    return create();
}