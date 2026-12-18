import { EChart } from "@/components/charts/EChart";
import type { ChartOption } from "@/lib/echarts";
import type { UsagePoint } from "@/lib/ai-api";
import { useMemo } from "react";

/** Token 用量（面积）+ 花费（细线）双轴走势 */
export function UsageChart({ data }: { data: UsagePoint[] }) {
  const option = useMemo<ChartOption>(() => {
    const labels = data.map((item) => item.day);
    const tokens = data.map((item) => item.tokens);
    const costs = data.map((item) => item.cost);
    const max = Math.max(...tokens, 1);
    const middle = Math.floor((labels.length - 1) / 2);

    return {
      animation: true,
      animationDuration: 720,
      animationDurationUpdate: 420,
      animationEasing: "cubicOut",
      animationEasingUpdate: "cubicOut",
      grid: { left: 38, right: 6, top: 16, bottom: 26 },
      tooltip: {
        trigger: "axis",
        backgroundColor: "rgba(10,16,32,0.92)",
        borderColor: "rgba(255,255,255,0.12)",
        borderWidth: 1,
        padding: [9, 12],
        textStyle: { color: "#e8ecf9", fontSize: 12 },
        extraCssText:
          "backdrop-filter: blur(14px); border-radius: 10px; box-shadow: 0 18px 40px -18px rgba(0,0,0,0.9);",
        axisPointer: {
          type: "line",
          lineStyle: { color: "rgba(165,180,252,0.35)", width: 1, type: [4, 4] },
        },
        formatter: (params: unknown) => {
          const list = params as Array<{ dataIndex: number; axisValueLabel: string }>;
          const first = list?.[0];
          if (!first) return "";
          const point = data[first.dataIndex];
          if (!point) return "";
          return `<div style="font-size:11px;color:#98a2c0">${first.axisValueLabel}</div>
            <div style="margin-top:4px;display:flex;align-items:center;gap:6px;font-size:13px;color:#fff">
              <span style="width:6px;height:6px;border-radius:999px;background:#a5b4fc;display:inline-block"></span>
              ${point.tokens.toFixed(1)} 万 token
            </div>
            <div style="margin-top:2px;display:flex;align-items:center;gap:6px;font-size:12px;color:#fbbf24">
              <span style="width:6px;height:6px;border-radius:999px;background:#fbbf24;display:inline-block"></span>
              ¥${point.cost.toLocaleString("zh-CN")}
            </div>`;
        },
      },
      xAxis: {
        type: "category",
        boundaryGap: false,
        data: labels,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: "#6b7593",
          fontSize: 10.5,
          margin: 12,
          interval: (index: number) =>
            index === 0 || index === middle || index === labels.length - 1,
        },
      },
      yAxis: [
        {
          type: "value",
          min: 0,
          max: Math.ceil((max * 1.25) / 20) * 20,
          splitNumber: 3,
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: { color: "#6b7593", fontSize: 10.5, margin: 8, formatter: "{value}" },
          splitLine: { lineStyle: { color: "rgba(255,255,255,0.07)", type: [3, 6] } },
        },
        {
          type: "value",
          min: 0,
          show: false,
        },
      ],
      series: [
        {
          type: "bar",
          name: "token",
          data: tokens,
          barWidth: 8,
          itemStyle: {
            borderRadius: [3, 3, 0, 0],
            color: {
              type: "linear",
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: "rgba(143,151,255,0.95)" },
                { offset: 1, color: "rgba(79,70,229,0.22)" },
              ],
            },
          },
          emphasis: { itemStyle: { color: "#a5b4fc" } },
          z: 2,
        },
        {
          type: "line",
          name: "花费",
          yAxisIndex: 1,
          data: costs,
          smooth: 0.4,
          showSymbol: false,
          lineStyle: { width: 1.4, color: "rgba(251,191,36,0.9)" },
          itemStyle: { color: "#fbbf24" },
          emphasis: { scale: false },
          z: 4,
        },
      ],
    };
  }, [data]);

  return <EChart option={option} ariaLabel="模型用量与成本趋势" className="h-[186px] w-full" />;
}