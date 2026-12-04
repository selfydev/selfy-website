// Formspree endpoint shared by all site forms; submissions are
// distinguished by each form's hidden "form" field.
export const FORMSPREE_ENDPOINT = "https://formspree.io/f/xlgqjlaw";

export type FormStatus = "idle" | "submitting" | "success" | "error";

export async function submitForm(form: HTMLFormElement): Promise<boolean> {
  try {
    const res = await fetch(FORMSPREE_ENDPOINT, {
      method: "POST",
      headers: { Accept: "application/json" },
      body: new FormData(form),
    });
    return res.ok;
  } catch {
    return false;
  }
}

// Second Formspree form, used only by /templates/. It delivers to
// booking@selfy.photo, apart from the contact form above.
// Until Sam supplies the form ID, sends fail and clients get the email fallback.
export const TEMPLATES_FORMSPREE_FORM_ID = "REPLACE_ME";
export const TEMPLATES_FORMSPREE_ENDPOINT = `https://formspree.io/f/${TEMPLATES_FORMSPREE_FORM_ID}`;
