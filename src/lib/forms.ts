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

// Second Formspree form, used only by /templates/, so template emails can't use up
// the contact form's monthly allowance. It delivers to hello@selfy.photo (the free
// plan allows two linked addresses). If a send fails, clients get a mailto to booking@.
export const TEMPLATES_FORMSPREE_FORM_ID = "mjyrbawn";
export const TEMPLATES_FORMSPREE_ENDPOINT = `https://formspree.io/f/${TEMPLATES_FORMSPREE_FORM_ID}`;
