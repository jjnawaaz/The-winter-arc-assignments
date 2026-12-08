// Conversion utilities

import {
  FunctionCallItem,
  FunctionCallOutputItem,
  type InputsUnion1,
  type OpenAIResponsesRefusalContent,
  type OpenResponsesResult,
  type OutputFunctionCallItem,
  type OutputMessageItem,
  type OutputReasoningItem,
  type ResponseOutputText,
} from "@openrouter/sdk/models";
import type { Message } from "../types";

export function convertOutputItemToInput(
  item: OpenResponsesResult["output"][number],
): InputsUnion1 {
  if (isOutputMessageItem(item)) {
    const content = item.content.filter(isKnownMessageContent);
    if (content.length !== item.content.length) {
      throw new Error("Received an unsupported message content type");
    }
    return { ...item, content };
  }

  if (isFunctionCallOrReasoningItem(item)) {
    return item;
  }

  throw new Error(`Received an unexpected output item: ${item.type}`);
}

function isOutputMessageItem(
  item: OpenResponsesResult["output"][number],
): item is OutputMessageItem {
  return item.type === "message";
}

function isKnownMessageContent(
  content: OutputMessageItem["content"][number],
): content is OpenAIResponsesRefusalContent | ResponseOutputText {
  return content.type === "output_text" || content.type === "refusal";
}

function isFunctionCallOrReasoningItem(
  item: OpenResponsesResult["output"][number],
): item is OutputFunctionCallItem | OutputReasoningItem {
  return item.type === "function_call" || item.type === "reasoning";
}

// TODO: Take a Message[] array (from our JSON files) and return InputsUnion1[]
// (the format the OpenRouter Responses API expects).
//
// Loop through each message and push the right shape:
//   User message      → { role: "user", content: msg.content }
//   Assistant (no tools) → { role: "assistant", content: msg.content }
//   Assistant (with tools) → for each toolCall at index i, push BOTH:
//     { type: "function_call", callId: `call_${msg.id}_${i}`, name: tc.name, arguments: tc.arguments }
//     { type: "function_call_output", callId: (same callId), output: tc.output }
//     ...then if msg.content is non-empty, also push { role: "assistant", content: msg.content }
export function convertStoredMessagesToInputs(
  messages: Message[],
): InputsUnion1[] {
  // format the messages we get and differentiate it based on what the role and also if it is toolCall as well
  let inputs: InputsUnion1[] = [];
  messages.forEach((value, index) => {
    // needs type check here
    if (value.role === "user") {
      // user
      const payload = convertUserMessages(value);
      inputs.push(payload);
      return;
    }

    // check assistant type
    if (value.role === "assistant") {
      if (value.toolCalls !== undefined && value.toolCalls?.length > 0) {
        for (let i = 0; i < value.toolCalls?.length; i++) {
          // make 2 different payloads here
          const call_payload: FunctionCallItem = {
            type: "function_call",
            callId: `call_${value.id}_${i}`,
            name: value.toolCalls[i].name,
            arguments: value.toolCalls[i].arguments,
          };
          const output_payload: FunctionCallOutputItem = {
            type: "function_call_output",
            callId: `call_${value.id}_${i}`,
            output: value.toolCalls[i].output,
          };
          inputs.push(call_payload);
          inputs.push(output_payload);
        }
        if (value.content.length > 0) {
          const payload: InputsUnion1 = {
            role: "assistant",
            content: value.content,
          };
          inputs.push(payload);
          return;
        }
        return;
      }
      const payload: InputsUnion1 = {
        role: "assistant",
        content: value.content,
      };
      inputs.push(payload);
      return;
    }
  });
  console.log(inputs);
  return inputs;
  // throw new Error("Not implemented — your turn!");
}

function convertUserMessages(message: Message): InputsUnion1 {
  const payload: InputsUnion1 = {
    role: "user",
    content: message.content,
  };
  return payload;
}
