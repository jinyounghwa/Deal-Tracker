import { NextResponse } from "next/server";
import { getDealRepository } from "@/lib/db";
import { MoreThan } from "typeorm";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const source = searchParams.get("source");
  
  try {
    const dealRepo = await getDealRepository();
    
    const query: any = {
      where: {
        isActive: true,
        expiresAt: MoreThan(new Date()),
      },
      order: {
        expiresAt: "ASC",
      },
    };

    if (source) {
      query.where.source = source;
    }

    const deals = await dealRepo.find(query);
    return NextResponse.json(deals);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
