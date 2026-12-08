import { describe, test, expect } from "bun:test";
import { mkdir, rm } from "fs/promises";
import path from "path";

const TEST_DIR = path.join(import.meta.dir, "../projects/__test-tools__");

describe("Phase 2: AI Setup", () => {
  describe("Environment", () => {
    test("API_KEY is set in environment", () => {
      expect(process.env.API_KEY).toBeDefined();
      expect(process.env.API_KEY).not.toBe("");
      expect(process.env.API_KEY).not.toBe("your-openrouter-api-key-here");
    });
  });

  describe("OpenRouter Client", () => {
    test("can create an OpenRouter client", async () => {
      const { OpenRouter } = await import("@openrouter/sdk");

      const client = new OpenRouter({
        apiKey: process.env.API_KEY,
      });

      expect(client).toBeDefined();
      expect(client.responses).toBeDefined();
    });

    test("can make a basic API call", async () => {
      const { OpenRouter } = await import("@openrouter/sdk");

      const client = new OpenRouter({
        apiKey: process.env.API_KEY,
      });

      const response = await client.responses.send({
        responsesRequest: {
          model: "nvidia/nemotron-3-ultra-550b-a55b:free", // changed model here
          input: "Reply with exactly: HELLO",
        },
      });

      expect(response).toBeDefined();
      expect(response.output).toBeDefined();
      expect(response.output.length).toBeGreaterThan(0);
    }, 30_000);
  });

  describe("Agent Loop", () => {
    test("loop.ts exports runAgentLoop function", async () => {
      const mod = await import("../src/agent/loop");
      expect(typeof mod.runAgentLoop).toBe("function");
    });
  });

  describe("Tool definitions", () => {
    test("tools array has 4 tools: bash, writeFile, readFile, listFiles", async () => {
      const { tools } = await import("../src/agent/tools");
      expect(tools).toHaveLength(4);
      const names = tools.map((t) => t.name);
      expect(names).toContain("bash");
      expect(names).toContain("writeFile");
      expect(names).toContain("readFile");
      expect(names).toContain("listFiles");
    });
  });

  describe("Tool executors", () => {
    test("writeFileExecute writes a file and returns success", async () => {
      await mkdir(TEST_DIR, { recursive: true });
      const { writeFileExecute } = await import("../src/agent/tools");

      const result = await writeFileExecute(
        { filePath: "test.txt", content: "hello world" },
        TEST_DIR,
      );

      expect(result).toHaveProperty("success", true);

      const file = Bun.file(path.join(TEST_DIR, "test.txt"));
      expect(await file.exists()).toBe(true);
      expect(await file.text()).toBe("hello world");
    });

    test("writeFileExecute creates parent directories", async () => {
      await mkdir(TEST_DIR, { recursive: true });
      const { writeFileExecute } = await import("../src/agent/tools");

      const result = await writeFileExecute(
        { filePath: "sub/dir/deep.txt", content: "nested" },
        TEST_DIR,
      );

      expect(result).toHaveProperty("success", true);
      const file = Bun.file(path.join(TEST_DIR, "sub/dir/deep.txt"));
      expect(await file.text()).toBe("nested");
    });

    test("writeFileExecute blocks path traversal", async () => {
      await mkdir(TEST_DIR, { recursive: true });
      const { writeFileExecute } = await import("../src/agent/tools");

      const result = await writeFileExecute(
        { filePath: "../../etc/evil.txt", content: "bad" },
        TEST_DIR,
      );

      expect(result).toHaveProperty("error");
    });

    test("readFileExecute reads a file", async () => {
      await mkdir(TEST_DIR, { recursive: true });
      await Bun.write(path.join(TEST_DIR, "read-me.txt"), "read this");
      const { readFileExecute } = await import("../src/agent/tools");

      const result = await readFileExecute(
        { filePath: "read-me.txt" },
        TEST_DIR,
      );

      expect(result).toHaveProperty("content", "read this");
    });

    test("readFileExecute returns error for missing file", async () => {
      const { readFileExecute } = await import("../src/agent/tools");

      const result = await readFileExecute({ filePath: "nope.txt" }, TEST_DIR);

      expect(result).toHaveProperty("error");
    });

    test("readFileExecute blocks path traversal", async () => {
      const { readFileExecute } = await import("../src/agent/tools");

      const result = await readFileExecute(
        { filePath: "../../etc/passwd" },
        TEST_DIR,
      );

      expect(result).toHaveProperty("error");
    });

    test("listFilesExecute lists directory contents", async () => {
      await mkdir(TEST_DIR, { recursive: true });
      await Bun.write(path.join(TEST_DIR, "a.txt"), "a");
      await mkdir(path.join(TEST_DIR, "subdir"), { recursive: true });
      const { listFilesExecute } = await import("../src/agent/tools");

      const result = await listFilesExecute({}, TEST_DIR);

      expect(result).toHaveProperty("files");
      const names = (result as any).files.map((f: any) => f.name);
      expect(names).toContain("a.txt");
      expect(names).toContain("subdir");

      const subdir = (result as any).files.find(
        (f: any) => f.name === "subdir",
      );
      expect(subdir.type).toBe("directory");
    });

    test("listFilesExecute returns error for missing directory", async () => {
      const { listFilesExecute } = await import("../src/agent/tools");

      const result = await listFilesExecute(
        { dirPath: "nonexistent" },
        TEST_DIR,
      );

      expect(result).toHaveProperty("error");
    });

    test("listFilesExecute blocks path traversal", async () => {
      const { listFilesExecute } = await import("../src/agent/tools");

      const result = await listFilesExecute({ dirPath: "../../" }, TEST_DIR);

      expect(result).toHaveProperty("error");
    });
  });

  // Clean up after tool tests
  describe("cleanup", () => {
    test("remove test directory", async () => {
      await rm(TEST_DIR, { recursive: true, force: true });
    });
  });

  describe("convertStoredMessagesToInputs", () => {
    test("is exported from convert.ts", async () => {
      const mod = await import("../src/agent/convert");
      expect(typeof mod.convertStoredMessagesToInputs).toBe("function");
    });

    test("converts a user message", async () => {
      const { convertStoredMessagesToInputs } =
        await import("../src/agent/convert");

      const result = convertStoredMessagesToInputs([
        {
          id: "1",
          role: "user",
          content: "hello",
          createdAt: new Date().toISOString(),
        },
      ]);

      expect(result).toHaveLength(1);
      expect(result[0]).toHaveProperty("role", "user");
      expect(result[0]).toHaveProperty("content", "hello");
    });

    test("converts a plain assistant message", async () => {
      const { convertStoredMessagesToInputs } =
        await import("../src/agent/convert");

      const result = convertStoredMessagesToInputs([
        {
          id: "1",
          role: "assistant",
          content: "Sure!",
          createdAt: new Date().toISOString(),
        },
      ]);

      expect(result).toHaveLength(1);
      expect(result[0]).toHaveProperty("role", "assistant");
      expect(result[0]).toHaveProperty("content", "Sure!");
    });

    test("converts an assistant message with tool calls into function_call + function_call_output pairs", async () => {
      const { convertStoredMessagesToInputs } =
        await import("../src/agent/convert");

      const result = convertStoredMessagesToInputs([
        {
          id: "msg1",
          role: "user",
          content: "create a file",
          createdAt: new Date().toISOString(),
        },
        {
          id: "msg2",
          role: "assistant",
          content: "Done!",
          toolCalls: [
            { name: "bash", arguments: '{"command":"echo hi"}', output: "hi" },
          ],
          createdAt: new Date().toISOString(),
        },
      ]);

      expect(result.length).toBeGreaterThanOrEqual(3);
      expect(result[0]).toHaveProperty("role", "user");

      const fnCall = result.find((r: any) => r.type === "function_call");
      expect(fnCall).toBeDefined();
      expect((fnCall as any).name).toBe("bash");

      const fnOutput = result.find(
        (r: any) => r.type === "function_call_output",
      );
      expect(fnOutput).toBeDefined();
      expect((fnOutput as any).output).toContain("hi");
    });

    test("function_call and function_call_output share the same callId", async () => {
      const { convertStoredMessagesToInputs } =
        await import("../src/agent/convert");

      const result = convertStoredMessagesToInputs([
        {
          id: "msg1",
          role: "assistant",
          content: "",
          toolCalls: [
            { name: "bash", arguments: '{"command":"ls"}', output: "file.txt" },
          ],
          createdAt: new Date().toISOString(),
        },
      ]);

      const fnCall = result.find((r: any) => r.type === "function_call") as any;
      const fnOutput = result.find(
        (r: any) => r.type === "function_call_output",
      ) as any;

      expect(fnCall).toBeDefined();
      expect(fnOutput).toBeDefined();
      expect(fnCall.callId).toBe(fnOutput.callId);
    });
  });
});
