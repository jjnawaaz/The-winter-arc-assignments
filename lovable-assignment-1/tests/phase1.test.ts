import { describe, test, expect, beforeAll, afterAll } from "bun:test";
import {
  generateId,
  saveProject,
  loadProject,
  listProjects,
  deleteProject,
} from "../src/storage";
import type { Project } from "../src/types";
import { mkdir } from "fs/promises";
import path from "path";

const DATA_DIR = path.join(import.meta.dir, "../data");

beforeAll(async () => {
  await mkdir(DATA_DIR, { recursive: true });
});

afterAll(async () => {
  const { readdir, unlink } = await import("fs/promises");
  const files = await readdir(DATA_DIR);
  for (const file of files) {
    if (file.startsWith("test-")) {
      await unlink(path.join(DATA_DIR, file));
    }
  }
});

describe("Phase 1: Storage Helpers", () => {
  describe("generateId()", () => {
    test("returns a non-empty string", () => {
      const id = generateId();
      expect(typeof id).toBe("string");
      expect(id.length).toBeGreaterThan(0);
    });

    test("returns unique values each time", () => {
      const ids = new Set<string>();
      for (let i = 0; i < 100; i++) {
        ids.add(generateId());
      }
      expect(ids.size).toBe(100);
    });
  });

  describe("saveProject() and loadProject()", () => {
    const testProject: Project = {
      id: "test-save-load",
      name: "test-project",
      directoryPath: "./projects/test-project-123",
      messages: [],
      createdAt: new Date().toISOString(),
    };

    test("saves a project and loads it back", async () => {
      await saveProject(testProject);

      const loaded = await loadProject(testProject.id);
      expect(loaded).not.toBeNull();
      expect(loaded!.id).toBe(testProject.id);
      expect(loaded!.name).toBe(testProject.name);
      expect(loaded!.directoryPath).toBe(testProject.directoryPath);
      expect(loaded!.messages).toEqual([]);
    });

    test("saves a project with messages", async () => {
      const projectWithMessages: Project = {
        id: "test-with-messages",
        name: "chat-project",
        directoryPath: "./projects/chat-project-456",
        messages: [
          {
            id: "msg-1",
            role: "user",
            content: "Hello!",
            createdAt: new Date().toISOString(),
          },
          {
            id: "msg-2",
            role: "assistant",
            content: "Hi there!",
            toolCalls: [
              {
                name: "bash",
                arguments: '{"command":"echo hi"}',
                output: "hi",
              },
            ],
            createdAt: new Date().toISOString(),
          },
        ],
        createdAt: new Date().toISOString(),
      };

      await saveProject(projectWithMessages);
      const loaded = await loadProject(projectWithMessages.id);

      expect(loaded).not.toBeNull();
      expect(loaded!.messages).toHaveLength(2);
      expect(loaded!.messages[0].role).toBe("user");
      expect(loaded!.messages[1].toolCalls).toHaveLength(1);
      expect(loaded!.messages[1].toolCalls![0].name).toBe("bash");
    });

    test("the JSON file actually exists on disk", async () => {
      const filePath = path.join(DATA_DIR, `${testProject.id}.json`);
      const file = Bun.file(filePath);
      expect(await file.exists()).toBe(true);

      const content = await file.json();
      expect(content.id).toBe(testProject.id);
    });
  });

  describe("loadProject() — not found", () => {
    test("returns null for a non-existent project", async () => {
      const result = await loadProject("does-not-exist-xyz");
      expect(result).toBeNull();
    });
  });

  describe("listProjects()", () => {
    test("returns an array including previously saved projects", async () => {
      const projects = await listProjects();
      expect(Array.isArray(projects)).toBe(true);

      const ids = projects.map((p) => p.id);
      expect(ids).toContain("test-save-load");
      expect(ids).toContain("test-with-messages");
    });

    test("each project has the required fields", async () => {
      const projects = await listProjects();
      for (const project of projects) {
        expect(project).toHaveProperty("id");
        expect(project).toHaveProperty("name");
        expect(project).toHaveProperty("directoryPath");
        expect(project).toHaveProperty("messages");
        expect(project).toHaveProperty("createdAt");
      }
    });
  });

  describe("deleteProject()", () => {
    test("deletes a project file", async () => {
      const before = await loadProject("test-save-load");
      expect(before).not.toBeNull();

      await deleteProject("test-save-load");

      const after = await loadProject("test-save-load");
      expect(after).toBeNull();
    });

    test("does not throw when deleting a non-existent project", async () => {
      await deleteProject("never-existed-abc");
    });
  });
});
