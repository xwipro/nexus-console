import { TrendChart } from "@/components/charts/TrendChart";
import { Panel } from "@/components/ui/Panel";
import { cn } from "@/lib/cn";
import { TrendingUp } from "lucide-react";
import { useState } from "react";

type RangeKey = "7d" | "30d" | "90d";

interface RangeData {
  tab: string;
  days: number;
  total: string;
  delta: string;
  series: number[];
  stats: { label: string; value: string }[];
}

const ranges: Record<RangeKey, RangeData> = {
  "7d": {
    tab: "7 天",
    days: 7,
    total: "3,180",
    delta: "+12.4%",
    series: [38, 44, 41, 52, 49, 61, 68],
    stats: [
      { label: "日均处理", value: "454 件" },
      { label: "平均时长", value: "3h 48m" },
      { label: "超时工单", value: "2 件" },
    ],
  },
  "30d": {
    tab: "30 天",
    days: 30,
    total: "12,480",
    delta: "+18.2%",
    series: [34, 52, 44, 63, 57, 74, 66, 82, 71, 90, 78, 96],
    stats: [
      { label: "日均处理", value: "416 件" },
      { label: "平均时长", value: "4h 12m" },
      { label: "超时工单", value: "3 件" },
    ],
  },
  "90d": {
    tab: "90 天",
    days: 90,
    total: "36,920",
    delta: "+9.1%",
    series: [30, 38, 34, 45, 42, 50, 47, 58, 54, 62, 59, 68],
    stats: [
      { label: "日均处理", value: "410 件" },
      { label: "平均时长", value: "4h 36m" },
      { label: "超时工单", value: "11 件" },
    ],
  },
};

/** 每个采样点对应的日期标签，模块加载时算一次，避免每次渲染都变 */
function buildLabels(days: number, count: number): string[] {
  const end = new Date();
  return Array.from({ length: count }, (_, index) => {
    const offset = Math.round(((count - 1 - index) / (count - 1)) * (days - 1));
    const date = new Date(end);
    date.setDate(end.getDate() - offset);
    return `${String(date.getMonth() + 1).padStart(2, "0")}/${String(date.getDate()).padStart(2, "0")}`;
  });
}

const labelMap = Object.fromEntries(
  (Object.keys(ranges) as RangeKey[]).map((key) => [
    key,
    buildLabels(ranges[key].days, ranges[key].series.length),
  ]),
) as Record<RangeKey, string[]>;

export function TrendPanel() {
  const [range, setRange] = useState<RangeKey>("30d");
  const data = ranges[range];

  return (
    <Panel
      title="工单处理趋势"
      icon={<TrendingUp size={15} />}
      className="flex h-full flex-col"
      bodyClassName="flex flex-1 flex-col p-5"
      action={
        <div className="flex shrink-0 rounded-[9px] border border-white/[0.08] bg-white/[0.03] p-0.5">
          {(Object.keys(ranges) as RangeKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setRange(key)}
              aria-pressed={range === key}
              className={cn(
                "rounded-[7px] px-2.5 py-1 text-[11.5px] whitespace-nowrap transition",
                range === key
                  ? "bg-white/[0.1] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]"
                  : "text-ink-faint hover:text-ink-muted",
              )}
            >
              {ranges[key].tab}
            </button>
          ))}
        </div>
      }
    >
      <div className="flex items-end gap-3">
        <p className="flex items-baseline gap-1.5 whitespace-nowrap">
          <span className="text-[32px] leading-none font-semibold tracking-tight text-white tabular-nums">
            {data.total}
          </span>
          <span className="text-[12.5px] text-ink-faint">件</span>
        </p>
        <span className="mb-0.5 inline-flex items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2 py-0.5 text-[11px] whitespace-nowrap text-emerald-300">
          {data.delta}
        </span>
        <span className="mb-0.5 text-[11.5px] whitespace-nowrap text-ink-faint">较上一周期</span>
      </div>

      <div className="mt-5 flex-1">
        <TrendChart labels={labelMap[range]} values={data.series} />
      </div>

      <div className="mt-4 flex items-center gap-6 border-t border-white/[0.06] pt-3.5">
        {data.stats.map((stat) => (
          <div key={stat.label} className="min-w-0">
            <p className="text-[11px] whitespace-nowrap text-ink-faint">{stat.label}</p>
            <p className="mt-0.5 text-[13px] whitespace-nowrap text-white/90 tabular-nums">
              {stat.value}
            </p>
          </div>
        ))}
      </div>
    </Panel>
  );
}