import { NextResponse } from "next/server";
import { runCrawlers } from "@/lib/crawler/manager";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const { crawlers: selectedCrawlers } = body;

    // Run crawlers with optional selection
    const result = await runCrawlers(undefined, selectedCrawlers);

    return NextResponse.json({
      message: "Crawling completed successfully",
      ...result,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
