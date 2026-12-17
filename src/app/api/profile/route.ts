import { NextRequest } from "next/server";
import { isProfilePatch, readJsonBody } from "@/lib/api-validation";
import { readWorkspaceForMutation, commitWorkspace, versionedJson } from "@/lib/workspace-version";
import { getAuthenticatedClient, privateJson } from "@/lib/supabase/server";
import { readData } from "@/lib/store";

export async function GET() {
  const auth = await getAuthenticatedClient();
  if ("response" in auth) return auth.response;
  const data = await readData(auth.supabase, auth.userId);
  return privateJson(data.profile);
}

export async function PUT(request: NextRequest) {
  const auth = await getAuthenticatedClient();
  if ("response" in auth) return auth.response;
  const parsed = await readJsonBody(request, isProfilePatch, "profile");
  if (!parsed.ok) return privateJson({ error: parsed.error }, { status: parsed.status });
  const versioned = await readWorkspaceForMutation(request, auth.supabase, auth.userId);
  if (!versioned.ok) return versioned.response;

  const { links, ...profileFields } = parsed.value;
  versioned.workspace.data.profile = {
    ...versioned.workspace.data.profile,
    ...profileFields,
    links: { ...versioned.workspace.data.profile.links, ...links },
  };
  const saved = await commitWorkspace(auth.supabase, auth.userId, versioned.workspace);
  if (!saved.ok) return saved.response;
  return versionedJson(versioned.workspace.data.profile, saved.revision);
}
