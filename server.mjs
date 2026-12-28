// Darsak server: serves the Arabic RTL page, a small JSON API for the
// no-AI fallback search, and a stateless MCP endpoint at /mcp.
// AI Connect (the <aiconnect-chat> element in index.html) connects the
// visitor's own AI account to these MCP tools; no API key lives here.
// The MCP wiring follows TensorPass's official web-components example:
// https://github.com/tensorpass/aiconnect/tree/main/examples/web-components
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";
import { buildStudyPlan, getQuiz, listTopics, searchLessons } from "./src/catalog.mjs";

const port = Number(process.env.PORT || 8080);
const page = await readFile(new URL("./index.html", import.meta.url), "utf8");

const asText = (value) => ({
  content: [{ type: "text", text: JSON.stringify(value, null, 2) }],
});

function buildMcpServer() {
  const server = new McpServer({ name: "darsak", version: "1.0.0" });

  server.registerTool(
    "search_lessons",
    {
      title: "Search lessons",
      description:
        "Search the Darsak lesson catalog. Arabic queries are normalized, so spelling variants (hamza, teh marbuta, diacritics) still match. Filter by topic, level or maximum minutes.",
      inputSchema: {
        query: z.string().default(""),
        topic: z.enum(["python", "web", "data", "ai"]).optional(),
        level: z.enum(["beginner", "intermediate", "advanced"]).optional(),
        maxMinutes: z.number().int().positive().optional(),
      },
    },
    async ({ query, topic, level, maxMinutes }) =>
      asText(searchLessons(query, { topic, level, maxMinutes })),
  );

  server.registerTool(
    "build_study_plan",
    {
      title: "Build a study plan",
      description:
        "Build a day-by-day study plan for a topic that respects a daily minute budget, easiest lessons first.",
      inputSchema: {
        topic: z.enum(["python", "web", "data", "ai"]).optional(),
        days: z.number().int().min(1).max(30).default(5),
        minutesPerDay: z.number().int().min(10).max(480).default(45),
      },
    },
    async (options) => asText(buildStudyPlan(options)),
  );

  server.registerTool(
    "quiz_me",
    {
      title: "Quiz me",
      description:
        "Return one multiple-choice question for a topic. The correct answer is deliberately not included; check the learner's reply against the lesson summary.",
      inputSchema: { topic: z.enum(["python", "web", "data", "ai"]) },
    },
    async ({ topic }) => asText(getQuiz(topic) ?? { error: "unknown topic", topics: listTopics() }),
  );

  return server;
}

function sendJson(res, status, value) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(value));
}

const httpServer = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (url.pathname === "/" || url.pathname === "/index.html") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end(page);
    return;
  }

  if (url.pathname === "/health") {
    sendJson(res, 200, { ok: true, topics: listTopics() });
    return;
  }

  // Fallback for visitors without an AI account connected yet.
  if (url.pathname === "/api/search") {
    const maxMinutes = Number(url.searchParams.get("maxMinutes")) || undefined;
    sendJson(res, 200, {
      lessons: searchLessons(url.searchParams.get("q") || "", {
        topic: url.searchParams.get("topic") || undefined,
        level: url.searchParams.get("level") || undefined,
        maxMinutes,
      }),
    });
    return;
  }

  if (url.pathname === "/mcp") {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    let body;
    try {
      body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : undefined;
    } catch {
      sendJson(res, 400, { error: "invalid JSON" });
      return;
    }
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
    });
    const server = buildMcpServer();
    res.on("close", () => {
      transport.close();
      server.close();
    });
    await server.connect(transport);
    await transport.handleRequest(req, res, body);
    return;
  }

  sendJson(res, 404, { error: "not found" });
});

httpServer.listen(port, () => {
  console.log(`Darsak listening on http://localhost:${port} (MCP at /mcp)`);
});
