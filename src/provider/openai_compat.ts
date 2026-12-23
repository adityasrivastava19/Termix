import openAI from "openai";
import type { stopreason,provider,usage } from "../types/type.js";
export function createOpenAi(name:string ,
    baseurl:string,
    apikey:string,
    defaultModel:string):provider
{
    const client = new openAI({ baseURL: baseurl, apiKey: apikey });
    return {
        name,
        defaultModel,
        async * stream({message,model,system}){
            const chat:openAI.ChatCompletionMessageParam[]=message.map((m)=>({
                role: m.role === "user" ? "user" : "assistant",
                content: String(m.content),
            }));
            const stream=await client.chat.completions.create({
                model,
                stream:true,
                stream_options:{include_usage:true},
                messages:system?[{role:"system",content:system},...chat]:chat,
            });
            let text="";
            let usage:usage={input:0,output:0};
            let stopreason:stopreason = "stop";
            for await(const chunk of stream)
            {
                const choice =chunk.choices[0];
                if(choice?.delta?.content)
                {
                    text+=choice.delta.content;
                    yield{type:"text_delta",delta:choice.delta.content};
                }
                if(choice?.finish_reason=="length")stopreason="length";
                if(chunk.usage)
                {
                    usage={input:chunk.usage.prompt_tokens,output:chunk.usage.completion_tokens};
                }
            }
            yield{type:"done",message:{role:"assistant",content:text,usage,stopReason:stopreason}};
        }
    }
}