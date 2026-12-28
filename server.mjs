// Darsak server: serves the Arabic RTL page, a JSON API for the no-AI
// fallback search, and a stateless MCP endpoint at /api/mcp.
// AI Connect (the <aiconnect-chat> element in index.html) connects the
// visitor's own AI account to these MCP tools; no API key lives here.
// Wiring follows TensorPass's official web-components example:
// https://github.com/tensorpass/aiconnect/tree/main/examples/web-components
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import {
  buildStudyPlan,
  getQuiz,
  listTopics,
  searchLessons,
} from "./src/catalog.mjs";

const port = Number(process.env.PORT || 8080);
const page = await readFile(new URL("./index.html", import.meta.url), "utf8");

const TOOLS = [
  {
    name: "search_lessons",
    description:
      "Search the Darsak lesson catalog. Arabic queries are normalized, so spelling variants (hamza, teh marbuta, diacritics) still match. Filter by topic, level or maximum minutes.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Arabic or English search text" },
        topic: { type: "string", enum: ["python", "web", "data", "ai"] },
        level: { type: "string", enum: ["beginner", "intermediate", "advanced"] },
        maxMinutes: { type: "number", description: "Only lessons at most this long" },
      },
    },
  },
  {
    name: "build_study_plan",
    description:
      "Build a day-by-day study plan for a topic that respects a daily minute budget, easiest lessons first.",
    inputSchema: {
      type: "object",
      properties: {
        topic: { type: "string", enum: ["python", "web", "data", "ai"] },
        days: { type: "number", description: "Number of days (1-30, default 5)" },
        minutesPerDay: { type: "number", description: "Daily budget (10-480, default 45)" },
      },
    },
  },
  {
    name: "quiz_me",
    description:
      "Return one multiple-choice question for a topic. The correct answer is deliberately not included; ask the learner first.",
    inputSchema: {
      type: "object",
      properties: {
        topic: { type: "string", enum: ["python", "web", "data", "ai"] },
      },
      required: ["topic"],
    },
  },
];

const clamp = (value, min, max, fallback) => {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
};

function callTool(name, args = {}) {
  switch (name) {
    case "search_lessons":
      return searchLessons(args.query || "", {
        topic: args.topic,
        level: args.level,
        maxMinutes: args.maxMinutes,
      });
    case "build_study_plan":
      return buildStudyPlan({
        topic: args.topic,
        days: clamp(args.days, 1, 30, 5),
        minutesPerDay: clamp(args.minutesPerDay, 10, 480, 45),
      });
    case "quiz_me":
      return getQuiz(args.topic) ?? { error: "unknown topic", topics: listTopics() };
    default:
      throw new Error(`unknown tool: ${name}`);
  }
}

function buildMcpServer() {
  const server = new Server(
    { name: "darsak", version: "1.0.0" },
    { capabilities: { tools: {} } },
  );
  server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }));
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    try {
      const result = callTool(name, args);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    } catch (error) {
      return {
        content: [{ type: "text", text: String(error.message || error) }],
        isError: true,
      };
    }
  });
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

  // Fallback for visitors who have not connected an AI account yet.
  if (url.pathname === "/api/search") {
    sendJson(res, 200, {
      lessons: searchLessons(url.searchParams.get("q") || "", {
        topic: url.searchParams.get("topic") || undefined,
        level: url.searchParams.get("level") || undefined,
        maxMinutes: Number(url.searchParams.get("maxMinutes")) || undefined,
      }),
    });
    return;
  }

  if (url.pathname === "/api/mcp") {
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
  console.log(`Darsak listening on http://localhost:${port} (MCP at /api/mcp)`);
});
