const axios = require("axios");
const { pastCutoff } = require("./pastWindow");

const fetchCodeforcesContests = async () => {
    try {
        console.log("🔍 Fetching Codeforces contests...");

        const url = "https://codeforces.com/api/contest.list";
        const response = await axios.get(url);


        const upcoming = response.data.result
            // Not finished yet: BEFORE, CODING, or system testing
            .filter(contest => contest.phase !== "FINISHED")
            .map(contest => ({
                title: contest.name,
                platform: "Codeforces",
                start_time: new Date(contest.startTimeSeconds * 1000),
                duration: contest.durationSeconds / 60,
                url: `https://codeforces.com/contest/${contest.id}`,
                past: false,
            }));

        const past = response.data.result
            .filter(contest => contest.phase === "FINISHED" && contest.startTimeSeconds * 1000 >= pastCutoff())
            .map(contest => ({
                title: contest.name,
                platform: "Codeforces",
                start_time: new Date(contest.startTimeSeconds * 1000),
                duration: contest.durationSeconds / 60,
                url: `https://codeforces.com/contest/${contest.id}`,
                past: true,
            }));

        const allContests = [...upcoming, ...past];

        console.log(`✅ Codeforces: ${upcoming.length} upcoming, ${past.length} past`);
        return allContests;
    } catch (error) {
        console.error("❌ Error fetching Codeforces contests:", error.message);
        return [];
    }
};

module.exports = fetchCodeforcesContests;
