// MANA'A CONTROLLED DEMO FIXTURE — fictional "Nakhla Market" shop. Synthetic data, fake credentials.
// Contains the CORRECTED versions of the demo patterns. Not operational; never deploy.
import React from "react";

export default function ProductReview({ review }) {
  return (
    <article className="review">
      <h4>{review.author}</h4>
      <p>{review.body}</p>
    </article>
  );
}
