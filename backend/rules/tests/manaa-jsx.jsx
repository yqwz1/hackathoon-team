import DOMPurify from "dompurify";
export function Review({ review }) {
  return (
    <div>
      {/* ruleid: manaa.xss.react-dangerously-set-inner-html */}
      <p dangerouslySetInnerHTML={{ __html: review.body }} />
      {/* ok: manaa.xss.react-dangerously-set-inner-html */}
      <p dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(review.body) }} />
      {/* ok: manaa.xss.react-dangerously-set-inner-html */}
      <p>{review.body}</p>
    </div>
  );
}
