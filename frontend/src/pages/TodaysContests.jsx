import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Calendar } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { toggleBookmark, fetchTodaysContests } from "../services/api";
import ContestCard from "../components/ContestCard";

function TodaysContests() {
  const [contests, setContests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadTodaysContests = async () => {
      try {
        const data = await fetchTodaysContests();
        setContests(data);
      } catch (error) {
        console.error("❌ Error fetching today's contests:", error);
        toast.error("Failed to load today's contests", {
          description: "Please try again later",
        });
      } finally {
        setLoading(false);
      }
    };

    loadTodaysContests();
  }, []);

  const handleToggleBookmark = async (id) => {
    try {
      await toggleBookmark(id);
      setContests((prevContests) =>
        prevContests.map((contest) =>
          contest._id === id
            ? { ...contest, bookmarked: !contest.bookmarked }
            : contest
        )
      );
      toast.success("Bookmark updated", {
        description: "Your bookmark has been updated successfully",
      });
    } catch (error) {
      console.error("Failed to toggle bookmark:", error);
      toast.error("Failed to update bookmark", {
        description: "Please try again later",
      });
    }
  };




  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Calendar className="h-6 w-6 text-blue-500" />
        <h1 className="text-2xl font-semibold">Today's Contests</h1>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i} className="overflow-hidden">
              <CardContent className="p-0">
                <div className="p-6 flex flex-col justify-between gap-4">
                  <Skeleton className="h-5 w-[250px]" />
                  <Skeleton className="h-4 w-[180px]" />
                  <Skeleton className="h-9 w-[100px]" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : contests.length === 0 ? (
        <div className="text-center py-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-4">
            <Calendar className="h-8 w-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-medium">No contests today</h3>
          <p className="text-muted-foreground mt-2">
            Check back later for updates.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {contests.map((contest) => (
            <ContestCard key={contest._id} contest={contest} onToggleBookmark={handleToggleBookmark} showEnded />
          ))}
        </div>
      )}

      <div className="mt-6">
        <Link to="/" className="text-blue-500 hover:underline">
          ← Back to Home
        </Link>
      </div>
    </div>
  );
}

export default TodaysContests;
