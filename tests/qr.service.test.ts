import { generateQrDataUrl } from "../src/services/qr.service";

describe("qr.service — generateQrDataUrl", () => {
  it("returns a base64 PNG data URL", async () => {
    const dataUrl = await generateQrDataUrl("dc75b97e-e08d-4cc2-bb57-961e2c8ebad7");

    expect(typeof dataUrl).toBe("string");
    expect(dataUrl.startsWith("data:image/png;base64,")).toBe(true);
  });

  it("produces a different image for a different token", async () => {
    const a = await generateQrDataUrl("token-one");
    const b = await generateQrDataUrl("token-two");

    expect(a).not.toBe(b);
  });

  it("is deterministic — the same token always gives the same image", async () => {
    const first = await generateQrDataUrl("same-token");
    const second = await generateQrDataUrl("same-token");

    expect(first).toBe(second);
  });
});
