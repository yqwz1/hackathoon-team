// MANA'A CONTROLLED DEMO FIXTURE — fictional "Nakhla Market" shop. Synthetic data, fake credentials.
// Contains deliberately insecure patterns for demonstration. Not operational; never deploy.
import React from "react";

export default function ProductReview({ review }) {
  return (
    <article className="review">
      <h4>{review.author}</h4>
      <div dangerouslySetInnerHTML={{ __html: review.body }} />
    </article>
  );
}
