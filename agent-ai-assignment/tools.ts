import type { ResponsesRequestToolFunction } from "@openrouter/sdk/models";
import { stderr, stdout } from "bun";

export const bashExecute = async (command: string, cwd: string) => {
  console.log("running command " + command);
  try {
    const results = await Bun.$`bash -lc ${command}`.cwd(cwd);
    const stdout = results.stdout.toString();
    return {
      stdout,
    };
  } catch (e) {
    return {
      stdout: "",
      stderr: "Error while running command",
    };
  }
};

/**
 * new points learnt
 * here, when we use Bun.$`bash -lc ${command}` this is similar to calling a function
 * function greet(strings, ...values) {
 * console.log(strings)
 * console.log(values)
 * }
 * const name = "Alice"
 *
 * greet`Hello ${name}`
 *
 * Output:
 * ["Hello", ""]
 * ["Alice"]
 **/

/**
 * bash -lc ${command}.cwd(cwd)
 * bash stands for bourne again shell
 * -lc meaning
 * -l - start bash as a login shell (needed to load PATH and environment variables)
 * -c - execute command supplied as string (tells which command to execute)
 *
 * cwd - current working directory
 * now cwd(cwd) - the earlier bash command is executed in this directory i.e cwd
 *
 */

export const tools: ResponsesRequestToolFunction[] = [
  {
    type: "function",
    name: "bash",
    description: "Runs a bash command",
    parameters: {
      type: "object",
      properties: {
        command: {
          type: "string",
          description: "The bash command to run",
        },
      },
      required: ["command"],
    },
  },
];
