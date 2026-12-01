import { OpenRouter } from "@openrouter/sdk";
import { bashExecute, tools } from "./tools";
import { convertOutputItemtoInput } from "./convert";
import { systemPrompt } from "./prompt";
import { resolve } from "node:path";
import { existsSync } from "node:fs";
import "dotenv/config";
import type { InputsUnion1, OpenResponsesResult } from "@openrouter/sdk/models";

const repoPath = resolve(Bun.argv[2] ?? process.cwd());

// console.log(Bun.argv);
// console.log(Bun.argv[0]);
// console.log(Bun.argv[1]);
// console.log(process.cwd());

/**
 * code explanation:
 * here Bun.argv[2] is the path: the actual Bun.argv is bun run index.ts /path_of_the_file
 * resolve is node.js path module
 * resolve("./myproject") - will return /Users/Alice/current-directory/my-project
 *
 */

/**
 * Checks whether the directory exists or not
 */
if (!existsSync(repoPath)) {
  console.error("Path doesnt exists: " + repoPath);
  process.exit(1);
}

console.log("Working in " + repoPath);

const client = new OpenRouter({
  apiKey: process.env.API_KEY,
});

const inputs: InputsUnion1[] = [];

const runAgent = async () => {
  while (1) {
    // get output from LLM as stream
    const stream = await client.responses.send({
      responsesRequest: {
        model: "baidu/ernie-5.5-flash-preview:free",
        instructions: systemPrompt(repoPath),
        input: inputs,
        stream: true,
        tools,
      },
    });

    let response: OpenResponsesResult | undefined;

    // asynchronous iteration loop since we are streaming the output from LLM.
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") {
        // print the event.delta in the terminal
        /**
         * delta can be something like this roughly 
         * { delta: "Hello" }
           { delta: ", how" }
           { delta: " are" }
           { delta: " you?" }
            we dont use console.log() here because, 
            we dont need to print each delta stream in new line
         */
        process.stdout.write(event.delta);
      }

      if (event.type === "response.completed") {
        // initializing the response variable value to event.response once response is completed
        response = event.response;
      }
    }
    // if no response throw error
    if (!response) {
      throw new Error("Stream ended without a completed response");
    }
    // push response into inputs to maintain the conversation history
    inputs.push(...response.output.map(convertOutputItemtoInput));
    // get the toolCalls from response
    const toolCalls = response.output.filter((x) => x.type === "function_call");
    // check tool call length if there are none break agent loop
    if (toolCalls.length === 0) {
      process.stdout.write("\n");
      break;
    }

    // iterate over all toolCalls
    for (const toolCall of toolCalls) {
      // for now we only have bash tool
      if (toolCall.name != "bash") {
        throw new Error("Tool not found");
      }

      const command = JSON.parse(toolCall.arguments).command;
      /**
       * Here, we are using JSON.parse(toolCall.arguments).command because toolCall.arguments is string
       * i.e the output from LLM is string so we parse it to JSON
       *
       * Example:
       * LLM output - toolCall.arguments = "{\"command\":\"ls\"}";
       * JSON.parse converts that string into object
       * {command: "ls"}
       */
      // execute the bash command using the bashExecute tool
      const bashResult = await bashExecute(command, repoPath);
      // send the result back to LLM
      inputs.push({
        type: "function_call_output",
        callId: toolCall.callId,
        output: JSON.stringify(bashResult),
      });
    }
  }
};

process.stdout.write("> ");
// read input from terminal
for await (const line of console) {
  if (line.trim() === "") {
    process.stdout.write("> ");
    continue;
  }
  // push the input from user from terminal to input
  inputs.push({
    content: line,
    role: "user",
  });
  // start the agent
  await runAgent();
  // display the next prompt
  process.stdout.write("\n> ");
}
