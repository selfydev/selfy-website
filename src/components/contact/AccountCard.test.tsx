// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import AccountCard from "./AccountCard";

afterEach(cleanup);

describe("AccountCard", () => {
  it("points to sign-up and log in on the platform", () => {
    render(<AccountCard />);
    expect(screen.getByRole("heading", { name: "Book or see your details" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Create an account" }).getAttribute("href")).toBe(
      "https://app.selfy.photo/sign-up",
    );
    expect(screen.getByRole("link", { name: "Log in" }).getAttribute("href")).toBe("https://app.selfy.photo/sign-in");
  });
});
