import { EChart } from "@/components/charts/EChart";
import type { ChartOption } from "@/lib/echarts";
import { useMemo } from "react";

const toneColor = {
  up: "rgba(165,180,252,0.9)",
  warn: "rgba(251,191,36,0.85)",
} as const;

/** KPI 卡右侧的小走势线：没有坐标轴，只交代方向 */
export function Sparkline({ values, tone = "up" }: { values: number[]; tone?: keyof typeof toneColor }) {
  const option = useMemo<ChartOption>(() => {
    const min = Math.min(...values);
    const max = Math.max(...values);
    const pad = (max - min) * 0.25 || 1;

    return {
      animation: true,
      animationDuration: 620,
      animationEasing: "cubicOut",
      grid: { left: 1, right: 1, top: 4, bottom: 4 },
      xAxis: {
        type: "category",
        show: false,
        boundaryGap: false,
        data: values.map((_, index) => String(index)),
      },
      yAxis: { type: "value", show: false, min: min - pad, max: max + pad },
      series: [
        {
          type: "line",
          data: values,
          smooth: 0.4,
          showSymbol: false,
          silent: true,
          lineStyle: { width: 1.6, color: toneColor[tone] },
          emphasis: { disabled: true },
        },
      ],
    };
  }, [values, tone]);

  return <EChart option={option} ariaLabel="走势" className="h-6 w-[76px] shrink-0" />;
}