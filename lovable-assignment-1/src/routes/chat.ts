// Chat Route Handler

import type { Request, Response } from "express";
import { saveProject, loadProject, generateId } from "../storage";
import { runAgentLoop } from "../agent/loop";
import { convertStoredMessagesToInputs } from "../agent/convert";
import { Message } from "../types";

// TODO: POST /api/projects/:id/chat — Send a message, run the agent, save the response
// 1. Get id from req.params.id and message from req.body.message
//    If message is missing or empty → res.status(400).json({ error: "Message is required" })
// 2. loadProject(id) → if null, res.status(404).json({ error: "Project not found" })
// 3. Build a user Message object: { id: generateId(), role: "user", content: message, createdAt: new Date().toISOString() }
//    Push it to project.messages
// 4. Convert all messages to API format: convertStoredMessagesToInputs(project.messages)
//    Run the agent: await runAgentLoop(inputs, project.directoryPath)
// 5. Build an assistant Message from the result: { id: generateId(), role: "assistant", content: result.content, toolCalls: result.toolCalls, createdAt: new Date().toISOString() }
//    Push it to project.messages
// 6. saveProject(project)
// 7. res.json({ message: assistantMessage })
export async function handleChat(req: Request, res: Response) {
  const id = req.params.id as string;
  const { message } = req.body;
  if (typeof message !== "string" || message.trim().length === 0) {
    return res.status(400).json({ error: "Message is required" });
  }
  const project = await loadProject(id);
  if (!project) {
    return res.status(404).json({
      error: "Project not found",
    });
  }
  // push user message
  project.messages.push({
    id: generateId(),
    role: "user",
    content: message,
    createdAt: new Date().toISOString(),
  });
  // convertStoredMessagesToInputs(project.messages)
  const inputs = convertStoredMessagesToInputs(project.messages);
  // run agent
  const result = await runAgentLoop(inputs, project.directoryPath);
  // build assistant message
  const assistantMessage: Message = {
    id: generateId(),
    role: "assistant",
    content: result.content,
    toolCalls: result.toolCalls,
    createdAt: new Date().toISOString(),
  };
  project.messages.push(assistantMessage);
  // saveProject
  await saveProject(project);
  return res.json({
    message: assistantMessage,
  });
}
