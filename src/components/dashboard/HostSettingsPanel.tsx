import { useEffect, useState } from "react"
import { Bell, Settings } from "lucide-react"
import { Switch } from "@/components/ui/switch"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { updateHostSettings } from "@/lib/api/hosts"
import { fetchHostSettings, fetchHostAvailability, updateHostAvailability } from "@/lib/api/availability"

export function HostSettingsPanel({ hostId, pendingCount }: { hostId: string; pendingCount: number }) {
  const [isBusy, setIsBusy] = useState(false)
  const [busyReason, setBusyReason] = useState("")
  const [guestLimit, setGuestLimit] = useState("5")
  const [reminderTime, setReminderTime] = useState("30")

  // Granular availability slots
  const [customAvailabilities, setCustomAvailabilities] = useState<
    { day_of_week: number; start_time: string; end_time: string }[]
  >([])
  const [newSlotDay, setNewSlotDay] = useState<number>(1) // Monday
  const [newSlotStart, setNewSlotStart] = useState<string>("09:00")
  const [newSlotEnd, setNewSlotEnd] = useState<string>("17:00")

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    async function load() {
      if (!hostId) return
      setLoading(true)
      const settings = await fetchHostSettings(hostId)
      if (settings) {
        setIsBusy(settings.is_busy)
        setBusyReason(settings.busy_reason || "")
        setReminderTime(settings.reminder_time.toString())
      }
      const availabilities = await fetchHostAvailability(hostId)
      if (availabilities.length > 0) {
        setGuestLimit(availabilities[0].guest_limit.toString())
        setCustomAvailabilities(
          availabilities.map((a) => ({
            day_of_week: a.day_of_week,
            start_time: a.start_time.substring(0, 5),
            end_time: a.end_time.substring(0, 5),
          }))
        )
      } else {
        setCustomAvailabilities([])
      }
      setLoading(false)
    }
    load()
  }, [hostId])

  function handleAddSlot() {
    if (!newSlotStart || !newSlotEnd) {
      alert("Please specify start and end times.")
      return
    }
    if (newSlotStart >= newSlotEnd) {
      alert("Start time must be before end time.")
      return
    }
    // Prevent exact duplicates
    const exists = customAvailabilities.some(
      (a) => a.day_of_week === newSlotDay && a.start_time === newSlotStart && a.end_time === newSlotEnd
    )
    if (exists) {
      alert("This slot already exists.")
      return
    }

    setCustomAvailabilities((prev) => [
      ...prev,
      { day_of_week: newSlotDay, start_time: newSlotStart, end_time: newSlotEnd },
    ])
  }

  async function handleSave() {
    setSaving(true)
    try {
      await updateHostSettings(hostId, {
        reminder_time: parseInt(reminderTime, 10),
        notification_preferences: ["in_app"],
        is_busy: isBusy,
        busy_reason: isBusy ? busyReason : undefined,
      })

      const avs = customAvailabilities.map((a) => ({
        day_of_week: a.day_of_week,
        start_time: a.start_time + ":00",
        end_time: a.end_time + ":00",
        guest_limit: parseInt(guestLimit, 10),
      }))

      await updateHostAvailability(hostId, avs)
      alert("Settings successfully saved to Supabase!")
    } catch (err) {
      console.error(err)
      alert("Failed to save settings.")
    } finally {
      setSaving(false)
    }
  }

  if (loading) return null

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Settings className="size-5 text-primary" />
          Availability & Settings
        </CardTitle>
        <CardDescription>Configure your schedule, limits, and public status</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Busy Mode Toggle */}
        <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-semibold text-sm">Public "Busy" Mode</h4>
              <p className="text-xs text-muted-foreground">Pause new bookings temporarily</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium">{isBusy ? "Busy" : "Available"}</span>
              <Switch
                checked={isBusy}
                onCheckedChange={(checked) => {
                  if (checked && pendingCount > 0) {
                    alert("You have pending bookings! Please communicate with travelers before going busy.")
                    return
                  }
                  setIsBusy(checked)
                }}
              />
            </div>
          </div>
          {isBusy && (
            <div>
              <input
                type="text"
                placeholder="Reason (e.g., On a tour)"
                value={busyReason}
                onChange={(e) => setBusyReason(e.target.value)}
                className="w-full rounded-md border border-border/80 bg-background px-3 py-2 text-xs"
              />
              <p className="text-[10px] text-destructive mt-1">Travelers will see this status on your profile.</p>
            </div>
          )}
        </div>

        {/* Weekly Availability & Limits */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label className="text-xs font-semibold">Max Guests Per Session</label>
            <select
              value={guestLimit}
              onChange={(e) => setGuestLimit(e.target.value)}
              className="w-full rounded-md border border-border/80 bg-background px-3 py-2 text-sm"
            >
              {[1, 2, 3, 4, 5, 6, 8, 10, 15, 20].map((n) => (
                <option key={n} value={n}>
                  {n} Guests
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-semibold">Booking Reminders</label>
            <div className="relative">
              <Bell className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <select
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="w-full rounded-md border border-border/80 bg-background pl-9 pr-3 py-2 text-sm"
              >
                <option value="15">15 minutes before</option>
                <option value="30">30 minutes before</option>
                <option value="60">1 hour before</option>
                <option value="120">2 hours before</option>
              </select>
            </div>
          </div>
        </div>

        {/* Availability Schedule */}
        <div className="space-y-4 rounded-xl border border-border bg-muted/10 p-4">
          <label className="text-xs font-semibold block">Availability Slots (Custom Times)</label>
          <p className="text-[11px] text-muted-foreground -mt-2">
            Add the exact time ranges you are available to host tours.
          </p>

          {/* List of current slots */}
          {customAvailabilities.length === 0 ? (
            <p className="text-xs text-muted-foreground italic">
              No availability slots added yet. Travelers won't be able to book any tours with you!
            </p>
          ) : (
            <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
              {[...customAvailabilities]
                .sort((a, b) => {
                  if (a.day_of_week !== b.day_of_week) return a.day_of_week - b.day_of_week
                  return a.start_time.localeCompare(b.start_time)
                })
                .map((slot, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between bg-background border border-border/60 p-2 rounded-lg text-xs"
                  >
                    <span className="font-medium">
                      {["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][slot.day_of_week]}:{" "}
                      {slot.start_time} - {slot.end_time}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setCustomAvailabilities((prev) =>
                          prev.filter((_) => {
                            const sorted = [...prev].sort((a, b) => {
                              if (a.day_of_week !== b.day_of_week) return a.day_of_week - b.day_of_week
                              return a.start_time.localeCompare(b.start_time)
                            })
                            const itemToDelete = sorted[index]
                            return !(
                              _.day_of_week === itemToDelete.day_of_week &&
                              _.start_time === itemToDelete.start_time &&
                              _.end_time === itemToDelete.end_time
                            )
                          })
                        )
                      }}
                      className="text-destructive hover:underline text-[10px]"
                    >
                      Delete
                    </button>
                  </div>
                ))}
            </div>
          )}

          {/* Add Slot Form */}
          <div className="flex flex-wrap gap-2 items-end border-t border-border/60 pt-3">
            <div className="flex-1 min-w-[120px] space-y-1">
              <label className="text-[10px] text-muted-foreground uppercase font-semibold">Day</label>
              <select
                value={newSlotDay}
                onChange={(e) => setNewSlotDay(Number(e.target.value))}
                className="w-full rounded-md border border-border/80 bg-background px-2 py-1 text-xs"
              >
                {["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map((day, idx) => (
                  <option key={idx} value={idx}>
                    {day}
                  </option>
                ))}
              </select>
            </div>

            <div className="w-20 space-y-1">
              <label className="text-[10px] text-muted-foreground uppercase font-semibold">Start</label>
              <input
                type="time"
                value={newSlotStart}
                onChange={(e) => setNewSlotStart(e.target.value)}
                className="w-full rounded-md border border-border/80 bg-background px-2 py-1 text-xs"
              />
            </div>

            <div className="w-20 space-y-1">
              <label className="text-[10px] text-muted-foreground uppercase font-semibold">End</label>
              <input
                type="time"
                value={newSlotEnd}
                onChange={(e) => setNewSlotEnd(e.target.value)}
                className="w-full rounded-md border border-border/80 bg-background px-2 py-1 text-xs"
              />
            </div>

            <Button type="button" variant="outline" size="sm" onClick={handleAddSlot} className="text-xs h-7">
              Add Slot
            </Button>
          </div>
        </div>

        <Button disabled={saving} className="w-full rounded-full" onClick={handleSave}>
          {saving ? "Saving..." : "Save Settings"}
        </Button>
      </CardContent>
    </Card>
  )
}
