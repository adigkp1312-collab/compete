---
name: compete
description: Run a competition between two AI agents on a coding task
---

# Agent Competition

Run a head-to-head competition between AI coding agents.

## Usage

When the user invokes `/compete`, you should:

1. **Get the task** - Ask what task the agents should compete on, or use the current context (selected code, error messages, etc.)

2. **Launch the web UI** - Start the agent-compete-web server and open it in the browser:

```bash
cd /Users/guptaaditya/Applications/agent-compete-web && npm run dev &
open http://localhost:3000
```

3. **Or run inline** - If the user wants a quick competition without the UI, spawn two Task agents in parallel:

```
I'll run a competition between two agents on this task.

**Task:** [describe the task]

Spawning Agent A and Agent B in parallel...
```

Then use the Task tool to spawn two Explore agents with competition prompts.

## Inline Competition Flow

If running without the web UI:

### Phase 1: Solve
Spawn two Task agents in parallel with:
- Same task description
- Each told they're competing against the other
- Ask for structured output: Analysis, Solution, Reasoning

### Phase 2: Cross-Review
After both complete, spawn two more agents:
- Agent A reviews Agent B's solution
- Agent B reviews Agent A's solution

### Phase 3: Judge
Act as the judge yourself:
- Compare both solutions
- Score on: Correctness (40%), Code Quality (25%), Explanation (20%), Efficiency (15%)
- Declare a winner with reasoning

## Example

User: `/compete debug this auth error`

You:
1. Note the error context from the conversation
2. Spawn Agent A and Agent B with the debugging task
3. Present both solutions side by side
4. Cross-review
5. Judge and declare winner
