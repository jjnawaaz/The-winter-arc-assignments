// HTTP Server — Express with all routes mounted (PROVIDED — do not modify)

import express from "express";
import {
  handleCreateProject,
  handleListProjects,
  handleGetProject,
} from "./routes/projects";
import { handleChat } from "./routes/chat";
import { handleListFiles, handleReadFile } from "./routes/files";

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json());

app.post("/api/projects", handleCreateProject);
app.get("/api/projects", handleListProjects);
app.get("/api/projects/:id", handleGetProject);

app.post("/api/projects/:id/chat", handleChat);

app.get("/api/projects/:id/files", handleListFiles);
app.get("/api/projects/:id/files/*filePath", handleReadFile);

app.use((_req, res) => {
  res.status(404).json({ error: "Not found" });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
