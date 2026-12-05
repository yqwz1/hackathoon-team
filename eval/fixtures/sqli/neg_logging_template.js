function logQuery(logger, ms) {
  logger.info(`query finished in ${ms} ms`);
}
module.exports = logQuery;
