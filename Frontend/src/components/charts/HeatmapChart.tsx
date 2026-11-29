import type { ApexAxisChartSeries, ApexOptions } from "apexcharts";
import ReactApexChart from "react-apexcharts";
import { useTheme } from "@/contexts/theme/useTheme";
import { chartBase } from "@/components/charts/chartBase";

export interface HeatmapChartProps {
    series?: ApexAxisChartSeries;
    height?: number | string;
    title?: string;
}

export function HeatmapChart({ series = [], height = 300, title }: HeatmapChartProps) {
    const { isDark } = useTheme();

    const options: ApexOptions = {
        ...chartBase,
        ...(isDark ? { theme: { mode: "dark" } } : {}),
        chart: { ...chartBase.chart, type: "heatmap" },
        plotOptions: {
            heatmap: {
                shadeIntensity: 0.6,
                radius: 6,
                colorScale: {
                    ranges: [
                        { from: 0, to: 25, color: "#FFF5F2", name: "low" },
                        { from: 26, to: 50, color: "#FFB7A1", name: "med" },
                        { from: 51, to: 75, color: "#FF693B", name: "high" },
                        { from: 76, to: 100, color: "#FF4208", name: "peak" },
                    ],
                },
            },
        },
        // Omit the key when there is no title: an explicit `undefined` overrides Apex's `title: {}` default and crashes mount.
        ...(title ? { title: { text: title, style: { fontFamily: "Aumovio", fontWeight: 700 } } } : {}),
    };

    return <ReactApexChart type="heatmap" options={options} series={series} height={height} />;
}
