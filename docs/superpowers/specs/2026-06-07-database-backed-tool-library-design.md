# Database Backed Tool Library Design

## Goal

Make the platform tool library a real database-backed catalog. The UI should no longer depend on static demonstration tools. The former Workspace and Tools pages are the same product area, so the navigation should expose only one main tool library entry.

## Scope

- Remove the public `Workspace` navigation item and left-side workspace switcher decoration.
- Use `Tools / 工具库` as the default landing view.
- Load public categories from `GET /categories`.
- Load public tools from `GET /tools`.
- Render tool and category icons from API `icon` keys.
- Seed the database with the first real category and tool:
  - category: `video`
  - tool: `local-video-toolkit`
- Preserve hosted/local/hybrid rendering rules.
- Show a readable empty state when no tools are returned.

## Out Of Scope

- Public user publishing workflow.
- Full admin UI for runtime/distribution fields.
- Replacing the current admin login implementation.

## UI Behavior

- Sidebar starts with `工具库 / Tools`.
- The page title is `工具库 / Tool Library`.
- Category filters are populated from the database, plus an `All / 全部` filter.
- Tool cards show a configured icon, category, runtime badge, name, description, and launch action.
- Missing icon keys fall back to a default tool icon.
- Static fake tools such as Script Builder, Prompt Optimizer, Image Workflow, and Video Planner are removed from frontend source.

## Data Flow

1. `App` fetches `/categories` and `/tools` on mount.
2. API returns enabled public categories and tools from SQLite.
3. Frontend maps `categoryId` to category label and icon.
4. User filters by category or keyword.
5. Opening Local Video Toolkit renders local package instructions from `distributionConfig`.
