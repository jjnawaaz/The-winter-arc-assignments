import type { Project } from "../types";
import { readdir, unlink } from "fs/promises";
import path from "node:path";
const DATA_DIR = path.join(import.meta.dir, "../../data");

// // TODO: Return crypto.randomUUID()
export function generateId(): string {
  try {
    const uuid = crypto.randomUUID();
    return uuid;
  } catch (e) {
    throw new Error("Not implemented — your turn!");
  }
}

// TODO: Write project as JSON to /data/<project.id>.json using Bun.write()
export async function saveProject(project: Project): Promise<void> {
  try {
    const projectData = {
      id: project.id,
      name: project.name,
      directoryPath: project.directoryPath,
      messages: project.messages,
      createdAt: project.createdAt,
    };
    await Bun.write(
      `${DATA_DIR}/${project.id}.json`,
      JSON.stringify(projectData, null, 2),
    );
    return;
  } catch (e) {
    console.log(e);
    throw new Error("Not implemented — your turn!");
  }
}

// // TODO: Read /data/<id>.json using Bun.file(), return null if not found
export async function loadProject(id: string): Promise<Project | null> {
  try {
    const file = Bun.file(`${DATA_DIR}/${id}.json`);
    if (!(await file.exists())) {
      console.log("File not found");
      return null;
    }
    const data = await file.json();
    console.log(data);
    return data;
  } catch (e) {
    console.log(e);
    throw new Error("Not implemented — your turn!");
  }
}

// // TODO: Read all .json files from /data/, parse each, return as array
export async function listProjects(): Promise<Project[]> {
  try {
    const glob = new Bun.Glob("*.json");
    const readPromises: Promise<Project>[] = [];
    for await (const fileName of glob.scan({ cwd: DATA_DIR })) {
      const filePath = `${DATA_DIR}/${fileName}`;
      readPromises.push(Bun.file(filePath).json());
    }

    // read all json parsed files
    const projects = await Promise.all(readPromises);
    console.log(projects);
    return projects;
  } catch (e) {
    console.log(e);
    throw new Error("Not implemented — your turn!");
  }
}

// // TODO: Delete /data/<id>.json using unlink(). Don't throw if missing.
export async function deleteProject(id: string): Promise<void> {
  try {
    const file = Bun.file(`${DATA_DIR}/${id}.json`);
    // check if the file exists
    if (!(await file.exists())) {
      console.log("File not found");
      return;
    }
    await file.delete();
  } catch (e) {
    throw new Error("Not implemented — your turn!");
  }
}
