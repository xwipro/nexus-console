import { EChart } from "@/components/charts/EChart";
import type { ChartOption } from "@/lib/echarts";
import { useMemo } from "react";

interface TrendChartProps {
  labels: string[];
  values: number[];
  unit?: string;
}

/** 主趋势图：面积 + 平滑曲线，末点单独一颗光点 */
export function TrendChart({ labels, values, unit = "件" }: TrendChartProps) {
  const option = useMemo<ChartOption>(() => {
    const min = Math.min(...values);
    const max = Math.max(...values);
    const pad = (max - min) * 0.22 || 1;
    const middle = Math.floor((labels.length - 1) / 2);

    return {
      animation: true,
      animationDuration: 760,
      animationDurationUpdate: 420,
      animationEasing: "cubicOut",
      animationEasingUpdate: "cubicOut",
      grid: { left: 2, right: 2, top: 14, bottom: 26 },
      tooltip: {
        trigger: "axis",
        backgroundColor: "rgba(10,16,32,0.92)",
        borderColor: "rgba(255,255,255,0.12)",
        borderWidth: 1,
        padding: [8, 11],
        textStyle: { color: "#e8ecf9", fontSize: 12 },
        extraCssText:
          "backdrop-filter: blur(14px); border-radius: 10px; box-shadow: 0 18px 40px -18px rgba(0,0,0,0.9);",
        axisPointer: {
          type: "line",
          lineStyle: { color: "rgba(165,180,252,0.35)", width: 1, type: [4, 4] },
        },
        formatter: (params: unknown) => {
          const list = params as Array<{ axisValueLabel: string; value: number }>;
          const first = list?.[0];
          if (!first) return "";
          return `<div style="font-size:11px;color:#98a2c0">${first.axisValueLabel}</div>
            <div style="margin-top:2px;font-size:13px;color:#fff">${first.value.toLocaleString("zh-CN")}<span style="font-size:11px;color:#6b7593"> ${unit}</span></div>`;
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
          fontSize: 11,
          margin: 14,
          interval: (index: number) => index === 0 || index === middle || index === labels.length - 1,
        },
      },
      yAxis: {
        type: "value",
        min: min - pad,
        max: max + pad,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { show: false },
        splitLine: { lineStyle: { color: "rgba(255,255,255,0.07)", type: [3, 6] } },
      },
      series: [
        {
          type: "line",
          data: values,
          smooth: 0.4,
          showSymbol: false,
          lineStyle: { width: 2, color: "rgba(165,180,252,0.95)" },
          itemStyle: { color: "#a5b4fc" },
          areaStyle: {
            color: {
              type: "linear",
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: "rgba(143,151,255,0.34)" },
                { offset: 1, color: "rgba(99,102,241,0)" },
              ],
            },
          },
          emphasis: { scale: false },
          z: 3,
        },
        {
          type: "line",
          data: values.map((value, index) => (index === values.length - 1 ? value : null)),
          showSymbol: true,
          symbol: "circle",
          symbolSize: 7,
          silent: true,
          tooltip: { show: false },
          lineStyle: { opacity: 0 },
          itemStyle: {
            color: "#c7cbff",
            borderColor: "#4f46e5",
            borderWidth: 1.5,
            shadowBlur: 12,
            shadowColor: "rgba(124,134,255,0.75)",
          },
          z: 6,
        },
      ],
    };
  }, [labels, values, unit]);

  return <EChart option={option} ariaLabel="工单处理趋势图" className="h-[210px] w-full" />;
}