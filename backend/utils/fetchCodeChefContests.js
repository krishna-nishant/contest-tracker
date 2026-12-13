const axios = require("axios");
const { pastCutoff } = require("./pastWindow");

const toContest = (contest, past) => ({
    title: contest.contest_name,
    platform: "CodeChef",
    start_time: new Date(contest.contest_start_date_iso),
    duration: Number(contest.contest_duration), // CodeChef already reports minutes
    url: `https://www.codechef.com/${contest.contest_code}`,
    past,
});

// The "all" endpoint only returns the last 20 past contests, so page through
// the past endpoint (20 per page) until we reach the cutoff
const fetchPastCodeChefContests = async () => {
    const cutoff = pastCutoff();
    const past = [];
    for (let offset = 0; offset < 1000; offset += 20) {
        const { data } = await axios.get("https://www.codechef.com/api/list/contests/past", {
            params: { sort_by: "START", sorting_order: "desc", offset, mode: "all" },
        });
        const page = data.contests || [];
        const inWindow = page.filter((c) => new Date(c.contest_start_date_iso).getTime() >= cutoff);
        past.push(...inWindow.map((c) => toContest(c, true)));
        if (page.length < 20 || inWindow.length < page.length) break;
    }
    return past;
};

const fetchCodeChefContests = async () => {
    try {
        console.log("🔍 Fetching CodeChef contests...");

        const url = "https://www.codechef.com/api/list/contests/all";
        const response = await axios.get(url);

        // Running contests (present_contests) stay listed with the upcoming ones
        const upcoming = [...(response.data.present_contests || []), ...(response.data.future_contests || [])]
            .map((contest) => toContest(contest, false));

        let past;
        try {
            past = await fetchPastCodeChefContests();
        } catch (error) {
            console.error("⚠️ CodeChef past pagination failed, using last 20:", error.message);
            past = response.data.past_contests.map((contest) => toContest(contest, true));
        }

        const allContests = [...upcoming, ...past];

        console.log(`✅ CodeChef: ${upcoming.length} upcoming, ${past.length} past`);
        return allContests;
    } catch (error) {
        console.error("❌ Error fetching CodeChef contests:", error.message);
        return [];
    }
};

module.exports = fetchCodeChefContests;
