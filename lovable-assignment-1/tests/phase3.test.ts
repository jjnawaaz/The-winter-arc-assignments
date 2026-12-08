import { describe, test, expect, beforeAll, afterAll } from "bun:test";
import { mkdir } from "fs/promises";
import path from "path";

const BASE_URL = "http://localhost:3001";
const DATA_DIR = path.join(import.meta.dir, "../data");
const PROJECTS_DIR = path.join(import.meta.dir, "../projects");

let serverProcess: ReturnType<typeof Bun.spawn>;

beforeAll(async () => {
  await mkdir(DATA_DIR, { recursive: true });
  await mkdir(PROJECTS_DIR, { recursive: true });

  serverProcess = Bun.spawn(["bun", "run", "src/server.ts"], {
    env: { ...process.env, PORT: "3001" },
    cwd: path.join(import.meta.dir, ".."),
    stdout: "pipe",
    stderr: "pipe",
  });

  for (let i = 0; i < 30; i++) {
    try {
      await fetch(`${BASE_URL}/api/projects`);
      break;
    } catch {
      await Bun.sleep(200);
    }
  }
});

afterAll(async () => {
  if (serverProcess) serverProcess.kill();

  const { readdir, unlink } = await import("fs/promises");
  try {
    const files = await readdir(DATA_DIR);
    for (const file of files) {
      if (file.startsWith("phase3-") || file.includes("-phase3-")) {
        await unlink(path.join(DATA_DIR, file));
      }
    }
  } catch {}
});

async function api(method: string, urlPath: string, body?: unknown): Promise<globalThis.Response> {
  const options: RequestInit = {
    method,
    headers: { "Content-Type": "application/json" },
  };
  if (body) options.body = JSON.stringify(body);
  return fetch(`${BASE_URL}${urlPath}`, options);
}

describe("Phase 3: API Endpoints", () => {
  let createdProjectId: string;

  describe("POST /api/projects", () => {
    test("creates a new project", async () => {
      const res = await api("POST", "/api/projects", { name: "phase3-test-project" });

      expect(res.status).toBe(201);
      const project = await res.json();

      expect(project.id).toBeDefined();
      expect(project.name).toBe("phase3-test-project");
      expect(project.messages).toEqual([]);
      expect(project.createdAt).toBeDefined();
      expect(project.directoryPath).toBeDefined();

      createdProjectId = project.id;
    });

    test("returns 400 when name is missing", async () => {
      const res = await api("POST", "/api/projects", {});
      expect(res.status).toBe(400);
    });

    test("returns 400 when name is empty", async () => {
      const res = await api("POST", "/api/projects", { name: "" });
      expect(res.status).toBe(400);
    });

    test("creates the project directory on disk", async () => {
      const res = await api("GET", `/api/projects/${createdProjectId}`);
      const project = await res.json();

      const dirPath = path.resolve(path.join(import.meta.dir, ".."), project.directoryPath);
      const { readdir } = await import("fs/promises");
      const entries = await readdir(dirPath);
      expect(Array.isArray(entries)).toBe(true);
    });
  });

  describe("GET /api/projects", () => {
    test("returns an array of projects", async () => {
      const res = await api("GET", "/api/projects");
      expect(res.status).toBe(200);

      const projects = await res.json();
      expect(Array.isArray(projects)).toBe(true);
      expect(projects.length).toBeGreaterThan(0);
    });

    test("projects in list do NOT include messages", async () => {
      const res = await api("GET", "/api/projects");
      const projects = await res.json();

      for (const project of projects) {
        expect(project).toHaveProperty("id");
        expect(project).toHaveProperty("name");
        expect(project).toHaveProperty("createdAt");
        expect(project).not.toHaveProperty("messages");
      }
    });
  });

  describe("GET /api/projects/:id", () => {
    test("returns a project by ID", async () => {
      const res = await api("GET", `/api/projects/${createdProjectId}`);
      expect(res.status).toBe(200);

      const project = await res.json();
      expect(project.id).toBe(createdProjectId);
      expect(project.name).toBe("phase3-test-project");
      expect(project.messages).toEqual([]);
    });

    test("returns 404 for non-existent project", async () => {
      const res = await api("GET", "/api/projects/does-not-exist-xyz");
      expect(res.status).toBe(404);
    });
  });

  describe("POST /api/projects/:id/chat", () => {
    test("returns 404 for non-existent project", async () => {
      const res = await api("POST", "/api/projects/fake-id/chat", { message: "hello" });
      expect(res.status).toBe(404);
    });

    test("returns 400 when message is missing", async () => {
      const res = await api("POST", `/api/projects/${createdProjectId}/chat`, {});
      expect(res.status).toBe(400);
    });

    test("returns 400 when message is empty", async () => {
      const res = await api("POST", `/api/projects/${createdProjectId}/chat`, { message: "" });
      expect(res.status).toBe(400);
    });

    test("sends a message and gets an AI response", async () => {
      const res = await api("POST", `/api/projects/${createdProjectId}/chat`, {
        message: "Create a file called hello.txt containing 'Hello World'",
      });
      expect(res.status).toBe(200);

      const data = await res.json();
      expect(data.message).toBeDefined();
      expect(data.message.id).toBeDefined();
      expect(data.message.role).toBe("assistant");
      expect(data.message.content).toBeDefined();
      expect(data.message.createdAt).toBeDefined();
    }, 60_000);

    test("conversation history is persisted", async () => {
      const res = await api("GET", `/api/projects/${createdProjectId}`);
      const project = await res.json();

      expect(project.messages.length).toBeGreaterThanOrEqual(2);
      expect(project.messages[0].role).toBe("user");
      expect(project.messages[1].role).toBe("assistant");
    }, 10_000);
  });

  describe("GET /api/projects/:id/files", () => {
    test("returns 404 for non-existent project", async () => {
      const res = await api("GET", "/api/projects/fake-id/files");
      expect(res.status).toBe(404);
    });

    test("returns a list of files in the project directory", async () => {
      const res = await api("GET", `/api/projects/${createdProjectId}/files`);
      expect(res.status).toBe(200);

      const files = await res.json();
      expect(Array.isArray(files)).toBe(true);

      for (const entry of files) {
        expect(entry).toHaveProperty("name");
        expect(entry).toHaveProperty("type");
        expect(["file", "directory"]).toContain(entry.type);
      }
    });
  });

  describe("GET /api/projects/:id/files/* (read file)", () => {
    test("returns 404 for non-existent project", async () => {
      const res = await fetch(`${BASE_URL}/api/projects/fake-id/files/test.txt`);
      expect(res.status).toBe(404);
    });

    test("returns 404 for non-existent file", async () => {
      const res = await fetch(`${BASE_URL}/api/projects/${createdProjectId}/files/does-not-exist.txt`);
      expect(res.status).toBe(404);
    });

    test("blocks path traversal attempts", async () => {
      const res = await fetch(`${BASE_URL}/api/projects/${createdProjectId}/files/../../etc/passwd`);
      expect([403, 404]).toContain(res.status);
    });

    test("blocks encoded path traversal", async () => {
      const res = await fetch(`${BASE_URL}/api/projects/${createdProjectId}/files/..%2F..%2Fetc%2Fpasswd`);
      expect([403, 404]).toContain(res.status);
    });
  });

  describe("Unknown routes", () => {
    test("returns 404 for unknown paths", async () => {
      const res = await fetch(`${BASE_URL}/api/unknown`);
      expect(res.status).toBe(404);
    });
  });
});
