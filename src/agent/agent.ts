import type { assistantmessage, message, provider, tool, toolBlock } from "../types/type.js";
export type agentEvent={type:"text",delta:string}|
{type:"tool_start",call:toolBlock}|
{type:"tool_end",call:toolBlock,result:string,isError:boolean}|
{type:"turn_end",message:assistantmessage}|
{type:"message",message:message};

export type agentOption ={
    provider:provider,
    model:string,
    system?:string,
    tools:tool[],
    messages:message[],
    maxTurn?:number,
    onEvent:(event:agentEvent)=>void
}
const MAX_INPUT_TOKENS = 7000;

function trimContext(messages: message[], maxTokens = MAX_INPUT_TOKENS): void {
    const estimateTokens = () =>
        messages.reduce((sum, m) => sum + Math.ceil(m.content.length / 4), 0);

    // Drop oldest exchanges after messages[0] while keeping assistant+toolResult pairs intact
    while (messages.length > 3) {
        const next = messages[1];
        if (!next) break;
        if (next.role === "assistant") {
            let end = 2;
            while (end < messages.length && messages[end]?.role === "toolResult") end++;
            if (end >= messages.length) break; // keep the active latest turn
            messages.splice(1, end - 1);
        } else {
            messages.splice(1, 1);
        }
        if (estimateTokens() <= maxTokens * 0.7) break;
    }

    // Fallback: if remaining messages are still over budget, truncate large tool outputs
    if (estimateTokens() > maxTokens) {
        const maxToolChars = Math.floor((maxTokens * 4) / 2);
        for (const m of messages) {
            if (m.role === "toolResult" && m.content.length > maxToolChars) {
                m.content = m.content.slice(0, maxToolChars) + "\n...[truncated to fit context]";
            }
        }
    }
}

export async function agentRun(args:agentOption):Promise<void>
{
    const {provider,model,system,tools,messages,maxTurn,onEvent}=args;
    const maxturn=maxTurn??25;
    const push =(message:message)=>{
        messages.push(message);
        onEvent({type:"message",message});
    };
    for (let trn = 1; trn <= maxturn; trn++) {
            let assistant:assistantmessage|undefined;
        for await (const event of provider.stream({message:messages,model,tools,...(system !== undefined ? {system} : {})})) {
            // Consume provider stream events here.
        
            if(event.type==="text_delta") 
            {   
                onEvent({type:"text",delta:event.delta});
            }
            else{
               assistant =event.message;
            }
        }
         if(!assistant)
            {
                throw new Error("khali hai");
            }
            push(assistant);
            onEvent({type:"turn_end",message:assistant});
            if(assistant.stopReason!=="tool")return;
            for(const call of assistant.toolCall??[])
            {
                onEvent({type:"tool_start",call});
                const matched=tools.find((t)=>t.name===call.name);
                let result:string;
                let isError=false;
                if(!matched){
                    result=`Unknown tool: ${call.name}`;
                    isError=true;
                }else{
                    try{
                        result=await matched.execute(call.arguments);
                    }catch(err){
                        result=err instanceof Error?err.message:String(err);
                        isError=true;
                    }
                }
                onEvent({type:"tool_end",call,result,isError});
                push({
                    role:"toolResult",
                    toolId:call.id,
                    toolName:call.name,
                    content:result,
                    iserror:isError,
                });
            }
            if (assistant.usage.input > MAX_INPUT_TOKENS) trimContext(messages);
    }
    throw new Error("MAX TURN REACHED ");
}