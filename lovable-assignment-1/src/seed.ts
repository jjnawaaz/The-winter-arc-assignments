// Seed script — creates sample data (PROVIDED — do not modify)

import type { Project } from "./types";
import { mkdir } from "fs/promises";
import path from "path";

const DATA_DIR = path.join(import.meta.dir, "../data");
const PROJECTS_DIR = path.join(import.meta.dir, "../projects");

const sampleProject: Project = {
  id: "seed-001",
  name: "demo-app",
  directoryPath: path.join(PROJECTS_DIR, "demo-app-seed-001"),
  messages: [
    {
      id: "msg-001",
      role: "user",
      content: "Create an index.html with a hello world page",
      createdAt: "2026-11-28T10:00:00Z",
    },
    {
      id: "msg-002",
      role: "assistant",
      content: "I created index.html with a basic hello world page for you.",
      toolCalls: [
        {
          name: "bash",
          arguments: JSON.stringify({
            command:
              "echo '<!DOCTYPE html><html><head><title>Hello</title></head><body><h1>Hello World!</h1></body></html>' > index.html",
          }),
          output: "Command executed successfully (no output).",
        },
      ],
      createdAt: "2026-11-28T10:00:05Z",
    },
    {
      id: "msg-003",
      role: "user",
      content: "Now add a styles.css file and link it",
      createdAt: "2026-11-28T10:01:00Z",
    },
    {
      id: "msg-004",
      role: "assistant",
      content:
        "I created styles.css with some basic styling and linked it in index.html.",
      toolCalls: [
        {
          name: "bash",
          arguments: JSON.stringify({
            command:
              "echo 'body { font-family: sans-serif; margin: 2rem; background: #f5f5f5; }' > styles.css",
          }),
          output: "Command executed successfully (no output).",
        },
        {
          name: "bash",
          arguments: JSON.stringify({
            command:
              "sed -i '' 's|</head>|<link rel=\"stylesheet\" href=\"styles.css\"></head>|' index.html",
          }),
          output: "Command executed successfully (no output).",
        },
      ],
      createdAt: "2026-11-28T10:01:10Z",
    },
  ],
  createdAt: "2026-11-28T10:00:00Z",
};

async function seed() {
  await mkdir(DATA_DIR, { recursive: true });
  await mkdir(sampleProject.directoryPath, { recursive: true });

  const filePath = path.join(DATA_DIR, `${sampleProject.id}.json`);
  await Bun.write(filePath, JSON.stringify(sampleProject, null, 2));

  await Bun.write(
    path.join(sampleProject.directoryPath, "index.html"),
    `<!DOCTYPE html>
<html>
<head>
  <title>Hello</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <h1>Hello World!</h1>
</body>
</html>`
  );

  await Bun.write(
    path.join(sampleProject.directoryPath, "styles.css"),
    `body {
  font-family: sans-serif;
  margin: 2rem;
  background: #f5f5f5;
}`
  );

  console.log("Seed complete!");
  console.log(`  Project JSON: ${filePath}`);
  console.log(`  Project dir:  ${sampleProject.directoryPath}`);
  console.log(`  Messages:     ${sampleProject.messages.length}`);
}

seed().catch(console.error);
