import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { PrikkerService, publicTokenFor, RETENTION_DAYS, type CreateInput } from "../src/service";
import { MemoryPrikkerStore } from "../src/store.memory";
import { hashToken } from "../src/tokens";

let now = new Date("2026-12-01T09:00:00Z");
let store: MemoryPrikkerStore;
let svc: PrikkerService;

const input = (over: Partial<CreateInput> = {}): CreateInput => ({
  title: "Overleg ODRL-NL",
  description: "Kwartaaloverleg",
  timeZone: "Europe/Amsterdam",
  durationMinutes: 60,
  organizerName: "Mark",
  organizerEmail: "Mark@Example.org",
  options: [{ start: "2026-12-08T13:00:00Z" }, { start: "2026-12-09T13:00:00Z" }, { start: "2026-12-07T09:00:00Z" }],
  ...over,
});

async function made(over: Partial<CreateInput> = {}, verified = true) {
  const r = await svc.create(input(over), verified ? { verifiedUser: "mark" } : {});
  assert.ok(r.ok, !r.ok ? r.error : "");
  return r;
}

const ids = async (publicToken: string) => {
  const v = await svc.view(publicToken);
  assert.ok(v.ok);
  return v.poll.options.map((o) => String(o.id));
};

beforeEach(() => {
  now = new Date("2026-12-01T09:00:00Z");
  store = new MemoryPrikkerStore();
  svc = new PrikkerService(store, () => now);
});

describe("create", () => {
  it("stores only hashes, sorts the moments and fills in the end from the duration", async () => {
    const r = await made();
    assert.equal(r.pending, false);
    assert.equal(r.publicToken, publicTokenFor(r.adminToken));
    assert.equal(await store.pollByPublicHash(r.publicToken), null, "the token itself is not a key");
    const poll = await store.pollByPublicHash(hashToken(r.publicToken));
    assert.equal(poll?.organizerEmail, "mark@example.org");
    const options = await store.optionsOf(poll!.id);
    assert.deepEqual(
      options.map((o) => [o.startsAt?.toISOString(), o.endsAt?.toISOString()]),
      [
        ["2026-12-07T09:00:00.000Z", "2026-12-07T10:00:00.000Z"],
        ["2026-12-08T13:00:00.000Z", "2026-12-08T14:00:00.000Z"],
        ["2026-12-09T13:00:00.000Z", "2026-12-09T14:00:00.000Z"],
      ]
    );
    assert.equal(poll!.deleteAfter.toISOString(), new Date(Date.parse("2026-12-09T14:00:00Z") + RETENTION_DAYS * 86_400_000).toISOString());
  });

  it("refuses mixing days and moments, the past, a bad zone and no address", async () => {
    for (const [over, expect] of [
      [{ options: [{ day: "2026-12-08" }, { start: "2026-12-09T13:00:00Z" }] }, /door elkaar/],
      [{ options: [{ start: "2026-11-30T13:00:00Z" }] }, /verleden/],
      [{ timeZone: "Mars/Olympus" }, /tijdzone/],
      [{ organizerEmail: "geen-adres" }, /e-mailadres/],
      [{ options: [] }, /minstens één/],
      [{ options: [{ day: "2026-02-30" }] }, /datum/],
    ] as const) {
      const r = await svc.create(input(over as Partial<CreateInput>));
      assert.equal(r.ok, false);
      assert.match((r as { error: string }).error, expect);
    }
  });

  it("whole days are dates, without a duration, deduplicated", async () => {
    const r = await made({ options: [{ day: "2026-12-10" }, { day: "2026-12-08" }, { day: "2026-12-10" }] });
    const v = await svc.view(r.publicToken);
    assert.ok(v.ok);
    assert.deepEqual(v.poll.options.map((o) => o.day), ["2026-12-08", "2026-12-10"]);
    assert.equal(v.poll.durationMinutes, null);
  });
});

describe("confirmation without a verified account", () => {
  it("is pending until the mailed management link is opened", async () => {
    const r = await made({}, false);
    assert.equal(r.pending, true);
    const before = await svc.view(r.publicToken);
    assert.equal(before.ok, false);
    assert.match((before as { error: string }).error, /nog niet bevestigd/);
    const m = await svc.manage(r.adminToken);
    assert.ok(m.ok);
    assert.equal(m.poll.confirmedNow, true);
    assert.equal((await svc.view(r.publicToken)).ok, true);
    const again = await svc.manage(r.adminToken);
    assert.ok(again.ok);
    assert.equal(again.poll.confirmedNow, false);
  });

  it("an unconfirmed poll is gone after two days", async () => {
    const r = await made({}, false);
    now = new Date(now.getTime() + 3 * 86_400_000);
    assert.equal(await svc.purge(), 1);
    assert.equal((await svc.manage(r.adminToken)).ok, false);
  });
});

