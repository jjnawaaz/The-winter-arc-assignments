import type {
  InputsUnion1,
  OpenAIResponsesRefusalContent,
  OpenResponsesResult,
  OutputFunctionCallItem,
  OutputMessageItem,
  OutputReasoningItem,
  ResponseOutputText,
} from "@openrouter/sdk/models";

export function convertOutputItemtoInput(
  item: OpenResponsesResult["output"][number],
): InputsUnion1 {
  if (isOutputMessageItem(item)) {
    const content = item.content.filter(isKnownMessageContent);
    if (content.length !== item.content.length) {
      throw new Error(`Received an unsupported message content type`);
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

/**
 * TypeScript things - Indexed Access types, type Predicate
 * assume we have a type
 *
 * type User = {
 * name: string;
 * age: number
 * }
 *
 * we can do something like,
 *
 * type Users = User[]
 *
 * this is valid
 * Now, if I want to do,
 *
 * type SingleUser = Users[number]
 * what this means theoritically is, the single individual type of user
 * i.e Users is an array of User[], Users[number] resolves to User
 *
 * same concept is applied to
 *
 * OpenResponsesResult["output"][number]
 * Conceptually, something like this might be happening under the hood,
 *
 * type OpenResponsesResult = {
 *    output: SomeOutputItem[]
 * }
 * So, the result is SomeOutputItem[] when I do OpenResponsesResult["output"]
 *
 * Now, when I do OpenResponsesResult["output"][number]
 * the result is SomeOutputItem
 *
 *
 * Type Predicate:
 * example:
 *
 * function isString(value: unknown): boolean {
 *  return typeof value === 'string'
 * }
 * This tells typescript that the function returns true or false but it explicitly doesnt tell type is string
 *
 * when we do this
 * function isString(value: unknown): value is string {
 *  return typeof value === 'string'
 * }
 *
 * Here, we are telling that if the function returns true, treat the value as a string
 * That is what happens at item is OutputMessageItem
 */
