import DOMPurify from "dompurify";
export function Comment({ c }) {
  return <section dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(c.html) }} />;
}
export function Plain({ c }) { return <p>{c.text}</p>; }
