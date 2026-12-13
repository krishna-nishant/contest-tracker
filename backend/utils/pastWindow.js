// How far back to keep past contests (fetched on every refresh)
const PAST_WINDOW_DAYS = 365;

const pastCutoff = () => Date.now() - PAST_WINDOW_DAYS * 24 * 60 * 60 * 1000;

module.exports = { PAST_WINDOW_DAYS, pastCutoff };
