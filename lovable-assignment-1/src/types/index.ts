// Shared types — DO NOT MODIFY

export interface Project {
  id: string;
  name: string;
  directoryPath: string;
  messages: Message[];
  createdAt: string;
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  toolCalls?: ToolCall[];
  createdAt: string;
}

export interface ToolCall {
  name: string;
  arguments: string;
  output: string;
}

export interface ChatRequest {
  message: string;
}

export interface ChatResponse {
  message: Message;
}

export interface FileEntry {
  name: string;
  type: "file" | "directory";
}
