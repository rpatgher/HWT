import { Injectable } from '@nestjs/common';
import { TOOL_REGISTRY } from "./tool-registry";

@Injectable()
export class ToolsService {

    async describeTools(){
        const tools = Object.keys(TOOL_REGISTRY).map(tool => ({
            name: tool,
            description: TOOL_REGISTRY[tool].description,
            url: TOOL_REGISTRY[tool].url
        }));

        return tools;
    }

    async executeTool(toolName: string, args: any) {
        const tool = TOOL_REGISTRY[toolName];

        if (!tool) {
            throw new Error(`Tool '${toolName}' does not exist`);
        }

        console.log(`Executing tool: ${toolName} at ${tool.url} with args:`, args);

        const response = await fetch(tool.url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(args),
        });

        const data = await response.json();

        if (!data.ok) {
            throw new Error(`Tool '${toolName}' error: ${data.error}`);
        }

        return data.result;
    }

}
