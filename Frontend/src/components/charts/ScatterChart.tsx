import type { ApexAxisChartSeries, ApexOptions } from "apexcharts";
import ReactApexChart from "react-apexcharts";
import { useTheme } from "@/contexts/theme/useTheme";
import { chartBase } from "@/components/charts/chartBase";

export interface ScatterChartProps {
    series?: ApexAxisChartSeries;
    height?: number | string;
    title?: string;
    xLabel?: string;
    yLabel?: string;
}

export function ScatterChart({ series = [], height = 300, title, xLabel = "", yLabel = "" }: ScatterChartProps) {
    const { isDark } = useTheme();

    const options: ApexOptions = {
        ...chartBase,
        ...(isDark ? { theme: { mode: "dark" } } : {}),
        chart: { ...chartBase.chart, type: "scatter" },
        xaxis: {
            title: {
                text: xLabel,
                style: { fontFamily: "Aumovio", fontWeight: 700 },
            },
        },
        yaxis: {
            title: {
                text: yLabel,
                style: { fontFamily: "Aumovio", fontWeight: 700 },
            },
        },
        markers: { size: 6, hover: { sizeOffset: 3 } },
        // Omit the key when there is no title: an explicit `undefined` overrides Apex's `title: {}` default and crashes mount.
        ...(title ? { title: { text: title, style: { fontFamily: "Aumovio", fontWeight: 700 } } } : {}),
    };

    return <ReactApexChart type="scatter" options={options} series={series} height={height} />;
}
