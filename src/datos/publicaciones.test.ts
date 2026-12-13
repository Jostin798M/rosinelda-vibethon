import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { redDe } = await import("./publicaciones");

describe("enlaces de publicaciones", () => {
  it("acepta enlaces de publicaciones", () => {
    for (const u of [
      "https://www.instagram.com/p/DAbc123xyz/",
      "https://www.instagram.com/reel/DAbc123xyz/?igsh=abc",
      "https://www.instagram.com/rosinelda_ec/p/DAbc123xyz/",
      "https://www.facebook.com/rosineldaec/posts/pfbid02abc",
      "https://www.facebook.com/share/p/1AbCdEf/",
      "https://www.facebook.com/photo/?fbid=123&set=a.456",
      "https://www.facebook.com/permalink.php?story_fbid=1&id=2",
      "https://www.facebook.com/reel/123456",
      "https://fb.watch/abc123/",
      "https://www.tiktok.com/@rosinelda/video/7300000000000000000",
      "https://vm.tiktok.com/ZMabc/",
    ])
      expect(() => redDe(u), u).not.toThrow();
  });

  it("rechaza el enlace del perfil con un mensaje claro", () => {
    for (const u of [
      "https://www.instagram.com/rosinelda_ec/",
      "https://www.facebook.com/rosineldaec",
      "https://www.tiktok.com/@rosinelda",
    ])
      expect(() => redDe(u), u).toThrow(/enlace del perfil/);
  });
});
