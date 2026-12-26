export type usage = { input: number; output: number };
export type stopreason = "stop" | "tool" | "length";
export type usermessage = { role: "user"; content: string };
export type textBlock = { type: "text"; text: string };
export type toolBlock = { type: "tool"; id: string; name: string,arguments: Record<string, unknown> };
export type contentBlock = textBlock | toolBlock;
export type assistantmessage = {
    role: "assistant",
    content: string,
    toolCall?:toolBlock[],
    usage: usage,
    stopReason: stopreason
};
export type toolCallResultMessage = { role: "toolResult"; toolId: string; toolName: string; content: string; iserror: boolean; };

export type message = usermessage | assistantmessage | toolCallResultMessage;
export type toolSpec={name:string,description:string,parameters:Record<string,unknown>};
export type tool=toolSpec&{execute:(args:Record<string,unknown>)=>Promise<string>};
export type streamEvent = { type: "text_delta"; delta: string } | { type: "done"; message: assistantmessage };
export type streamOption = { message: message[], model: string, system?: string ,tools?:tool[]};
export interface provider {
    name: string,
    defaultModel: string,
    stream(optd: streamOption): AsyncIterable<streamEvent>
}

