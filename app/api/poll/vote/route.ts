import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { hasVoted, markVoted, vote } from "@/app/lib/pollStore";

export async function POST(request: Request) {
  const body = (await request.json()) as { optionId?: string };
  if (!body?.optionId) {
    return NextResponse.json({ error: "Missing optionId" }, { status: 400 });
  }

  try {
    const cookieStore = await cookies();
    let voterId = cookieStore.get("poll-voter-id")?.value;
    if (!voterId) {
      voterId = crypto.randomUUID();
    }

    if (hasVoted(voterId)) {
      return NextResponse.json({ error: "Already voted" }, { status: 409 });
    }

    const data = vote(body.optionId);
    markVoted(voterId);

    const response = NextResponse.json(data);
    response.cookies.set("poll-voter-id", voterId, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return response;
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 400 }
    );
  }
}
