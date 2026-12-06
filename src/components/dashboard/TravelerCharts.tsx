import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts"

const ACTIVITY_DATA = [
  { month: "Jul", hours: 4 },
  { month: "Aug", hours: 7 },
  { month: "Sep", hours: 5 },
  { month: "Oct", hours: 10 },
  { month: "Nov", hours: 14 },
  { month: "Dec", hours: 11 },
]

const TOUR_INTERESTS_DATA = [
  { name: "Safari", value: 45, color: "#0D6F73" },
  { name: "Beach", value: 30, color: "#F4A261" },
  { name: "Culture", value: 25, color: "#599D9C" },
]

export function TravelerCharts() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left: Activity AreaChart */}
      <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 dark:border-slate-800 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Virtual Tour Activity
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Hours spent exploring live Kenyan experiences over the last 6 months
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-[#0D6F73]/10 text-[#0D6F73] text-xs font-bold shrink-0">
            Last 6 Months
          </span>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={ACTIVITY_DATA}
              margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
            >
              <defs>
                <linearGradient id="travelerActivityGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0D6F73" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#0D6F73" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="month"
                tick={{ fill: "#64748b", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: "#64748b", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: "16px",
                  border: "1px solid #e2e8f0",
                  backgroundColor: "#ffffff",
                  color: "#0f172a",
                  boxShadow: "0 8px 30px rgba(0,0,0,0.08)",
                }}
              />
              <Area
                type="monotone"
                dataKey="hours"
                stroke="#0D6F73"
                strokeWidth={2.5}
                dot={{ r: 4, fill: "#0D6F73", strokeWidth: 2, stroke: "#ffffff" }}
                fillOpacity={1}
                fill="url(#travelerActivityGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Right: Tour Interests Donut Chart */}
      <div className="lg:col-span-1 bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Tour Interests</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Safari, Beach &amp; Culture breakdown
          </p>
        </div>

        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={TOUR_INTERESTS_DATA}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={48}
                outerRadius={74}
                paddingAngle={4}
              >
                {TOUR_INTERESTS_DATA.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="space-y-2 text-xs font-semibold text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
          {TOUR_INTERESTS_DATA.map((item) => (
            <div key={item.name} className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <span
                  className="size-2.5 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                {item.name}
              </span>
              <span className="font-bold text-slate-900 dark:text-white">{item.value}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default TravelerCharts
