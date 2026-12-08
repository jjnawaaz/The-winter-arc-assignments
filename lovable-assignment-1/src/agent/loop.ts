import { OpenRouter } from "@openrouter/sdk";
import {
  type InputsUnion1,
  type OpenResponsesResult,
} from "@openrouter/sdk/models";
import {
  bashExecute,
  writeFileExecute,
  readFileExecute,
  listFilesExecute,
  tools,
} from "./tools";
import { convertOutputItemToInput } from "./convert";
import { systemPrompt } from "./prompt";
import type { ToolCall } from "../types";

const client = new OpenRouter({
  apiKey: process.env.API_KEY,
});

// const MODEL = "google/gemini-2.5-flash";
const MODEL = "nvidia/nemotron-3-ultra-550b-a55b:free";

export interface AgentResult {
  content: string;
  toolCalls: ToolCall[];
}

// TODO: Send messages to the AI, execute any tool calls it makes, repeat until done.
//
// 1. Copy inputs into a new array (don't mutate the original)
// 2. Loop up to maxIterations:
//    a. Call client.responses.send({ responsesRequest: { model: MODEL, instructions: systemPrompt(projectDir), input: loopInputs, stream: true, tools } })
//    b. Iterate over the stream events:
//       - "response.output_text.delta" → append event.delta to a textContent string
//       - "response.completed" → save event.response
//    c. Push response.output items back into loopInputs using convertOutputItemToInput()
//    d. Filter response.output for items where type === "function_call"
//    e. If no tool calls → return { content: textContent, toolCalls: allToolCalls }
//    f. For each tool call, check toolcall.name and run the matching executor:
//       "bash"      → bashExecute(JSON.parse(toolcall.arguments).command, projectDir)
//       "writeFile" → writeFileExecute(JSON.parse(toolcall.arguments), projectDir)
//       "readFile"  → readFileExecute(JSON.parse(toolcall.arguments), projectDir)
//       "listFiles" → listFilesExecute(JSON.parse(toolcall.arguments), projectDir)
//       Then JSON.stringify the result, save it in allToolCalls, and push back:
//       { type: "function_call_output", callId: toolcall.callId, output: stringifiedResult }
// 3. If the loop runs out, return { content: "Agent reached maximum iterations.", toolCalls: allToolCalls }
export async function runAgentLoop(
  inputs: InputsUnion1[],
  projectDir: string,
  maxIterations: number = 10,
): Promise<AgentResult> {
  try {
    // take inputs in new array
    const loopInputs = [...inputs];
    const allToolCalls: ToolCall[] = [];
    for (let i = 0; i < maxIterations; i++) {
      const stream = await client.responses.send({
        responsesRequest: {
          model: MODEL,
          instructions: systemPrompt(projectDir),
          input: loopInputs,
          stream: true,
          tools: tools,
        },
      });
      // textContent
      let response: OpenResponsesResult | undefined;
      let textContent = "";
      for await (const event of stream) {
        // for response.output_text.delta
        if (event.type === "response.output_text.delta") {
          textContent = textContent + event.delta;
        }
        // if response is completed
        if (event.type === "response.completed") {
          response = event.response;
        }
      }
      // check if no response
      if (!response) {
        throw new Error("Stream ended without a full response stream");
      }
      // push response to maintain conversation history
      loopInputs.push(...response.output.map(convertOutputItemToInput));
      // check for tool calls
      const toolCalls = response.output.filter(
        (x) => x.type === "function_call",
      );
      // if no tool calls then return the content
      if (toolCalls.length === 0) {
        return {
          content: textContent,
          toolCalls: allToolCalls,
        };
      }
      // if there are tool calls
      for (const toolCall of toolCalls) {
        // check if valid tool call exists
        if (
          toolCall.name !== "bash" &&
          toolCall.name !== "writeFile" &&
          toolCall.name !== "listFiles" &&
          toolCall.name !== "readFile"
        ) {
          throw new Error("Tool not found");
        }
        if (toolCall.name === "bash") {
          // call bash
          const command = JSON.parse(toolCall.arguments).command;
          const result = await bashExecute(command, projectDir);
          const stringifiedResult = JSON.stringify(result);
          // add to loop input
          loopInputs.push({
            type: "function_call_output",
            callId: toolCall.callId,
            output: stringifiedResult,
          });
          // add to all tool calls
          allToolCalls.push({
            name: toolCall.name,
            arguments: toolCall.arguments,
            output: stringifiedResult,
          });
        }
        if (toolCall.name === "writeFile") {
          const command = JSON.parse(toolCall.arguments);
          const result = await writeFileExecute(command, projectDir);
          const stringifiedResult = JSON.stringify(result);

          // add to loop inputs
          loopInputs.push({
            type: "function_call_output",
            callId: toolCall.callId,
            output: stringifiedResult,
          });
          // add to allToolCalls
          allToolCalls.push({
            name: toolCall.name,
            arguments: toolCall.arguments,
            output: stringifiedResult,
          });
        }
        if (toolCall.name === "readFile") {
          const command = JSON.parse(toolCall.arguments);
          const result = await readFileExecute(command, projectDir);
          const stringifiedResult = JSON.stringify(result);

          // add to loop inputs
          loopInputs.push({
            type: "function_call_output",
            callId: toolCall.callId,
            output: stringifiedResult,
          });
          // add to all tool calls
          allToolCalls.push({
            name: toolCall.name,
            arguments: toolCall.arguments,
            output: stringifiedResult,
          });
        }
        if (toolCall.name === "listFiles") {
          // list files logic
          const command = JSON.parse(toolCall.arguments);
          const result = await listFilesExecute(command, projectDir);
          const stringifiedResult = JSON.stringify(result);
          // add to loop input
          loopInputs.push({
            type: "function_call_output",
            callId: toolCall.callId,
            output: stringifiedResult,
          });
          // add to all tool calls
          allToolCalls.push({
            name: toolCall.name,
            arguments: toolCall.arguments,
            output: stringifiedResult,
          });
        }
      }
    }
    return {
      content: "Agent reached maximum iterations.",
      toolCalls: allToolCalls,
    };
  } catch (e) {
    throw new Error("Error occured in agent loop");
  }
}
