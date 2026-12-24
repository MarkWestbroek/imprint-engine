import Link from "next/link";

/**
 * An address without a page, inside the site's own header and footer. Without
 * this file Next shows its bare page: the site has no single root layout
 * (components/root.tsx). A not-found page does not know its address, so the
 * text is in the base language.
 */
export default function NotFound() {
  return (
    <>
      <h1>This page does not exist</h1>
      <p>The address may have changed, or the link is not complete.</p>
      <p>
        <Link href="/">To the tour</Link>
      </p>
    </>
  );
}
