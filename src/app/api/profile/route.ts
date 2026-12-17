import { NextRequest } from "next/server";
import { readData, writeData } from "@/lib/store";
import { getAuthenticatedClient, privateJson } from "@/lib/supabase/server";

export async function GET() {
  const auth = await getAuthenticatedClient();
  if ("response" in auth) return auth.response;
  const data = await readData(auth.supabase, auth.userId);
  return privateJson(data.profile);
}

export async function PUT(request: NextRequest) {
  const auth = await getAuthenticatedClient();
  if ("response" in auth) return auth.response;
  const profile = await request.json();
  const data = await readData(auth.supabase, auth.userId);
  data.profile = { ...data.profile, ...profile };
  await writeData(auth.supabase, auth.userId, data);
  return privateJson(data.profile);
}
