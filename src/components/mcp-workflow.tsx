"use client";

import { useEffect, useState } from "react";
import { mcpWorkflowEyebrows, mcpWorkflowSnippet, mcpWorkflowTabs } from "@/lib/site/snippets";
import { Copy, Tabs } from "./ui";

export function McpWorkflowPanel() {
  const [active, setActive] = useState(0);
  const [origin, setOrigin] = useState("");
  useEffect(() => { setOrigin(window.location.origin); }, []);
  const code = mcpWorkflowSnippet(active, origin);
  return <div className="mcp-workflow">
    <div className="developer-outer"><div className="developer-window">
      <div className="window-traffic" aria-hidden="true"><i/><i/><i/><span>ALLOCA / MCP AGENT WORKFLOW</span></div>
      <Tabs items={mcpWorkflowTabs} active={active} change={setActive} label="Complete MCP workflow" className="code-tabs">
        <div className="code-body" key={active}>
          <div className="code-meta"><span className="eyebrow">{mcpWorkflowEyebrows[active]}</span><Copy value={code} name="Copy code" compact/></div>
          <pre tabIndex={0} aria-label={`${mcpWorkflowTabs[active]} example`}><code>{code.split("\n").map((line, i) => <span key={i} className={line.startsWith("//") || line.startsWith("#") ? "code-comment" : line.includes("await ") || line.includes("new ") ? "code-call" : ""}>{line}{"\n"}</span>)}</code></pre>
        </div>
      </Tabs>
    </div></div>
    <p className="mcp-workflow-note"><strong>Signing boundary:</strong> Alloca prepares unsigned transaction kinds and verifies evidence. The agent&apos;s own runtime signs and submits the reservation with its authorised wallet; only the customer can sign checkout. A successful eligibility check or preparation is not a hold.</p>
  </div>;
}
