import { NextResponse } from "next/server";
import { resetVotes } from "@/app/lib/pollStore";

export async function POST() {
  return NextResponse.json(resetVotes());
}