describe("answering", () => {
  it("a participant answers, gets an edit token, and changes their answers with it", async () => {
    const r = await made();
    const [a, b] = await ids(r.publicToken);
    const first = await svc.respond(r.publicToken, { name: "Anne", answers: { [a!]: "yes", [b!]: "maybe" } });
    assert.ok(first.ok);
    assert.equal(first.isNew, true);
    const second = await svc.respond(r.publicToken, { name: "Anne B.", answers: { [a!]: "no" } }, first.editToken);
    assert.ok(second.ok);
    assert.equal(second.isNew, false);
    const v = await svc.view(r.publicToken, first.editToken);
    assert.ok(v.ok);
    assert.equal(v.poll.participantCount, 1);
    assert.deepEqual(v.poll.mine?.answers, { [a!]: "no" });
    assert.equal(v.poll.mine?.name, "Anne B.");
  });

  it("an edit token of another poll is a new participant, not a takeover", async () => {
    const one = await made();
    const two = await made();
    const [a] = await ids(one.publicToken);
    const [x] = await ids(two.publicToken);
    const mine = await svc.respond(one.publicToken, { name: "Anne", answers: { [a!]: "yes" } });
    assert.ok(mine.ok);
    const other = await svc.respond(two.publicToken, { name: "Bert", answers: { [x!]: "yes" } }, mine.editToken);
    assert.ok(other.ok);
    assert.equal(other.isNew, true);
  });

  it("yes/no polls refuse maybe; hidden answers stay hidden", async () => {
    const r = await made({ answerKind: "yes-no", showAnswers: false });
    const [a] = await ids(r.publicToken);
    const bad = await svc.respond(r.publicToken, { name: "Anne", answers: { [a!]: "maybe" } });
    assert.equal(bad.ok, false);
    assert.ok((await svc.respond(r.publicToken, { name: "Anne", answers: { [a!]: "yes" } })).ok);
    const v = await svc.view(r.publicToken);
    assert.ok(v.ok);
    assert.deepEqual(v.poll.participants, []);
    assert.equal(v.poll.options[0]!.counts, null);
    assert.equal(v.poll.participantCount, 1);
    const m = await svc.manage(r.adminToken);
    assert.ok(m.ok);
    assert.equal(m.poll.participants.length, 1, "the organiser sees them");
  });

  it("a full moment takes no more yes, but keeps the yes it has", async () => {
    const r = await made({ maxParticipants: 1 });
    const [a] = await ids(r.publicToken);
    const anne = await svc.respond(r.publicToken, { name: "Anne", answers: { [a!]: "yes" } });
    assert.ok(anne.ok);
    const bert = await svc.respond(r.publicToken, { name: "Bert", answers: { [a!]: "yes" } });
    assert.equal(bert.ok, false);
    assert.ok((await svc.respond(r.publicToken, { name: "Anne", note: "graag", answers: { [a!]: "yes" } }, anne.editToken)).ok);
  });

  it("requires an address when asked, and refuses answers after closing", async () => {
    const r = await made({ requireEmail: true, closesAt: "2026-12-03T00:00:00Z" });
    const [a] = await ids(r.publicToken);
    assert.equal((await svc.respond(r.publicToken, { name: "Anne", answers: { [a!]: "yes" } })).ok, false);
    assert.ok((await svc.respond(r.publicToken, { name: "Anne", email: "anne@example.org", answers: { [a!]: "yes" } })).ok);
    now = new Date("2026-12-04T00:00:00Z");
    const late = await svc.respond(r.publicToken, { name: "Bert", email: "b@example.org", answers: { [a!]: "yes" } });
    assert.equal(late.ok, false);
    assert.match((late as { error: string }).error, /gesloten/);
  });

  it("withdrawing removes the participant and their answers", async () => {
    const r = await made();
    const [a] = await ids(r.publicToken);
    const anne = await svc.respond(r.publicToken, { name: "Anne", answers: { [a!]: "yes" } });
    assert.ok(anne.ok);
    assert.ok((await svc.withdraw(r.publicToken, anne.editToken)).ok);
    const v = await svc.view(r.publicToken);
    assert.ok(v.ok);
    assert.equal(v.poll.participantCount, 0);
    assert.deepEqual(await store.answersOf(1), []);
  });
});

