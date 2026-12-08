// File Route Handlers

import type { Request, Response } from "express";
import type { FileEntry } from "../types";
import { loadProject } from "../storage";
import { readdir } from "fs/promises";
import path from "path";

// TODO: GET /api/projects/:id/files — List files in a project's directory
// 1. loadProject(req.params.id) → if null, res.status(404).json({ error: "Project not found" })
// 2. Try readdir(project.directoryPath, { withFileTypes: true })
// 3. Map entries to FileEntry[]: { name: entry.name, type: entry.isDirectory() ? "directory" : "file" }
// 4. res.json(files)
// 5. If readdir throws (directory doesn't exist yet) → res.json([])
export async function handleListFiles(req: Request, res: Response) {
  const id = req.params.id as string;
  const project = await loadProject(id);
  if (!project) {
    return res.status(404).json({
      error: "Project not found",
    });
  }
  try {
    const entries = await readdir(project.directoryPath, {
      withFileTypes: true,
    });
    const files: FileEntry[] = entries.map((entry) => {
      return {
        name: entry.name,
        type: entry.isDirectory() ? "directory" : "file",
      };
    });
    return res.json(files);
  } catch (e: unknown) {
    if (e instanceof Error) {
      const error = e as NodeJS.ErrnoException;
      if (error.code === "ENOENT") {
        return res.json([]);
      }
    }
    throw new Error("Error " + e);
  }
}

// TODO: GET /api/projects/:id/files/*filePath — Read a specific file from the project
// 1. loadProject(req.params.id) → if null, res.status(404).json({ error: "Project not found" })
// 2. Get the file path from req.params.filePath (Express puts the wildcard value here)
// 3. Security check: const fullPath = path.resolve(project.directoryPath, filePath)
//    fullPath must start with path.resolve(project.directoryPath), otherwise → res.status(403).json({ error: "Path not allowed" })
// 4. Check if file exists: await Bun.file(fullPath).exists() → if not, res.status(404).json({ error: "File not found" })
// 5. Read the file: const content = await Bun.file(fullPath).text()
// 6. res.type("text/plain").send(content)
export async function handleReadFile(req: Request, res: Response) {
  const id = req.params.id as string;
  const project = await loadProject(id);
  if (!project) {
    return res.status(404).json({
      error: "Project not found",
    });
  }
  const wildcard = req.params.filePath;
  const filePath = Array.isArray(wildcard) ? path.join(...wildcard) : wildcard;
  // check path exists
  const projectRoot = path.resolve(project.directoryPath);
  const fullPath = path.resolve(projectRoot, filePath);
  const relativePath = path.relative(projectRoot, fullPath);
  if (
    relativePath === ".." ||
    relativePath.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relativePath)
  ) {
    return res.status(403).json({
      error: "Path not allowed",
    });
  }
  // check if file exists
  const file = await Bun.file(fullPath).exists();
  if (!file) {
    return res.status(404).json({ error: "File not found" });
  }
  const content = await Bun.file(fullPath).text();
  return res.type("text/plain").send(content);
  // res.status(501).json({ error: "Not implemented — your turn!" });
}
