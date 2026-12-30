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
    }
    throw new Error("MAX TURN REACHED ");
}