export function done(req: any, res: any) {
  const target = req.query.redirect_uri;
  res.redirect(target); // EXPECT manaa.open-redirect.request-input
}
