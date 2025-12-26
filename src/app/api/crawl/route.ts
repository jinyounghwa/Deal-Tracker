import { NextResponse } from "next/server";
import { runCrawlers } from "@/lib/crawler/manager";

export async function POST() {
  try {
    // In a real app, you'd want to protect this route
    await runCrawlers();
    return NextResponse.json({ message: "Crawling completed successfully" });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
