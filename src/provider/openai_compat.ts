import openAI from "openai";
import type { stopreason, provider, usage, message, toolBlock } from "../types/type.js";

function toOpenAi(message: message[]): openAI.Chat.ChatCompletionMessageParam[] {
    return message.map((m): openAI.Chat.ChatCompletionMessageParam => {
        if (m.role === "user") {
            return { role: "user", content: m.content };
        }
        if (m.role === "assistant") {
            const toolCalls: openAI.Chat.ChatCompletionMessageToolCall[] = (m.toolCall ?? []).map((b) => ({
                id: b.id,
                type: "function",
                function: {
                    name: b.name,
                    arguments: JSON.stringify(b.arguments),
                },
            }));
            return {
                role: "assistant",
                content: m.content.length > 0 ? m.content : null,
                ...(toolCalls.length > 0 ? { tool_calls: toolCalls } : {}),
            };
        }
        return {
            role: "tool",
            tool_call_id: m.toolId,
            content: m.iserror ? `Error: ${m.content}` : m.content,
        };
    });
}

export function createOpenAi(
    name: string,
    baseurl: string,
    apikey: string,
    defaultModel: string
): provider {
    const client = new openAI({ baseURL: baseurl, apiKey: apikey });
    return {
        name,
        defaultModel,
        async *stream({ message, model, system, tools }) {
            const chat = toOpenAi(message);
            const toolDefs: openAI.Chat.ChatCompletionTool[] | undefined = tools?.length
                ? tools.map((t) => ({
                      type: "function",
                      function: {
                          name: t.name,
                          description: t.description,
                          parameters: t.parameters,
                      },
                  }))
                : undefined;

            const stream = await client.chat.completions.create({
                model,
                stream: true,
                stream_options: { include_usage: true },
                messages: system ? [{ role: "system", content: system }, ...chat] : chat,
                ...(toolDefs ? { tools: toolDefs } : {}),
            });
            let text = "";
            let usage: usage = { input: 0, output: 0 };
            let stopreason: stopreason = "stop";
            const pendingCalls = new Map<number, { id: string; name: string; args: string }>();

            for await (const chunk of stream) {
                const choice = chunk.choices[0];
                if (choice?.delta?.content) {
                    text += choice.delta.content;
                    yield { type: "text_delta", delta: choice.delta.content };
                }
                for (const tc of choice?.delta?.tool_calls ?? []) {
                    const entry = pendingCalls.get(tc.index) ?? { id: "", name: "", args: "" };
                    if (tc.id) entry.id = tc.id;
                    if (tc.function?.name) entry.name += tc.function.name;
                    if (tc.function?.arguments) entry.args += tc.function.arguments;
                    pendingCalls.set(tc.index, entry);
                }
                if (choice?.finish_reason === "length") stopreason = "length";
                if (choice?.finish_reason === "tool_calls") stopreason = "tool";
                if (chunk.usage) {
                    usage = {
                        input: chunk.usage.prompt_tokens,
                        output: chunk.usage.completion_tokens,
                    };
                }
            }

            const toolCall: toolBlock[] = [...pendingCalls.values()].map((tc) => ({
                type: "tool",
                id: tc.id,
                name: tc.name,
                arguments: tc.args ? (JSON.parse(tc.args) as Record<string, unknown>) : {},
            }));
            if (toolCall.length > 0) stopreason = "tool";

            yield {
                type: "done",
                message: {
                    role: "assistant",
                    content: text,
                    ...(toolCall.length > 0 ? { toolCall } : {}),
                    usage,
                    stopReason: stopreason,
                },
            };
        },
    };
}
