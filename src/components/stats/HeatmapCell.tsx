interface Props {
  date: string;
  count: number;
  intensity: number;
  maxCount: number;
}

const COLORS = ['#F1F5F9', '#C7D2FE', '#818CF8', '#4F46E5', '#312E81'];

export function HeatmapCell({ date, count, intensity }: Props) {
  if (!date) {
    return <div className="w-3.5 h-3.5" />;
  }

  return (
    <div
      className="heatmap-cell w-3.5 h-3.5"
      style={{ backgroundColor: COLORS[intensity] }}
      title={date ? `${date}: ${count} 次提问` : ''}
    />
  );
}
