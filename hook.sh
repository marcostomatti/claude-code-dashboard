#!/usr/bin/env bash
# Claude Code hook — forwards all events to the activity dashboard.
#
# Install in ~/.claude/settings.json or .claude/settings.json:
#
#   "hooks": {
#     "PreToolUse":        [{ "matcher": "", "hooks": [{ "type": "command", "command": "/path/to/hook.sh" }] }],
#     "PostToolUse":       [{ "matcher": "", "hooks": [{ "type": "command", "command": "/path/to/hook.sh" }] }],
#     "Notification":      [{ "matcher": "", "hooks": [{ "type": "command", "command": "/path/to/hook.sh" }] }],
#     "Stop":              [{ "matcher": "", "hooks": [{ "type": "command", "command": "/path/to/hook.sh" }] }],
#     "UserPromptSubmit":  [{ "matcher": "", "hooks": [{ "type": "command", "command": "/path/to/hook.sh" }] }]
#   }

DASHBOARD_URL="${CLAUDE_DASHBOARD_URL:-http://localhost:4242/events}"

# Read the JSON payload from stdin, add timestamp
payload=$(cat)

# Fire-and-forget POST — don't block Claude
curl -s -X POST "$DASHBOARD_URL" \
  -H "Content-Type: application/json" \
  -d "$payload" \
  >/dev/null 2>&1 &

exit 0
