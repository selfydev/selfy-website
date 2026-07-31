#!/usr/bin/env python3
"""Generate Selfy email signatures — one template, three accounts.

Palette and type are taken from the live www.selfy.photo stylesheet, not from
the selfy-v3 app's design tokens (different project, different system).
"""
import html, pathlib

OUT = pathlib.Path(__file__).parent

# Rendered at #7a7a7a — the equal-contrast point between a white and a dark
# ground (4.29:1 / 4.18:1), so one asset survives both without a colour-scheme
# swap, which Gmail strips anyway.
LOGO = "https://www.selfy.photo/images/logo-email-grey.png"

# Helvetica Now Display is the site's display face; it isn't webfont-loadable in
# email, so the stack degrades to Helvetica Neue -> Helvetica -> Arial, which is
# the closest widely-installed neo-grotesque.
DISPLAY = "'Helvetica Now Display','Helvetica Neue',Helvetica,Arial,sans-serif"
SANS = "Inter,-apple-system,BlinkMacSystemFont,'Helvetica Neue',Helvetica,Arial,sans-serif"

INK, BODY, MUTED, FAINT, RULE = "#1d1d1d", "#525252", "#737373", "#a1a1a1", "#e5e5e5"

PHONE, TEL = "+44 203 488 2312", "+442034882312"

SOCIALS = [
    ("Instagram", "https://www.instagram.com/selfyco/"),
    ("TikTok", "https://www.tiktok.com/@selfyco"),
    ("Facebook", "https://www.facebook.com/selfyco/"),
    ("X", "https://www.twitter.com/selfyco/"),
]

ACCOUNTS = [
    {"file": "signature-hello", "label": "hello@selfy.photo — general",
     "name": "Selfy", "role": "General Enquiries", "email": "hello@selfy.photo"},
    {"file": "signature-booking", "label": "booking@selfy.photo — Craig West",
     "name": "Craig West", "role": "Customer Service Manager", "email": "booking@selfy.photo"},
    {"file": "signature-sam", "label": "Sam Santos — Founder",
     "name": "Sam Santos", "role": "Founder", "email": "sam@selfy.photo"},
]


def spacer(px):
    return f'<div style="height:{px}px;line-height:{px}px;font-size:0;">&nbsp;</div>'


def office(city, lines, pad_top=0):
    body = "<br>".join(lines)
    return (
        f'<div style="font-family:{SANS};font-size:9px;line-height:14px;font-weight:600;'
        f'letter-spacing:0.14em;text-transform:uppercase;color:{FAINT};'
        f'padding-top:{pad_top}px;">{city}</div>'
        f'<div style="font-family:{SANS};font-size:12px;line-height:18px;color:{MUTED};'
        f'padding-top:2px;">{body}</div>'
    )


def build(a):
    # Separators sit between RULE and MUTED: visible as punctuation, but never
    # competing with the link text itself.
    socials = f' <span style="color:#c4c4c4;">&middot;</span> '.join(
        f'<a href="{u}" style="color:{MUTED};text-decoration:none;">{n}</a>'
        for n, u in SOCIALS
    )
    return f'''<table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse:collapse;width:500px;max-width:100%;font-family:{SANS};color:{INK};">
<tr><td style="padding:0 0 12px 0;">
<img src="{LOGO}" width="104" height="40" alt="Selfy" style="display:block;border:0;outline:none;text-decoration:none;width:104px;height:40px;">
</td></tr>
<tr><td style="font-family:{DISPLAY};font-size:13px;line-height:18px;color:{FAINT};letter-spacing:-0.005em;padding:0 0 16px 0;">Moments, reinvented</td></tr>
<tr><td style="padding:0 0 16px 0;font-size:0;line-height:0;">
<table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse:collapse;width:100%;">
<tr><td width="36" style="width:36px;height:2px;line-height:2px;font-size:0;background-color:{INK};">&nbsp;</td>
<td style="height:2px;line-height:2px;font-size:0;background-color:{RULE};">&nbsp;</td></tr>
</table></td></tr>
<tr><td>
<table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse:collapse;width:100%;">
<tr>
<td valign="top" width="300" style="width:300px;padding:0 20px 0 0;">
<div style="font-family:{DISPLAY};font-size:19px;line-height:24px;font-weight:500;color:{INK};letter-spacing:-0.015em;">{html.escape(a["name"])}</div>
<div style="font-family:{SANS};font-size:10px;line-height:15px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:{MUTED};padding-top:4px;">{html.escape(a["role"])}</div>
{spacer(14)}
<div style="font-family:{SANS};font-size:13px;line-height:21px;color:{BODY};">
<a href="mailto:{a["email"]}" style="color:{INK};text-decoration:none;font-weight:500;">{a["email"]}</a><br>
<a href="tel:{TEL}" style="color:{BODY};text-decoration:none;">{PHONE}</a><br>
<a href="https://www.selfy.photo" style="color:{BODY};text-decoration:none;">selfy.photo</a>
</div>
{spacer(14)}
<div><a href="https://www.selfy.photo/contact" style="font-family:{SANS};font-size:12px;line-height:16px;font-weight:600;color:{INK};text-decoration:none;letter-spacing:0.01em;">Book your event &rarr;</a></div>
</td>
<td valign="top" width="180" style="width:180px;">
{office("London", ["20&#8211;22 Wenlock Road", "N1 7GU"])}
{office("Dubai", ["Business Bay"], pad_top=12)}
</td>
</tr></table></td></tr>
<tr><td style="padding:18px 0 0 0;font-size:0;line-height:0;">
<table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse:collapse;width:100%;">
<tr><td style="height:1px;line-height:1px;font-size:0;background-color:{RULE};">&nbsp;</td></tr>
</table></td></tr>
<tr><td style="padding:12px 0 0 0;font-family:{SANS};font-size:11px;line-height:16px;color:{MUTED};">{socials}</td></tr>
</table>'''


if __name__ == "__main__":
    for a in ACCOUNTS:
        (OUT / f'{a["file"]}.html').write_text(build(a) + "\n", encoding="utf-8")
    print("wrote", *[f'{a["file"]}.html' for a in ACCOUNTS])
