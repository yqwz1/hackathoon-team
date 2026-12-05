import DOMPurify from "dompurify";
export const Safe = ({ html }: { html: string }) => <aside dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(html) }} />;
export const Plain = ({ text }: { text: string }) => <aside>{text}</aside>;
