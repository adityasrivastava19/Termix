export type usage = { input: number; output: number };
export type stopreason = "stop" | "tool" | "length";
export type usermessage = { role: "user"; content: String };
export type assitantmessage = {
    role: "assistant",
    content: string,
    usage: usage,
    stopReason: stopreason
};
export type message = usermessage | assitantmessage;

export type streamEvent = { type: "text_delta"; delta: string } | { type: "done"; message: assitantmessage };
export type streamOption = { message: message[], model: string, system?: string };
export interface provider {
    name: string,
    defaultModel: string,
    stream(optd: streamOption): AsyncIterable<streamEvent>
}
