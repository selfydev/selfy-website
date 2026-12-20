/** Shown when the platform can't be reached. The link opens an email with the details filled in. */
export default function SendFailed({ mailto }: { mailto: string }) {
  return (
    <span role="alert" className="text-[#C62828]">
      Couldn&apos;t send, please email{" "}
      <a href={mailto} className="font-medium underline underline-offset-4">booking@selfy.photo</a>.
    </span>
  );
}
