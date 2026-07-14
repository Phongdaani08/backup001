import type { AgentStep } from "@/lib/types";
import SqlResultTable from "./SqlResultTable";

// Each tool maps to one of the agent's status colors, so the trace reads
// as a sequence of colored stages rather than a flat log. Full class names
// are spelled out (not interpolated) so Tailwind's static analysis picks
// them up at build time.
const TOOL_ACCENT: Record<string, string> = {
  RetrieveSchema: "bg-violet",
  GenerateSql: "bg-amber",
  ValidateSql: "bg-amber",
  ExecuteSql: "bg-teal",
};

function toolLabel(toolName: string): string {
  switch (toolName) {
    case "RetrieveSchema":
      return "Searching schema index";
    case "GenerateSql":
      return "Writing SQL";
    case "ValidateSql":
      return "Checking query";
    case "ExecuteSql":
      return "Running query";
    default:
      return toolName;
  }
}

export default function AgentTrace({ steps, live }: { steps: AgentStep[]; live?: boolean }) {
  return (
    <div className="space-y-2 my-2">
      {steps.map((step, i) => {
        const k = step.kind;

        if (k.kind === "Thought") {
          return (
            <p key={i} className="text-sm text-fog italic pl-3 border-l-2 border-line">
              {k.content}
            </p>
          );
        }

        if (k.kind === "ToolCall") {
          const toolName = (k.call as { tool: string }).tool;
          const accent = TOOL_ACCENT[toolName] ?? "bg-fog";
          return (
            <div key={i} className="flex items-center gap-2 text-xs text-fog pl-3">
              <span className={`inline-block h-1.5 w-1.5 rounded-full ${accent} shrink-0`} />
              <span>{toolLabel(toolName)}…</span>
            </div>
          );
        }

        if (k.kind === "ToolResult") {

        const result = k.result as { tool: string } & Record<string, unknown>;
          {/* if (result.tool === "QueryResult") { */}
          {/*   return ( */}
          {/*     <div key={i} className="pl-3"> */}
          {/*       <SqlResultTable result={(result as any)[0]} /> */}
          {/*     </div> */}
          {/*   ); */}
          {/* } */}
        if (result.tool === "QueryResult") {
          return (
            <div key={i} className="pl-3">
              <SqlResultTable result={result.result} />
            </div>
          );
        }
          if (result.tool === "GeneratedSql") {
            return (
              <pre key={i} className="ml-3 rounded-md bg-panel border border-line px-3 py-2 text-xs font-mono text-amber/90 overflow-x-auto">
                {/* {(result as any)[0]} */}
                {result.sql}
              </pre>
            );
          }
          if (result.tool === "Error") {
            return (
              <p key={i} className="pl-3 text-sm text-rose">
               {result.message}
                {/* {(result as any)[0]} */}
              </p>
            );
          }
          return null; // schema chunks / validation results are retrieval plumbing, not worth showing
        }

        if (k.kind === "FinalAnswer") {
          {/* return ( */}
          {/*   <p key={i} className="text-mist leading-relaxed"> */}
          {/*     {k.content} */}
          {/*   </p> */}
          {/* ); */}
          return null;
        }

if (result.tool === "SchemaChunks") {
  const chunks = result.chunks as {
    content: string;
    source: {
      table_name: string;
    };
    score: number;
  }[];

  return (
    <div key={i} className="pl-3 space-y-1">
      <p className="text-xs text-fog">
        Retrieved schema:
      </p>

      {chunks.map((chunk, idx) => (
        <div
          key={idx}
          className="rounded-md bg-panel border border-line px-3 py-2 text-xs"
        >
          <div className="font-mono text-violet">
            {chunk.source.table_name}
          </div>

          <div className="text-mist">
            {chunk.content}
          </div>

          <div className="text-fog">
            score: {chunk.score.toFixed(3)}
          </div>
        </div>
      ))}
    </div>
  );
}

        return null;
      })}
      {live && (
        <div className="flex items-center gap-2 pl-3 pt-1">
          <span className="h-1.5 w-1.5 rounded-full bg-violet animate-pulse" />
          <span className="text-xs text-fog">thinking…</span>
        </div>
      )}
    </div>
  );
}
