import { NextRequest, NextResponse } from "next/server";
import { readData, writeData } from "@/lib/store";

export async function GET() {
  const data = await readData();
  return NextResponse.json(data.profile);
}

export async function PUT(request: NextRequest) {
  const profile = await request.json();
  const data = await readData();
  data.profile = { ...data.profile, ...profile };
  await writeData(data);
  return NextResponse.json(data.profile);
}
