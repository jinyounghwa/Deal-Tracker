import { NextResponse } from "next/server";
import { getDealRepository } from "@/lib/db";
import { MoreThan } from "typeorm";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const source = searchParams.get("source");
  const search = searchParams.get("search");

  try {
    const dealRepo = await getDealRepository();

    // Get all active deals that haven't expired
    const allDeals = await dealRepo.find({
      where: {
        isActive: true,
        expiresAt: MoreThan(new Date()),
        ...(source && source !== "All" && { source }),
      },
      order: {
        expiresAt: "ASC",
      },
    });

    // Filter by search term on application side (case-insensitive, multi-field search)
    let filteredDeals = allDeals;
    if (search && search.trim()) {
      const lowerSearch = search.toLowerCase();
      filteredDeals = allDeals.filter((deal) => {
        // Search across ALL fields: title, source, price, discount rate, URL, image
        const searchFields = [
          deal.title.toLowerCase(),
          deal.source.toLowerCase(),
          deal.finalPrice.toString(),
          deal.discountRate?.toString() || "",
          deal.targetUrl.toLowerCase(),
          deal.imageUrl?.toLowerCase() || "",
        ];
        return searchFields.some((field) => field.includes(lowerSearch));
      });
    }

    return NextResponse.json(filteredDeals);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
