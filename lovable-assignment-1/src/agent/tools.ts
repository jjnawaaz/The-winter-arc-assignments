// Tool definitions + executors

import { type ResponsesRequestToolFunction } from "@openrouter/sdk/models";
import { readdir, mkdir } from "fs/promises";
import path from "path";

export const bashExecute = async (command: string, cwd: string) => {
  console.log("  [tool] bash: " + command);
  try {
    const result = await Bun.$`bash -lc ${command}`.cwd(cwd);
    const stdout = result.stdout.toString();
    return { stdout };
  } catch (e) {
    return {
      stdout: "",
      stderr: "Error while running command",
    };
  }
};

// TODO: Write a file to disk.
// 1. Resolve full path: path.resolve(cwd, args.filePath)
// 2. Security check: fullPath must start with path.resolve(cwd), otherwise return { error: "Path not allowed" }
// 3. Create parent dirs: mkdir(path.dirname(fullPath), { recursive: true })
// 4. Write: Bun.write(fullPath, args.content)
// 5. Return { success: true, path: args.filePath }
export const writeFileExecute = async (
  args: { filePath: string; content: string },
  cwd: string,
) => {
  // resolve full path
  const resolved_cwd = path.resolve(cwd);
  const fullPath = path.resolve(resolved_cwd, args.filePath);
  const relativePath = path.relative(resolved_cwd, fullPath);
  if (relativePath === ".." || relativePath.startsWith(`..${path.sep}`)) {
    return {
      error: "Path not allowed",
    };
  }
  try {
    // create parent dirs
    await mkdir(path.dirname(fullPath), { recursive: true });
    // write into file
    await Bun.write(fullPath, args.content);
    return {
      success: true,
      path: args.filePath,
    };
  } catch (e) {
    throw new Error("Error occured");
  }
};

// TODO: Read a file from disk.
// 1. Resolve full path: path.resolve(cwd, args.filePath)
// 2. Security check: fullPath must start with path.resolve(cwd), otherwise return { error: "Path not allowed" }
// 3. Check exists: await Bun.file(fullPath).exists()
// 4. If missing → return { error: "File not found" }
// 5. Return { content: await Bun.file(fullPath).text() }
export const readFileExecute = async (
  args: { filePath: string },
  cwd: string,
) => {
  const resolved_cwd = path.resolve(cwd);
  const fullPath = path.resolve(resolved_cwd, args.filePath);
  const relativePath = path.relative(resolved_cwd, fullPath);
  // check if valid path
  if (relativePath === ".." || relativePath.startsWith(`..${path.sep}`)) {
    return {
      error: "Path not allowed",
    };
  }
  // check if file exists
  const fileExists = await Bun.file(fullPath).exists();
  if (!fileExists) {
    return {
      error: "File not found",
    };
  }
  try {
    // read file
    const data = await Bun.file(fullPath).text();
    return {
      content: data,
    };
  } catch (e) {
    throw new Error("Not implemented — your turn!");
  }
};

// TODO: List files in a directory.
// 1. Default args.dirPath to "." if not provided
// 2. Resolve full path: path.resolve(cwd, dirPath)
// 3. Security check: fullPath must start with path.resolve(cwd), otherwise return { error: "Path not allowed" }
// 4. Try readdir(fullPath, { withFileTypes: true })
// 5. Map entries to [{ name: entry.name, type: entry.isDirectory() ? "directory" : "file" }]
// 6. Return { files: [...] }
// 7. If directory doesn't exist (catch error) → return { error: "Directory not found" }
export const listFilesExecute = async (
  args: { dirPath?: string },
  cwd: string,
) => {
  // default args.dirPath to "."
  const dirPath = args.dirPath ?? ".";
  // resolve full path
  const resolved_cwd = path.resolve(cwd);
  const fullPath = path.resolve(resolved_cwd, dirPath);
  const relativePath = path.relative(cwd, fullPath);
  // check if the path is allowed
  if (relativePath === ".." || relativePath.startsWith(`..${path.sep}`)) {
    return {
      error: "Path not allowed",
    };
  }
  try {
    // read dir
    const files = await readdir(fullPath, { withFileTypes: true });
    const entries = files.map((entry) => {
      return {
        name: entry.name,
        type: entry.isDirectory() ? "directory" : "file",
      };
    });
    console.log(entries);
    return {
      files: entries,
    };
  } catch (e: unknown) {
    if (e instanceof Error) {
      const error = e as NodeJS.ErrnoException;
      if (error.code === "ENOENT") {
        return {
          error: "Directory not found",
        };
      }
    }
    throw new Error("Error occured");
  }
};

export const tools: ResponsesRequestToolFunction[] = [
  {
    type: "function",
    name: "bash",
    description: "Runs a bash command in the project directory.",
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
  {
    type: "function",
    name: "writeFile",
    description:
      "Write content to a file. Creates parent directories if needed.",
    parameters: {
      type: "object",
      properties: {
        filePath: {
          type: "string",
          description: "Path relative to the project directory",
        },
        content: {
          type: "string",
          description: "The file content to write",
        },
      },
      required: ["filePath", "content"],
    },
  },
  {
    type: "function",
    name: "readFile",
    description: "Read the contents of a file.",
    parameters: {
      type: "object",
      properties: {
        filePath: {
          type: "string",
          description: "Path relative to the project directory",
        },
      },
      required: ["filePath"],
    },
  },
  {
    type: "function",
    name: "listFiles",
    description: "List files and directories at a given path.",
    parameters: {
      type: "object",
      properties: {
        dirPath: {
          type: "string",
          description:
            "Path relative to the project directory (defaults to root)",
        },
      },
    },
  },
];