describe("managing", () => {
  it("ranks the moments, picks one (closing the poll) and removes for good", async () => {
    const r = await made();
    const [a, b, c] = await ids(r.publicToken);
    await svc.respond(r.publicToken, { name: "Anne", answers: { [a!]: "no", [b!]: "yes", [c!]: "maybe" } });
    await svc.respond(r.publicToken, { name: "Bert", email: "bert@example.org", answers: { [a!]: "maybe", [b!]: "yes", [c!]: "yes" } });
    const m = await svc.manage(r.adminToken);
    assert.ok(m.ok);
    assert.deepEqual(m.poll.ranking.map(String), [b, c, a]);
    assert.deepEqual(m.poll.best.map(String), [b]);
    assert.equal(m.poll.withEmail, 1);
    assert.equal(m.poll.publicToken, r.publicToken);

    assert.equal((await svc.choose(r.adminToken, 999_999)).ok, false);
    assert.ok((await svc.choose(r.adminToken, Number(b))).ok);
    const v = await svc.view(r.publicToken);
    assert.ok(v.ok);
    assert.equal(v.poll.open, false);
    assert.equal(String(v.poll.chosenOptionId), b);

    assert.ok((await svc.setOpen(r.adminToken, true)).ok);
    assert.equal(((await svc.view(r.publicToken)) as { poll: { open: boolean } }).poll.open, true);

    assert.ok((await svc.remove(r.adminToken)).ok);
    assert.equal((await svc.view(r.publicToken)).ok, false);
    assert.deepEqual(await store.participantsOf(1), []);
  });

  it("a participant token does not manage, and garbage is not looked up", async () => {
    const r = await made();
    assert.equal((await svc.manage(r.publicToken)).ok, false);
    assert.equal((await svc.manage("x")).ok, false);
    assert.equal((await svc.view({ evil: true })).ok, false);
  });

  it("past its retention, a poll is gone even before the purge", async () => {
    const r = await made();
    now = new Date(Date.parse("2026-12-09T14:00:00Z") + (RETENTION_DAYS + 1) * 86_400_000);
    assert.equal((await svc.view(r.publicToken)).ok, false);
    assert.equal(await svc.purge(), 1);
  });
});

describe("edit", () => {
  it("changes the text and the closing date, and adds moments in time order without touching the answers", async () => {
    const r = await made();
    const [a] = await ids(r.publicToken);
    assert.ok((await svc.respond(r.publicToken, { name: "Anne", answers: { [a!]: "yes" } })).ok);
    const e = await svc.edit(r.adminToken, {
      title: "Overleg ODRL-NL (verplaatst)",
      location: "Utrecht",
      closesAt: "2026-12-05T22:59:00Z",
      addOptions: [{ start: "2026-12-08T09:00:00Z" }, { start: "2026-12-08T13:00:00Z" }, { start: "2026-12-12T09:00:00Z" }],
    });
    assert.deepEqual(e, { ok: true, added: 2 }, "the one that was there is not added twice");
    const m = await svc.manage(r.adminToken);
    assert.ok(m.ok);
    assert.equal(m.poll.title, "Overleg ODRL-NL (verplaatst)");
    assert.equal(m.poll.location, "Utrecht");
    assert.equal(m.poll.description, "Kwartaaloverleg", "what was not sent stays");
    assert.deepEqual(
      m.poll.options.map((o) => o.startsAt),
      ["2026-12-07T09:00:00.000Z", "2026-12-08T09:00:00.000Z", "2026-12-08T13:00:00.000Z", "2026-12-09T13:00:00.000Z", "2026-12-12T09:00:00.000Z"]
    );
    assert.equal(m.poll.options[1]!.endsAt, "2026-12-08T10:00:00.000Z", "the poll's duration");
    assert.deepEqual(m.poll.participants[0]!.answers, { [a!]: "yes" });
    assert.equal(m.poll.deleteAfter, new Date(Date.parse("2026-12-12T10:00:00Z") + RETENTION_DAYS * 86_400_000).toISOString());
    assert.ok((await svc.edit(r.adminToken, { closesAt: null })).ok);
    const again = await svc.manage(r.adminToken);
    assert.ok(again.ok && again.poll.closesAt === null);
  });

  it("refuses the wrong kind of moment, the past, a wrong link and adding after a moment was chosen", async () => {
    const r = await made();
    assert.equal((await svc.edit(r.adminToken, { addOptions: [{ day: "2026-12-10" }] })).ok, false);
    assert.equal((await svc.edit(r.adminToken, { addOptions: [{ start: "2026-11-01T09:00:00Z" }] })).ok, false);
    assert.equal((await svc.edit(r.adminToken, { title: "x" })).ok, false);
    assert.equal((await svc.edit(r.publicToken, { title: "Gekaapt" })).ok, false, "the participant link is not the management link");
    const [a] = await ids(r.publicToken);
    assert.ok((await svc.choose(r.adminToken, Number(a))).ok);
    assert.equal((await svc.edit(r.adminToken, { addOptions: [{ start: "2026-12-12T09:00:00Z" }] })).ok, false);
    assert.ok((await svc.edit(r.adminToken, { description: "Nieuw" })).ok, "text can still change");
    const pending = await made({}, false);
    assert.equal((await svc.edit(pending.adminToken, { title: "Nog niet bevestigd" })).ok, false);
  });
});

