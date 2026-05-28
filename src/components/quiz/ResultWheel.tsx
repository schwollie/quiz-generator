"use client";

import {
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

type ResultWheelProps = {
  points: Array<{
    label: string;
    score: number;
  }>;
};

export default function ResultWheel({ points }: ResultWheelProps) {
  return (
    <div className="h-72 w-full rounded-2xl border border-surface-border bg-black/20 p-3">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={points}>
          <PolarGrid />
          <PolarAngleAxis dataKey="label" />
          <Radar
            name="Score"
            dataKey="score"
            stroke="var(--accent-cyan)"
            fill="var(--accent-purple)"
            fillOpacity={0.45}
          />
          <Tooltip formatter={(value) => Number(value).toFixed(2)} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
