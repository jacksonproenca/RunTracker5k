
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid
} from "recharts";

// Dados demonstrativos
const dados = [
  { semana: "Sem 1", pace: 5.10 },
  { semana: "Sem 2", pace: 4.55 },
  { semana: "Sem 3", pace: 4.40 },
  { semana: "Sem 4", pace: 4.25 },
  { semana: "Sem 5", pace: 4.10 },
];

function ProgressChart() {
  return (
    <div className="training-card">
      <h2>Evolução do Pace</h2>

      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={dados}>
          <CartesianGrid stroke="#444" strokeDasharray="3 3" />

          <XAxis
            dataKey="semana"
            stroke="#aaa"
          />

          <YAxis
            stroke="#aaa"
            domain={["dataMin - 0.2", "dataMax + 0.2"]}
            reversed
          />

          <Tooltip />

          <Line
            type="monotone"
            dataKey="pace"
            stroke="#ff7518"
            strokeWidth={3}
            dot={{ fill: "#ff7518", r: 5 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export default ProgressChart;
