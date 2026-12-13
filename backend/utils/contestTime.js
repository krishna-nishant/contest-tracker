// A contest counts as past once it has ended (start + duration), so running
// contests stay under "Upcoming" and finished ones move to "Past" right away,
// instead of waiting for the stored `past` flag to be refreshed.
const endTime = (contest) =>
    new Date(contest.start_time).getTime() + (Number(contest.duration) || 0) * 60 * 1000;

const isPast = (contest, now = Date.now()) => endTime(contest) < now;

// MongoDB $expr equivalent of isPast
const pastExpr = (now = new Date()) => ({
    $lt: [{ $add: ["$start_time", { $multiply: [{ $ifNull: ["$duration", 0] }, 60 * 1000] }] }, now],
});

module.exports = { endTime, isPast, pastExpr };
