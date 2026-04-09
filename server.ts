import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("notes.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS containers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT DEFAULT 'folder'
  );

  CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    content TEXT NOT NULL,
    tags TEXT,
    container_id INTEGER,
    status TEXT DEFAULT 'active',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (container_id) REFERENCES containers (id)
  );
`);

// Seed default containers if empty
const containerCount = db.prepare("SELECT COUNT(*) as count FROM containers").get() as { count: number };
if (containerCount.count === 0) {
  db.prepare("INSERT INTO containers (name, type) VALUES (?, ?)").run("Backlog", "backlog");
  db.prepare("INSERT INTO containers (name, type) VALUES (?, ?)").run("To-Do List", "todo");
  db.prepare("INSERT INTO containers (name, type) VALUES (?, ?)").run("Project Alpha", "folder");
}

async function startServer() {
  const app = express();
  app.use(express.json());

  const PORT = 3000;

  // API Routes
  app.get("/api/containers", (req, res) => {
    const containers = db.prepare("SELECT * FROM containers").all();
    res.json(containers);
  });

  app.post("/api/containers", (req, res) => {
    const { name, type } = req.body;
    const result = db.prepare("INSERT INTO containers (name, type) VALUES (?, ?)").run(name, type || 'folder');
    res.json({ id: result.lastInsertRowid, name, type });
  });

  app.get("/api/notes", (req, res) => {
    const notes = db.prepare(`
      SELECT n.*, c.name as container_name 
      FROM notes n 
      LEFT JOIN containers c ON n.container_id = c.id
      ORDER BY n.created_at DESC
    `).all();
    res.json(notes);
  });

  app.post("/api/notes", (req, res) => {
    const { content, tags, container_id } = req.body;
    const result = db.prepare("INSERT INTO notes (content, tags, container_id) VALUES (?, ?, ?)").run(content, tags, container_id);
    res.json({ id: result.lastInsertRowid, content, tags, container_id });
  });

  app.patch("/api/notes/:id", (req, res) => {
    const { id } = req.params;
    const { status, container_id, reset_timer } = req.body;
    
    if (reset_timer) {
      db.prepare("UPDATE notes SET created_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(id);
    }
    
    if (status) {
      db.prepare("UPDATE notes SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(status, id);
    }

    if (container_id !== undefined) {
      db.prepare("UPDATE notes SET container_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(container_id, id);
    }

    res.json({ success: true });
  });

  app.delete("/api/notes/:id", (req, res) => {
    db.prepare("DELETE FROM notes WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