describe("uitnodiging en herinnering (fase 2)", () => {
  it("invites who left an address for the chosen moment, counts up on a change, and cancels with the same thread", async () => {
    const r = await made();
    const [a, b] = await ids(r.publicToken);
    assert.ok((await svc.respond(r.publicToken, { name: "Anne", email: "Anne@Example.org", answers: { [a!]: "yes" } })).ok);
    assert.ok((await svc.respond(r.publicToken, { name: "Bert", answers: { [a!]: "yes" } })).ok);
    assert.equal((await svc.beginInvite(r.adminToken)).ok, false, "nothing chosen yet");
    assert.equal((await svc.beginCancel(r.adminToken)).ok, false, "nothing sent yet");
    assert.ok((await svc.choose(r.adminToken, Number(a))).ok);
    const first = await svc.beginInvite(r.adminToken);
    assert.ok(first.ok);
    assert.equal(first.invite.sequence, 0);
    assert.deepEqual(first.invite.recipients, [{ name: "Anne", email: "anne@example.org" }]);
    assert.equal(first.invite.moment.startsAt?.toISOString(), "2026-12-07T09:00:00.000Z");
    assert.equal(first.invite.moment.endsAt?.toISOString(), "2026-12-07T10:00:00.000Z");
    assert.deepEqual(first.invite.organizer, { name: "Mark", email: "mark@example.org" });
    let m = await svc.manage(r.adminToken);
    assert.ok(m.ok && m.poll.invited?.optionId === Number(a));

    assert.ok((await svc.choose(r.adminToken, Number(b))).ok);
    const second = await svc.beginInvite(r.adminToken);
    assert.ok(second.ok);
    assert.equal(second.invite.sequence, 1);
    assert.equal(second.invite.uidSeed, first.invite.uidSeed, "the same appointment, moved");
    assert.equal(second.invite.moment.startsAt?.toISOString(), "2026-12-08T13:00:00.000Z");

    assert.ok((await svc.choose(r.adminToken, null)).ok);
    const cancel = await svc.beginCancel(r.adminToken);
    assert.ok(cancel.ok);
    assert.equal(cancel.invite.sequence, 2);
    assert.equal(cancel.invite.moment.startsAt?.toISOString(), "2026-12-08T13:00:00.000Z", "the moment that was out");
    m = await svc.manage(r.adminToken);
    assert.ok(m.ok && m.poll.invited === null);
    assert.equal((await svc.beginInvite(r.publicToken)).ok, false);
  });

  it("reminds the organiser once, a day before an open poll closes", async () => {
    const soon = await made({ title: "Sluit morgen", closesAt: "2026-12-02T08:00:00Z" });
    await made({ title: "Sluit later", closesAt: "2026-12-05T08:00:00Z" });
    await made({ title: "Zonder sluitdatum" });
    const closed = await made({ title: "Al gesloten", closesAt: "2026-12-02T08:00:00Z" });
    assert.ok((await svc.setOpen(closed.adminToken, false)).ok);
    const [a] = await ids(soon.publicToken);
    assert.ok((await svc.respond(soon.publicToken, { name: "Anne", answers: { [a!]: "yes" } })).ok);
    const due = await svc.dueReminders();
    assert.deepEqual(due.map((d) => [d.title, d.organizerEmail, d.participantCount]), [["Sluit morgen", "mark@example.org", 1]]);
    assert.deepEqual(await svc.dueReminders(), [], "only once");
    now = new Date("2026-12-04T09:00:00Z");
    assert.deepEqual((await svc.dueReminders()).map((d) => d.title), ["Sluit later"]);
  });
});
