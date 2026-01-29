import "server-only";

export type PollOption = {
  id: string;
  label: string;
  votes: number;
};

export type PollState = {
  active: boolean;
  title: string;
  description: string;
  timed: boolean;
  endsAt: string | null;
  options: PollOption[];
};

const initialPoll: PollState = {
  active: true,
  title: "Hvilket emne skal vi have i næste uge?",
  description: "Vælg det emne som klassen skal arbejde med.",
  timed: false,
  endsAt: null,
  options: [
    { id: "a", label: "Klimavenlig hverdag", votes: 18 },
    { id: "b", label: "AI i skolen", votes: 24 },
    { id: "c", label: "Historiske mysterier", votes: 12 },
    { id: "d", label: "Entreprenørskab", votes: 9 },
  ],
};

let pollState: PollState | null = null;
const listeners = new Set<(poll: PollState) => void>();
const votedIds = new Set<string>();

const clone = <T,>(value: T) => structuredClone(value);

export function getPoll() {
  if (!pollState) {
    return {
      active: false,
      title: "",
      description: "",
      timed: false,
      endsAt: null,
      options: [],
    };
  }
  return clone(pollState);
}

export function updatePoll(next: PollState) {
  pollState = clone(next);
  listeners.forEach((listener) => listener(getPoll()));
  return getPoll();
}

export function vote(optionId: string) {
  if (!pollState || !pollState.active) {
    throw new Error("Poll inactive");
  }
  const next = clone(pollState);
  const option = next.options.find((item) => item.id === optionId);
  if (!option) {
    throw new Error("Invalid option");
  }
  option.votes += 1;
  pollState = next;
  listeners.forEach((listener) => listener(getPoll()));
  return getPoll();
}

export function resetVotes() {
  const next = clone(pollState ?? initialPoll);
  next.options = next.options.map((option) => ({
    ...option,
    votes: 0,
  }));
  pollState = next;
  votedIds.clear();
  listeners.forEach((listener) => listener(getPoll()));
  return getPoll();
}

export function subscribe(listener: (poll: PollState) => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function hasVoted(voterId: string) {
  return votedIds.has(voterId);
}

export function markVoted(voterId: string) {
  votedIds.add(voterId);
}
