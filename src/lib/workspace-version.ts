import { privateJson } from "@/lib/supabase/server";
import {
  readWorkspace,
  WorkspaceConflictError,
  writeWorkspace,
  type Workspace,
} from "@/lib/store";
import type { SupabaseClient } from "@supabase/supabase-js";

type VersionedResult =
  | { ok: true; workspace: Workspace }
  | { ok: false; response: Response };

type CommitResult =
  | { ok: true; revision: string }
  | { ok: false; response: Response };

export const WORKSPACE_CONFLICT_MESSAGE =
  "Your workspace changed in another request. Reload it before saving again.";

function etag(revision: string | null) {
  return `"${revision ?? "0"}"`;
}

export function versionedJson(body: unknown, revision: string | null, init?: ResponseInit) {
  const headers = new Headers(init?.headers);
  headers.set("ETag", etag(revision));
  return privateJson(body, { ...init, headers });
}

export async function readWorkspaceForMutation(
  request: Request,
  supabase: SupabaseClient,
  userId: string
): Promise<VersionedResult> {
  const header = request.headers.get("if-match");
  if (!header) {
    return {
      ok: false,
      response: privateJson({ error: "Reload your workspace before saving." }, { status: 428 }),
    };
  }
  const match = /^"([^"]+)"$/.exec(header);
  if (!match) {
    return {
      ok: false,
      response: privateJson({ error: "Invalid workspace version." }, { status: 400 }),
    };
  }
  const expectedRevision = match[1] === "0" ? null : match[1];
  const workspace = await readWorkspace(supabase, userId);
  if (workspace.revision !== expectedRevision) {
    return {
      ok: false,
      response: privateJson({ error: WORKSPACE_CONFLICT_MESSAGE }, { status: 409 }),
    };
  }
  return { ok: true, workspace };
}

export async function commitWorkspace(
  supabase: SupabaseClient,
  userId: string,
  workspace: Workspace
): Promise<CommitResult> {
  try {
    const revision = await writeWorkspace(supabase, userId, workspace.data, workspace.revision);
    return { ok: true, revision };
  } catch (error) {
    if (error instanceof WorkspaceConflictError) {
      return {
        ok: false,
        response: privateJson({ error: WORKSPACE_CONFLICT_MESSAGE }, { status: 409 }),
      };
    }
    throw error;
  }
}
