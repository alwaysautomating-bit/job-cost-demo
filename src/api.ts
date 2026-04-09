import { Container, Note } from "./types";

export const api = {
  async getContainers(): Promise<Container[]> {
    const res = await fetch("/api/containers");
    return res.json();
  },
  async createContainer(name: string, type: string = 'folder'): Promise<Container> {
    const res = await fetch("/api/containers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, type }),
    });
    return res.json();
  },
  async getNotes(): Promise<Note[]> {
    const res = await fetch("/api/notes");
    return res.json();
  },
  async createNote(content: string, tags: string, container_id: number): Promise<Note> {
    const res = await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content, tags, container_id }),
    });
    return res.json();
  },
  async updateNote(id: number, updates: { status?: string; container_id?: number; reset_timer?: boolean }): Promise<void> {
    await fetch(`/api/notes/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
  },
  async deleteNote(id: number): Promise<void> {
    await fetch(`/api/notes/${id}`, {
      method: "DELETE",
    });
  }
};
