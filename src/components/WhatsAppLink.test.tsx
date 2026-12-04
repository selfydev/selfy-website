// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import WhatsAppLink from "./WhatsAppLink";

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe("WhatsAppLink", () => {
  it("builds the wa.me link with the default text", () => {
    vi.stubEnv("NEXT_PUBLIC_WHATSAPP_NUMBER", "447700900000");
    render(<WhatsAppLink />);
    const link = screen.getByRole("link");
    expect(link.getAttribute("href")).toBe(
      "https://wa.me/447700900000?text=Hi%20Selfy%2C%20",
    );
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it("encodes custom text", () => {
    vi.stubEnv("NEXT_PUBLIC_WHATSAPP_NUMBER", "447700900000");
    render(<WhatsAppLink text="Quote please" />);
    expect(screen.getByRole("link").getAttribute("href")).toContain(
      "text=Quote%20please",
    );
  });

  it("renders nothing when the number is unset", () => {
    vi.stubEnv("NEXT_PUBLIC_WHATSAPP_NUMBER", "");
    const { container } = render(<WhatsAppLink />);
    expect(container.innerHTML).toBe("");
  });
});
