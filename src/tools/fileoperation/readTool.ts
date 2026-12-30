
import  type { tool } from "../../types/type.js";
import { readFile } from "node:fs/promises";
import { resolve, relative, isAbsolute, sep } from "node:path";

export const readTool: tool = {
    name: "read",
    description: "Read a file and return its contents",
    parameters: {
        type: "object",
        properties: {
            path: {
                type: "string",
                description: "Path of the file to read"
            }
        },
        required: ["path"],
        additionalProperties: false
    },

    async execute(args) {
        if (typeof args.path !== "string" || !args.path.trim()) {
            throw new Error("A valid file path is required");
        }

        const root = resolve(process.cwd());
        const filePath = resolve(root, args.path);
        const rel = relative(root, filePath);

        if (
            isAbsolute(rel) ||
            rel === ".." ||
            rel.startsWith(`..${sep}`)
        ) {
            throw new Error("Access outside working directory is not allowed");
        }

        return await readFile(filePath, "utf-8");
    }
};
