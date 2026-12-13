# Studio Relay

Studio Relay is a role-aware creator operations console for thumbnail approvals and YouTube publishing workflows. The product design source of truth is [design-system/creator-ops-studio/MASTER.md](design-system/creator-ops-studio/MASTER.md).

## Requirements

- Node.js 20.9 or newer
- Python 3 for the installed UI/UX Pro Max search scripts
- An n8n workflow configured to accept task imports and approval decisions

## Local setup

1. Copy `.env.example` to `.env` and set a unique `JWT_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` (at least 12 characters).
2. Set `N8N_WEBHOOK_SECRET` to the same secret used by your n8n workflows. Set the task and approval webhook paths to the actual paths configured in n8n.
3. Install dependencies with `npm install`.
4. Create the local SQLite schema and generate Prisma Client:

   ```powershell
   npm run db:push
   npm run db:generate
   npm run db:seed
   ```

5. Start the app with `npm run dev`, then open `http://localhost:3000`.

The first seed creates or updates the Admin account from environment variables. Editor accounts are created from Team & Editors. Keep `.env` out of source control.

## Roles

- `ADMIN` can access the command center, review studio, team, and integrations.
- `EDITOR` is routed to the review studio and can call only the approval queue and decision endpoints. Dashboard, task, team, and settings APIs require an Admin session independently of page navigation.

## n8n contract

All outbound workflow calls originate in server route handlers. The browser never receives `N8N_BASE_URL`, webhook paths, or `N8N_WEBHOOK_SECRET`. Outbound requests use `X-N8N-Auth-Token` and JSON.

- Task import: `POST {N8N_BASE_URL}{N8N_TASKS_WEBHOOK_PATH}` with `{ "tasks": [{ "Task_ID", "Topic_Title", "Faculty_Name", "Video_File_Path_Or_Drive_Link", "Publish_DateTime", "Additional_Notes" }] }`.
- Review decision: `POST {N8N_BASE_URL}{N8N_APPROVAL_WEBHOOK_PATH}` with `{ "taskId", "action": "approve" | "revise", "feedback", "revisionRound", "reviewedBy" }`.
- Task updates: have n8n call `POST /api/n8n/events` with the same `X-N8N-Auth-Token` header and `{ "taskId", "stage", "thumbnailUrl?", "youtubeStudioUrl?", "errorMessage?", "log?" }`.
- Dynamic settings: have n8n call `GET /api/n8n/settings` with the same header. The response includes Drive folder IDs, the active channel, and the approver email.

Configure the actual webhook paths in `.env`; the placeholders intentionally cannot be called. Test this contract against a non-production workflow before enabling publishing.

## UI/UX skill

The installed Copilot prompt and local search data live under `.github/prompts/ui-ux-pro-max/`. Generate further design-system recommendations with:

```powershell
python .github/prompts/ui-ux-pro-max/scripts/search.py "creator operations dashboard" --design-system -p "Creator Ops Studio"
```