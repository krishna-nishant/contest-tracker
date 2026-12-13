"use client"

import { useState, useEffect } from "react"
import { fetchContests, toggleBookmark } from "../services/api"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Calendar } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "sonner"
import ContestCard from "./ContestCard"

const PAGE_SIZE = 24

function ContestList() {
  const [contests, setContests] = useState([])
  const [loading, setLoading] = useState(true)
  const [platform, setPlatform] = useState("all")
  const [past, setPast] = useState("false")
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

  useEffect(() => {
    // Ignore responses from earlier filter selections that arrive late
    let ignore = false

    const loadContests = async () => {
      setLoading(true)
      setVisibleCount(PAGE_SIZE)
      try {
        const platformParam = platform !== "all" ? platform : ""
        const data = await fetchContests(platformParam, past)
        if (!ignore) setContests(data)
      } catch (error) {
        if (ignore) return
        console.error("Failed to load contests:", error)
        toast.error("Failed to load contests", {
          description: "Please try again later",
        })
      } finally {
        if (!ignore) setLoading(false)
      }
    }

    loadContests()
    return () => {
      ignore = true
    }
  }, [platform, past])

  const handleToggleBookmark = async (id) => {
    try {
      await toggleBookmark(id)
      setContests((prev) =>
        prev.map((contest) => (contest._id === id ? { ...contest, bookmarked: !contest.bookmarked } : contest)),
      )
      toast.success("Bookmark updated", {
        description: "Your bookmark has been updated successfully",
      })
    } catch (error) {
      console.error("Failed to toggle bookmark:", error)
      toast.error("Failed to update bookmark", {
        description: "Please try again later",
      })
    }
  }



  

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <Tabs
          defaultValue="upcoming"
          className="w-full sm:w-auto"
          onValueChange={(value) => setPast(value === "past" ? "true" : "false")}
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
            <TabsTrigger value="past">Past</TabsTrigger>
          </TabsList>
        </Tabs>

        <Select value={platform} onValueChange={setPlatform}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="All Platforms" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Platforms</SelectItem>
            <SelectItem value="LeetCode">LeetCode</SelectItem>
            <SelectItem value="Codeforces">Codeforces</SelectItem>
            <SelectItem value="CodeChef">CodeChef</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i} className="overflow-hidden">
              <CardContent className="p-0">
                <div className="p-6 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <Skeleton className="h-5 w-[250px]" />
                    <Skeleton className="h-4 w-[180px]" />
                  </div>
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-9 w-[100px]" />
                    <Skeleton className="h-9 w-[100px]" />
                  </div>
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
          <h3 className="text-lg font-medium">No contests found</h3>
          <p className="text-muted-foreground mt-2">Try changing your filters or check back later</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {contests.slice(0, visibleCount).map((contest) => (
            <ContestCard key={contest._id} contest={contest} onToggleBookmark={handleToggleBookmark} />
          ))}
        </div>
      )}

      {!loading && contests.length > visibleCount && (
        <div className="flex justify-center">
          <Button variant="outline" onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}>
            Show more ({contests.length - visibleCount} left)
          </Button>
        </div>
      )}
    </div>
  )
}

export default ContestList

