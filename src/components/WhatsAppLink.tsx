import type { CSSProperties } from "react";

type WhatsAppLinkProps = {
  text?: string;
  label?: string;
  className?: string;
  style?: CSSProperties;
};

const DEFAULT_TEXT = "Hi Selfy, ";

const WhatsAppLink = ({
  text,
  label = "Chat on WhatsApp",
  className,
  style,
}: WhatsAppLinkProps) => {
  const number = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(/\D/g, "");
  if (!number) return null;

  const href = `https://wa.me/${number}?text=${encodeURIComponent(text ?? DEFAULT_TEXT)}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      style={style}
    >
      {label}
    </a>
  );
};

export default WhatsAppLink;
