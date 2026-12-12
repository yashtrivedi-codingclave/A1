import { beforeEach, describe, expect, it, vi } from "vitest";

const prismaMock = vi.hoisted(() => ({
  subscriber: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
  lead: { create: vi.fn() },
}));
const rateLimitMock = vi.hoisted(() => vi.fn());

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));
vi.mock("@/lib/rate-limit", () => ({ rateLimit: rateLimitMock, getClientIp: () => "1.2.3.4" }));
vi.mock("@/lib/email", () => ({
  getResend: vi.fn(),
  FROM_EMAIL: "from@test.dev",
  NOTIFY_EMAIL: "",
  contactEmailHtml: vi.fn(),
  hasResendConfig: () => false,
}));
const pushMock = vi.hoisted(() => vi.fn());
vi.mock("@/lib/push", () => ({ sendPushToAll: pushMock }));

import { POST as newsletter } from "@/app/api/newsletter/route";
import { POST as contact } from "@/app/api/contact/route";

const json = (url: string, body: unknown) =>
  new Request(`http://localhost${url}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

beforeEach(() => {
  rateLimitMock.mockResolvedValue(true);
  pushMock.mockResolvedValue(undefined);
  prismaMock.subscriber.findUnique.mockResolvedValue(null);
});

describe("POST /api/newsletter", () => {
  it("saves a new subscriber (email lower-cased) when consent is given", async () => {
    const response = await newsletter(json("/api/newsletter", { email: "  Buyer@Example.COM ", consent: true }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(prismaMock.subscriber.create).toHaveBeenCalledWith({ data: { email: "buyer@example.com", consent: true, source: "website" } });
  });

  it("refuses to save without the consent checkbox", async () => {
    const response = await newsletter(json("/api/newsletter", { email: "a@b.com", consent: false }));
    expect(response.status).toBe(422);
    expect(prismaMock.subscriber.create).not.toHaveBeenCalled();
  });

  it.each([{}, { email: "nope", consent: true }, { consent: true }])("rejects invalid body %j", async (body) => {
    expect((await newsletter(json("/api/newsletter", body))).status).toBe(422);
  });

  it("rejects non-JSON bodies", async () => {
    const response = await newsletter(new Request("http://localhost/api/newsletter", { method: "POST", body: "oops" }));
    expect(response.status).toBe(422);
  });

  it("does not duplicate an active subscriber", async () => {
    prismaMock.subscriber.findUnique.mockResolvedValue({ email: "a@b.com", unsubscribedAt: null });
    const response = await newsletter(json("/api/newsletter", { email: "a@b.com", consent: true }));
    expect(await response.json()).toEqual({ ok: true, alreadySubscribed: true });
    expect(prismaMock.subscriber.create).not.toHaveBeenCalled();
    expect(prismaMock.subscriber.update).not.toHaveBeenCalled();
  });

  it("re-subscribes someone who had unsubscribed", async () => {
    prismaMock.subscriber.findUnique.mockResolvedValue({ email: "a@b.com", unsubscribedAt: new Date(), source: "footer" });
    const response = await newsletter(json("/api/newsletter", { email: "a@b.com", consent: true }));
    expect(response.status).toBe(200);
    expect(prismaMock.subscriber.update).toHaveBeenCalledWith({
      where: { email: "a@b.com" },
      data: { unsubscribedAt: null, consent: true, source: "footer" },
    });
  });

  it("is rate limited per IP", async () => {
    rateLimitMock.mockResolvedValue(false);
    const response = await newsletter(json("/api/newsletter", { email: "a@b.com", consent: true }));
    expect(response.status).toBe(429);
    expect(rateLimitMock).toHaveBeenCalledWith("newsletter:1.2.3.4", 5, 3_600_000);
    expect(prismaMock.subscriber.create).not.toHaveBeenCalled();
  });
});

describe("POST /api/contact (consent)", () => {
  const message = { name: "Sam Buyer", email: "sam@example.com", subject: "Hours", message: "What time do you open on Sunday?" };

  it("requires the consent checkbox", async () => {
    expect((await contact(json("/api/contact", message))).status).toBe(422);
    expect((await contact(json("/api/contact", { ...message, consent: false }))).status).toBe(422);
    expect(prismaMock.lead.create).not.toHaveBeenCalled();
  });

  it("creates a lead when consent is given", async () => {
    const response = await contact(json("/api/contact", { ...message, consent: true }));
    expect(response.status).toBe(200);
    expect(prismaMock.lead.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ type: "CONTACT", email: "sam@example.com", message: "[Hours] What time do you open on Sunday?" }),
    });
  });
});
