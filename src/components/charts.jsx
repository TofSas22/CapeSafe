// Recharts presets with the Cape colour theme. Data shape is always [{ label, value, color? }].
// One strong colour per chart (teal); pass `color` per bar only for "higher risk" or SOS.
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, Cell, XAxis, YAxis, Tooltip, CartesianGrid,
} from 'recharts'

const TEAL = '#0E5E6F'
const AXIS = { fontSize: 12, fill: '#4B5563', fontFamily: 'Outfit, system-ui, sans-serif' }
const TIP = {
  contentStyle: { borderRadius: 12, border: '1px solid #E3D9CA', fontFamily: 'Outfit, system-ui, sans-serif' },
  cursor: { fill: 'rgba(14,94,111,.08)' },
}

function Frame({ label, height, children }) {
  return (
    <figure className="chart" role="img" aria-label={label} style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>
    </figure>
  )
}

export function TrendChart({ data, label, height = 200, color = TEAL, unit = '' }) {
  return (
    <Frame label={label} height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <CartesianGrid stroke="#EFE7DA" vertical={false} />
        <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} minTickGap={24} />
        <YAxis tick={AXIS} tickLine={false} axisLine={false} allowDecimals={false} />
        <Tooltip {...TIP} formatter={(v) => [`${v}${unit}`, '']} separator="" />
        <Area type="monotone" dataKey="value" stroke={color} strokeWidth={2.5} fill={color} fillOpacity={0.12} isAnimationActive={false} />
      </AreaChart>
    </Frame>
  )
}

export function HBarChart({ data, label, height, color = TEAL }) {
  const h = height || 40 + data.length * 34
  return (
    <Frame label={label} height={h}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 24, left: 0, bottom: 0 }}>
        <XAxis type="number" hide allowDecimals={false} />
        <YAxis type="category" dataKey="label" tick={AXIS} tickLine={false} axisLine={false} width={150} />
        <Tooltip {...TIP} formatter={(v) => [v, '']} separator="" />
        <Bar dataKey="value" radius={[0, 8, 8, 0]} barSize={20} label={{ position: 'right', ...AXIS }} isAnimationActive={false}>
          {data.map((d, i) => <Cell key={i} fill={d.color || color} />)}
        </Bar>
      </BarChart>
    </Frame>
  )
}

export function ColumnChart({ data, label, height = 200, color = TEAL }) {
  return (
    <Frame label={label} height={height}>
      <BarChart data={data} margin={{ top: 16, right: 8, left: -18, bottom: 0 }}>
        <CartesianGrid stroke="#EFE7DA" vertical={false} />
        <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} />
        <YAxis tick={AXIS} tickLine={false} axisLine={false} allowDecimals={false} />
        <Tooltip {...TIP} formatter={(v) => [v, '']} separator="" />
        <Bar dataKey="value" radius={[8, 8, 0, 0]} barSize={36} isAnimationActive={false}>
          {data.map((d, i) => <Cell key={i} fill={d.color || color} />)}
        </Bar>
      </BarChart>
    </Frame>
  )
}
