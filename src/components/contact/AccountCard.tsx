import type { CSSProperties } from "react";
import { SIGN_IN_URL, SIGN_UP_URL } from "@/lib/platform-links";

const FONT = "var(--font-helvetica-now)";

/** Points visitors to an account, where they book, see prices and track their event. */
const AccountCard = ({ style }: { style?: CSSProperties }) => (
  <div className="reveal-item flex flex-col rounded-2xl bg-white p-8 lg:p-10" style={style}>
    <h2 style={{ fontFamily: FONT, fontSize: "28px", fontWeight: 500, color: "#1D1D1D" }}>Book or see your details</h2>
    <p className="mt-2" style={{ fontFamily: FONT, fontSize: "15px", color: "#6E6E6E", lineHeight: 1.6 }}>
      Create an account to book, see prices and track your event.
    </p>
    <div className="mt-auto flex flex-col gap-3 pt-8 sm:flex-row">
      <a
        href={SIGN_UP_URL}
        className="press-scale inline-flex min-h-[48px] items-center justify-center rounded-full bg-[#1D1D1D] px-8 text-white transition-opacity hover:opacity-90"
        style={{ fontFamily: FONT, fontSize: "15px", fontWeight: 500 }}
      >
        Create an account
      </a>
      <a
        href={SIGN_IN_URL}
        className="press-scale inline-flex min-h-[48px] items-center justify-center rounded-full border border-black/10 px-8 text-[#1D1D1D] transition-colors hover:bg-[#F5F5F5]"
        style={{ fontFamily: FONT, fontSize: "15px", fontWeight: 500 }}
      >
        Log in
      </a>
    </div>
  </div>
);

export default AccountCard;
