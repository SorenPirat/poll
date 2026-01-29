import { NextResponse } from "next/server";
import { getPoll, updatePoll, type PollState } from "@/app/lib/pollStore";

export async function GET() {
  return NextResponse.json(getPoll());
}

export async function PUT(request: Request) {
  const body = (await request.json()) as PollState;

  if (!body) {
    return NextResponse.json({ error: "Invalid poll payload" }, { status: 400 });
  }

  const normalized: PollState = {
    active: Boolean(body.active),
    title: body.title.trim(),
    description: body.description?.trim() ?? "",
    timed: Boolean(body.timed),
    endsAt: body.timed ? body.endsAt ?? null : null,
    options: Array.isArray(body.options)
      ? body.options.map((option, index) => ({
          id: option.id || String.fromCharCode(97 + index),
          label: option.label?.trim() ?? "",
          votes: Number.isFinite(option.votes) ? option.votes : 0,
        }))
      : [],
  };

  if (
    normalized.active &&
    (!normalized.title ||
      !Array.isArray(normalized.options) ||
      normalized.options.length < 2)
  ) {
    return NextResponse.json(
      { error: "Active poll requires title and at least two options" },
      { status: 400 }
    );
  }

  return NextResponse.json(updatePoll(normalized));
}
