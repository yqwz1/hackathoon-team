export default function handler(req, res) {
  const dest = req.query.next;
  res.redirect(dest); // EXPECT manaa.open-redirect.request-input
}
