import type { tool } from "../types/type.js";
import { readTool } from "./fileoperation/readTool.js";
import { writeTool } from "./fileoperation/writeTool.js";

export const tools: tool[] = [readTool, writeTool];
