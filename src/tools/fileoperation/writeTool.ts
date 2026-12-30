
import fs from "node:fs/promises";
import path from "node:path";
import type { tool } from "../../types/type.js";

export const writeTool:tool = {
    name: "write_file",

    description: "Create a new file or write content into an existing file.",

    parameters: {
        type: "object",
        properties: {
            filePath: {
                type: "string",
                description: "Path of the file to write"
            },
            content: {
                type: "string",
                description: "Content to write into the file"
            }
        },
        required: ["filePath", "content"],
        additionalProperties: false
    },

    async execute(args: Record<string, unknown>): Promise<string> {
        try {
            if (typeof args.filePath !== "string" || typeof args.content !== "string") {
                throw new Error("filePath and content must be strings");
            }

            const absolutePath = path.resolve(args.filePath);

            await fs.mkdir(path.dirname(absolutePath), {
                recursive: true
            });

            await fs.writeFile(absolutePath, args.content, "utf-8");

            return JSON.stringify({
                success: true,
                message: "File written successfully",
                filePath: absolutePath
            });

        } catch (error) {
            return JSON.stringify({
                success: false,
                error: error instanceof Error
                    ? error.message
                    : "Failed to write file"
            });
        }
    }
};
