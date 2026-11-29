import { NextResponse } from "next/server";
import { activeDriver, countProjects } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const driver = await activeDriver(true);
    const projects = await countProjects();
    return NextResponse.json({
      ok: true,
      driver,
      database: driver === "supabase",
      projects,
      checkedAt: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        driver: "unknown",
        database: false,
        message: err instanceof Error ? err.message : "unknown error",
      },
      { status: 503 },
    );
  }
}
