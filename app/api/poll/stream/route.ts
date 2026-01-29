import { getPoll, subscribe } from "@/app/lib/pollStore";

const encoder = new TextEncoder();

export async function GET() {
  let cleanup: (() => void) | null = null;

  const stream = new ReadableStream({
    start(controller) {
      const send = (poll: ReturnType<typeof getPoll>) => {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(poll)}\n\n`)
        );
      };

      send(getPoll());
      cleanup = subscribe(send);
    },
    cancel() {
      cleanup?.();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
