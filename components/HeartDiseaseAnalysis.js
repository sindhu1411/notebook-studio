"use client"

import { useMemo, useState } from "react"

const CHART_OPTIONS = [
  { value: "distplot", label: "Distplot" },
  { value: "pie", label: "Pie" },
  { value: "violin", label: "Violin" },
  { value: "heatmap", label: "Heatmap" },
  { value: "pairplot", label: "Pairplot" },
  { value: "joint", label: "Joint Plot" },
]

export default function HeartDiseaseAnalysis() {
  const [fileName, setFileName] = useState("")
  const [headers, setHeaders] = useState([])
  const [records, setRecords] = useState([])
  const [chartType, setChartType] = useState("distplot")
  const [xField, setXField] = useState("")
  const [yField, setYField] = useState("")
  const [status, setStatus] = useState("Upload a heart disease CSV file to begin.")

  const numericFields = useMemo(
    () => headers.filter((header) => records.some((row) => Number.isFinite(parseNumber(row[header])))),
    [headers, records]
  )

  const categoricalFields = useMemo(
    () => headers.filter((header) => !numericFields.includes(header)),
    [headers, numericFields]
  )

  const effectiveXField = useMemo(() => {
    if (!headers.length) {
      return ""
    }

    const preferredNumeric = numericFields[0] || headers[0]
    const preferredCategorical = categoricalFields[0] || headers[0]

    if (chartType === "pie") {
      return categoricalFields.includes(xField) ? xField : preferredCategorical
    }

    if (["distplot", "violin", "joint"].includes(chartType)) {
      return numericFields.includes(xField) ? xField : preferredNumeric
    }

    return headers.includes(xField) ? xField : preferredNumeric
  }, [headers, numericFields, categoricalFields, chartType, xField])

  const effectiveYField = useMemo(() => {
    if (!headers.length) {
      return ""
    }

    const preferredSecondNumeric = numericFields[1] || numericFields[0] || headers[0]

    if (["joint", "pairplot"].includes(chartType)) {
      return numericFields.includes(yField) ? yField : preferredSecondNumeric
    }

    return headers.includes(yField) ? yField : preferredSecondNumeric
  }, [headers, numericFields, chartType, yField])

  const handleUpload = async (event) => {
    const nextFile = event.target.files?.[0]

    if (!nextFile) {
      return
    }

    const text = await nextFile.text()
    const rows = parseCsv(text)

    if (!rows.length) {
      setHeaders([])
      setRecords([])
      setFileName(nextFile.name)
      setStatus("The uploaded file is empty.")
      return
    }

    const nextHeaders = rows[0].map((value, index) => value.trim() || `column_${index + 1}`)
    const nextRecords = rows
      .slice(1)
      .filter((row) => row.some((cell) => String(cell || "").trim() !== ""))
      .map((row) => {
        const nextRow = {}

        nextHeaders.forEach((header, index) => {
          nextRow[header] = String(row[index] ?? "").trim()
        })

        return nextRow
      })

    setHeaders(nextHeaders)
    setRecords(nextRecords)
    setFileName(nextFile.name)
    setStatus(`Loaded ${nextRecords.length} row(s) from ${nextFile.name}.`)
  }

  const chart = useMemo(() => {
    if (!records.length) {
      return null
    }

    switch (chartType) {
      case "pie":
        return <PieChart field={effectiveXField} records={records} />
      case "violin":
        return <ViolinPlot field={effectiveXField} records={records} />
      case "heatmap":
        return <Heatmap fields={buildHeatmapFields(numericFields, effectiveXField, effectiveYField)} records={records} />
      case "pairplot":
        return <PairPlot fields={buildPairplotFields(numericFields, effectiveXField, effectiveYField)} records={records} />
      case "joint":
        return <JointPlot xField={effectiveXField} yField={effectiveYField} records={records} />
      case "distplot":
      default:
        return <DistPlot field={effectiveXField} records={records} />
    }
  }, [chartType, numericFields, records, effectiveXField, effectiveYField])

  return (
    <section style={pageStyle}>
      <div style={heroStyle}>
        <div>
          <p style={eyebrowStyle}>Dedicated analysis page</p>
          <h1 style={headingStyle}>Heart Disease Analysis</h1>
          <p style={leadStyle}>
            Upload a CSV, pick the field you want to analyze, and switch between distplot, pie,
            violin, heatmap, pairplot, and joint plot views.
          </p>
          <div style={badgeRowStyle}>
            <span style={{ ...badgeStyle, background: "#fef3c7", color: "#92400e" }}>CSV upload</span>
            <span style={{ ...badgeStyle, background: "#dbeafe", color: "#1d4ed8" }}>Interactive fields</span>
            <span style={{ ...badgeStyle, background: "#fce7f3", color: "#be185d" }}>Six chart modes</span>
          </div>
        </div>
        <div style={statsGridStyle}>
          <StatCard label="Rows" value={String(records.length)} />
          <StatCard label="Columns" value={String(headers.length)} />
          <StatCard label="File" value={fileName || "None"} />
        </div>
      </div>

      <div style={controlsCardStyle}>
        <div style={controlsGridStyle}>
          <label style={fieldStyle}>
            <span>Upload CSV</span>
            <input type="file" accept=".csv,text/csv" onChange={handleUpload} />
          </label>

          <label style={fieldStyle}>
            <span>Diagram</span>
            <select value={chartType} onChange={(event) => setChartType(event.target.value)}>
              {CHART_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label style={fieldStyle}>
            <span>Primary field</span>
            <select value={effectiveXField} onChange={(event) => setXField(event.target.value)} disabled={!headers.length}>
              {headers.length ? (
                headers.map((header) => (
                  <option key={header} value={header}>
                    {header}
                  </option>
                ))
              ) : (
                <option value="">Upload a CSV first</option>
              )}
            </select>
          </label>

          <label style={fieldStyle}>
            <span>Compare field</span>
            <select value={effectiveYField} onChange={(event) => setYField(event.target.value)} disabled={!headers.length}>
              {headers.length ? (
                headers.map((header) => (
                  <option key={header} value={header}>
                    {header}
                  </option>
                ))
              ) : (
                <option value="">Upload a CSV first</option>
              )}
            </select>
          </label>
        </div>

        <p style={statusStyle}>{status}</p>
        <p style={hintStyle}>
          Distplot, violin, and joint plot work best with numeric fields. Pie works best with a
          categorical field. Heatmap and pairplot use available numeric columns.
        </p>
      </div>

      <div style={chartCardStyle}>
        <div style={chartHeaderStyle}>
          <div>
            <p style={chartTitleStyle}>{formatChartTitle(chartType)}</p>
            <p style={chartSubtitleStyle}>
              {effectiveXField ? `Primary: ${effectiveXField}` : "Select a field"}
              {effectiveYField ? `  •  Compare: ${effectiveYField}` : ""}
            </p>
          </div>
        </div>

        {chart || <EmptyState />}
      </div>
    </section>
  )
}

function StatCard({ label, value }) {
  return (
    <div style={statCardStyle}>
      <span style={statLabelStyle}>{label}</span>
      <strong style={statValueStyle}>{value}</strong>
    </div>
  )
}

function EmptyState() {
  return (
    <div style={emptyStateStyle}>
      <h2 style={{ margin: 0 }}>No data loaded</h2>
      <p style={{ margin: "8px 0 0", color: "#475569" }}>
        Upload a heart disease CSV to populate the dropdowns and render the selected chart.
      </p>
    </div>
  )
}

function DistPlot({ field, records }) {
  const values = getNumericValues(records, field)

  if (!values.length) {
    return <ChartMessage message={`No numeric data found for ${field}.`} />
  }

  const bins = buildHistogram(values, 10)
  const maxCount = Math.max(...bins.map((bin) => bin.count), 1)

  return (
    <div>
      <svg viewBox="0 0 760 320" style={svgStyle} role="img" aria-label={`Distribution plot for ${field}`}>
        <line x1="70" y1="260" x2="720" y2="260" stroke="#0f172a" strokeWidth="2" />
        <line x1="70" y1="30" x2="70" y2="260" stroke="#0f172a" strokeWidth="2" />
        {bins.map((bin, index) => {
          const barWidth = 620 / bins.length
          const height = (bin.count / maxCount) * 190
          const x = 82 + index * barWidth
          const y = 260 - height

          return (
            <g key={`${bin.start}-${bin.end}`}>
              <rect x={x} y={y} width={barWidth - 8} height={height} rx="6" fill="#0f766e" />
              <text x={x + barWidth / 2 - 4} y="282" textAnchor="middle" fontSize="11" fill="#334155">
                {bin.start.toFixed(0)}
              </text>
            </g>
          )
        })}
      </svg>
      <p style={captionStyle}>Histogram of {field} across the uploaded dataset.</p>
    </div>
  )
}

function PieChart({ field, records }) {
  const entries = Object.entries(countCategories(records, field)).slice(0, 6)

  if (!entries.length) {
    return <ChartMessage message={`No category data found for ${field}.`} />
  }

  const total = entries.reduce((sum, [, value]) => sum + value, 0)
  let angle = -Math.PI / 2

  return (
    <div style={splitChartStyle}>
      <svg viewBox="0 0 360 360" style={pieStyle} role="img" aria-label={`Pie chart for ${field}`}>
        {entries.map(([label, value], index) => {
          const sliceAngle = (value / total) * Math.PI * 2
          const endAngle = angle + sliceAngle
          const path = describeArc(180, 180, 120, angle, endAngle)
          const fill = palette[index % palette.length]
          angle = endAngle

          return <path key={label} d={path} fill={fill} stroke="#fff" strokeWidth="3" />
        })}
      </svg>

      <div style={legendStyle}>
        {entries.map(([label, value], index) => (
          <div key={label} style={legendItemStyle}>
            <span style={{ ...legendSwatchStyle, background: palette[index % palette.length] }} />
            <span>
              {label || "Blank"}: {value}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

function ViolinPlot({ field, records }) {
  const values = getNumericValues(records, field)

  if (!values.length) {
    return <ChartMessage message={`No numeric data found for ${field}.`} />
  }

  const bins = buildHistogram(values, 14)
  const maxCount = Math.max(...bins.map((bin) => bin.count), 1)
  const points = bins.map((bin, index) => {
    const y = 40 + index * (220 / Math.max(bins.length - 1, 1))
    const width = (bin.count / maxCount) * 110
    return { y, width }
  })

  const left = points.map((point) => `${180 - point.width},${point.y}`).join(" ")
  const right = [...points].reverse().map((point) => `${180 + point.width},${point.y}`).join(" ")
  const stats = summarize(values)

  return (
    <div>
      <svg viewBox="0 0 360 300" style={pieStyle} role="img" aria-label={`Violin plot for ${field}`}>
        <polygon points={`${left} ${right}`} fill="#c4b5fd" stroke="#6d28d9" strokeWidth="3" />
        <line x1="90" y1="150" x2="270" y2="150" stroke="#312e81" strokeDasharray="6 6" />
      </svg>
      <p style={captionStyle}>
        {field} median {stats.median.toFixed(2)} with quartiles {stats.q1.toFixed(2)} to {stats.q3.toFixed(2)}.
      </p>
    </div>
  )
}

function Heatmap({ fields, records }) {
  if (fields.length < 2) {
    return <ChartMessage message="Heatmap needs at least two numeric fields." />
  }

  const correlations = fields.map((rowField) =>
    fields.map((columnField) => pearson(getNumericPairs(records, rowField, columnField)))
  )

  const cellSize = 86

  return (
    <div style={{ overflowX: "auto" }}>
      <svg
        viewBox={`0 0 ${180 + fields.length * cellSize} ${120 + fields.length * cellSize}`}
        style={wideSvgStyle}
        role="img"
        aria-label="Correlation heatmap"
      >
        {fields.map((field, index) => (
          <text key={`x-${field}`} x={140 + index * cellSize + 30} y="30" fontSize="12" fill="#334155">
            {field}
          </text>
        ))}
        {fields.map((field, index) => (
          <text key={`y-${field}`} x="20" y={70 + index * cellSize} fontSize="12" fill="#334155">
            {field}
          </text>
        ))}
        {correlations.map((row, rowIndex) =>
          row.map((value, columnIndex) => (
            <g key={`${fields[rowIndex]}-${fields[columnIndex]}`}>
              <rect
                x={110 + columnIndex * cellSize}
                y={45 + rowIndex * cellSize}
                width={cellSize - 8}
                height={cellSize - 8}
                rx="12"
                fill={heatColor(value)}
              />
              <text
                x={148 + columnIndex * cellSize}
                y={92 + rowIndex * cellSize}
                textAnchor="middle"
                fontSize="13"
                fill="#0f172a"
              >
                {value.toFixed(2)}
              </text>
            </g>
          ))
        )}
      </svg>
    </div>
  )
}

function PairPlot({ fields, records }) {
  if (fields.length < 2) {
    return <ChartMessage message="Pairplot needs at least two numeric fields." />
  }

  const size = 150
  const gap = 18
  const total = fields.length * size + (fields.length - 1) * gap + 80

  return (
    <div style={{ overflowX: "auto" }}>
      <svg viewBox={`0 0 ${total} ${total}`} style={wideSvgStyle} role="img" aria-label="Pairplot">
        {fields.map((rowField, rowIndex) =>
          fields.map((columnField, columnIndex) => {
            const x = 60 + columnIndex * (size + gap)
            const y = 40 + rowIndex * (size + gap)

            if (rowField === columnField) {
              const values = getNumericValues(records, rowField)
              const bins = buildHistogram(values, 8)
              const maxCount = Math.max(...bins.map((bin) => bin.count), 1)

              return (
                <g key={`${rowField}-${columnField}`}>
                  <rect x={x} y={y} width={size} height={size} rx="16" fill="#f8fafc" />
                  {bins.map((bin, index) => {
                    const barWidth = size / bins.length
                    const height = (bin.count / maxCount) * (size - 28)
                    return (
                      <rect
                        key={`${bin.start}-${bin.end}`}
                        x={x + index * barWidth + 4}
                        y={y + size - height - 10}
                        width={barWidth - 8}
                        height={height}
                        rx="5"
                        fill="#1d4ed8"
                      />
                    )
                  })}
                </g>
              )
            }

            const points = getNumericPairs(records, columnField, rowField)

            return (
              <g key={`${rowField}-${columnField}`}>
                <rect x={x} y={y} width={size} height={size} rx="16" fill="#f8fafc" />
                {points.slice(0, 60).map((point, index) => (
                  <circle
                    key={`${point.x}-${point.y}-${index}`}
                    cx={x + 12 + scale(point.x, points.map((item) => item.x), size - 24)}
                    cy={y + size - 12 - scale(point.y, points.map((item) => item.y), size - 24)}
                    r="3"
                    fill="#dc2626"
                    opacity="0.6"
                  />
                ))}
              </g>
            )
          })
        )}
        {fields.map((field, index) => (
          <text key={`label-x-${field}`} x={90 + index * (size + gap)} y={24} fontSize="12" fill="#334155">
            {field}
          </text>
        ))}
        {fields.map((field, index) => (
          <text key={`label-y-${field}`} x="4" y={124 + index * (size + gap)} fontSize="12" fill="#334155">
            {field}
          </text>
        ))}
      </svg>
    </div>
  )
}

function JointPlot({ xField, yField, records }) {
  const points = getNumericPairs(records, xField, yField)

  if (!points.length) {
    return <ChartMessage message="Joint plot needs two numeric fields with valid rows." />
  }

  const xValues = points.map((point) => point.x)
  const yValues = points.map((point) => point.y)
  const xBins = buildHistogram(xValues, 10)
  const yBins = buildHistogram(yValues, 10)
  const xMax = Math.max(...xBins.map((bin) => bin.count), 1)
  const yMax = Math.max(...yBins.map((bin) => bin.count), 1)

  return (
    <svg viewBox="0 0 760 520" style={svgStyle} role="img" aria-label={`Joint plot for ${xField} and ${yField}`}>
      <rect x="110" y="120" width="460" height="300" rx="18" fill="#f8fafc" />
      {points.slice(0, 120).map((point, index) => (
        <circle
          key={`${point.x}-${point.y}-${index}`}
          cx={130 + scale(point.x, xValues, 420)}
          cy={390 - scale(point.y, yValues, 240)}
          r="4"
          fill="#0891b2"
          opacity="0.65"
        />
      ))}
      {xBins.map((bin, index) => {
        const barWidth = 420 / xBins.length
        const height = (bin.count / xMax) * 80
        return (
          <rect
            key={`${bin.start}-${bin.end}`}
            x={130 + index * barWidth}
            y={90 - height}
            width={barWidth - 6}
            height={height}
            rx="4"
            fill="#22c55e"
          />
        )
      })}
      {yBins.map((bin, index) => {
        const barHeight = 240 / yBins.length
        const width = (bin.count / yMax) * 120
        return (
          <rect
            key={`${bin.start}-${bin.end}`}
            x="590"
            y={150 + index * barHeight}
            width={width}
            height={barHeight - 4}
            rx="4"
            fill="#f97316"
          />
        )
      })}
      <text x="300" y="452" textAnchor="middle" fontSize="14" fill="#334155">
        {xField}
      </text>
      <text x="40" y="280" fontSize="14" fill="#334155">
        {yField}
      </text>
    </svg>
  )
}

function ChartMessage({ message }) {
  return (
    <div style={emptyStateStyle}>
      <p style={{ margin: 0, color: "#475569" }}>{message}</p>
    </div>
  )
}

function parseCsv(text) {
  const rows = []
  let row = []
  let cell = ""
  let inQuotes = false

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index]
    const nextCharacter = text[index + 1]

    if (character === "\"") {
      if (inQuotes && nextCharacter === "\"") {
        cell += "\""
        index += 1
      } else {
        inQuotes = !inQuotes
      }
      continue
    }

    if (character === "," && !inQuotes) {
      row.push(cell)
      cell = ""
      continue
    }

    if ((character === "\n" || character === "\r") && !inQuotes) {
      if (character === "\r" && nextCharacter === "\n") {
        index += 1
      }

      row.push(cell)
      rows.push(row)
      row = []
      cell = ""
      continue
    }

    cell += character
  }

  if (cell !== "" || row.length > 0) {
    row.push(cell)
    rows.push(row)
  }

  return rows
}

function parseNumber(value) {
  const numeric = Number(String(value || "").replace(/,/g, ""))
  return Number.isFinite(numeric) ? numeric : null
}

function getNumericValues(records, field) {
  return records.map((record) => parseNumber(record[field])).filter((value) => value !== null)
}

function getNumericPairs(records, xField, yField) {
  return records
    .map((record) => ({
      x: parseNumber(record[xField]),
      y: parseNumber(record[yField]),
    }))
    .filter((point) => point.x !== null && point.y !== null)
}

function countCategories(records, field) {
  return records.reduce((counts, record) => {
    const key = record[field] || "Blank"
    counts[key] = (counts[key] || 0) + 1
    return counts
  }, {})
}

function buildHistogram(values, binCount) {
  if (!values.length) {
    return []
  }

  const min = Math.min(...values)
  const max = Math.max(...values)
  const width = max === min ? 1 : (max - min) / binCount
  const bins = Array.from({ length: binCount }, (_, index) => ({
    start: min + index * width,
    end: min + (index + 1) * width,
    count: 0,
  }))

  values.forEach((value) => {
    const rawIndex = width === 0 ? 0 : Math.floor((value - min) / width)
    const index = Math.min(Math.max(rawIndex, 0), bins.length - 1)
    bins[index].count += 1
  })

  return bins
}

function summarize(values) {
  const sorted = [...values].sort((left, right) => left - right)
  return {
    q1: percentile(sorted, 0.25),
    median: percentile(sorted, 0.5),
    q3: percentile(sorted, 0.75),
  }
}

function percentile(sortedValues, value) {
  if (!sortedValues.length) {
    return 0
  }

  const index = (sortedValues.length - 1) * value
  const lower = Math.floor(index)
  const upper = Math.ceil(index)

  if (lower === upper) {
    return sortedValues[lower]
  }

  return sortedValues[lower] + (sortedValues[upper] - sortedValues[lower]) * (index - lower)
}

function pearson(points) {
  if (points.length < 2) {
    return 0
  }

  const xMean = points.reduce((sum, point) => sum + point.x, 0) / points.length
  const yMean = points.reduce((sum, point) => sum + point.y, 0) / points.length

  const numerator = points.reduce((sum, point) => sum + (point.x - xMean) * (point.y - yMean), 0)
  const xVariance = points.reduce((sum, point) => sum + (point.x - xMean) ** 2, 0)
  const yVariance = points.reduce((sum, point) => sum + (point.y - yMean) ** 2, 0)
  const denominator = Math.sqrt(xVariance * yVariance)

  return denominator === 0 ? 0 : numerator / denominator
}

function heatColor(value) {
  if (value > 0.6) {
    return "#f97316"
  }

  if (value > 0.2) {
    return "#fdba74"
  }

  if (value < -0.6) {
    return "#2563eb"
  }

  if (value < -0.2) {
    return "#93c5fd"
  }

  return "#e2e8f0"
}

function scale(value, values, size) {
  const min = Math.min(...values)
  const max = Math.max(...values)

  if (min === max) {
    return size / 2
  }

  return ((value - min) / (max - min)) * size
}

function buildHeatmapFields(numericFields, xField, yField) {
  const fields = [xField, yField, ...numericFields].filter(Boolean)
  return [...new Set(fields)].filter((field) => numericFields.includes(field)).slice(0, 5)
}

function buildPairplotFields(numericFields, xField, yField) {
  const fields = [xField, yField, ...numericFields].filter(Boolean)
  return [...new Set(fields)].filter((field) => numericFields.includes(field)).slice(0, 4)
}

function describeArc(x, y, radius, startAngle, endAngle) {
  const start = polarToCartesian(x, y, radius, endAngle)
  const end = polarToCartesian(x, y, radius, startAngle)
  const largeArcFlag = endAngle - startAngle <= Math.PI ? "0" : "1"

  return [`M ${x} ${y}`, `L ${start.x} ${start.y}`, `A ${radius} ${radius} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`, "Z"].join(" ")
}

function polarToCartesian(centerX, centerY, radius, angleInRadians) {
  return {
    x: centerX + radius * Math.cos(angleInRadians),
    y: centerY + radius * Math.sin(angleInRadians),
  }
}

function formatChartTitle(chartType) {
  return CHART_OPTIONS.find((option) => option.value === chartType)?.label || "Chart"
}

const palette = ["#0f766e", "#dc2626", "#7c3aed", "#2563eb", "#ea580c", "#16a34a"]

const pageStyle = {
  minHeight: "100vh",
  background:
    "radial-gradient(circle at 12% 18%, rgba(244,114,182,0.3), transparent 22%), radial-gradient(circle at 86% 14%, rgba(56,189,248,0.28), transparent 24%), radial-gradient(circle at 76% 82%, rgba(250,204,21,0.28), transparent 22%), linear-gradient(135deg, #fff7ed 0%, #fdf2f8 36%, #eef2ff 72%, #ecfeff 100%)",
  color: "#0f172a",
  padding: "40px 24px 80px",
}

const heroStyle = {
  maxWidth: "1120px",
  margin: "0 auto 24px",
  display: "grid",
  gap: "24px",
  gridTemplateColumns: "minmax(0, 1.6fr) minmax(280px, 0.8fr)",
  alignItems: "start",
}

const eyebrowStyle = {
  textTransform: "uppercase",
  letterSpacing: "0.18em",
  fontSize: "12px",
  fontWeight: 700,
  color: "#db2777",
  margin: "0 0 10px",
}

const headingStyle = {
  fontSize: "clamp(2.4rem, 5vw, 4.6rem)",
  lineHeight: 0.96,
  margin: 0,
  maxWidth: "9ch",
  color: "#111827",
  textShadow: "0 8px 30px rgba(255,255,255,0.55)",
}

const leadStyle = {
  maxWidth: "760px",
  color: "#334155",
  fontSize: "1.05rem",
  lineHeight: 1.6,
  margin: "14px 0 0",
}

const badgeRowStyle = {
  display: "flex",
  flexWrap: "wrap",
  gap: "10px",
  marginTop: "18px",
}

const badgeStyle = {
  display: "inline-flex",
  alignItems: "center",
  padding: "8px 14px",
  borderRadius: "999px",
  fontSize: "0.82rem",
  fontWeight: 700,
  boxShadow: "0 10px 24px rgba(15,23,42,0.08)",
}

const statsGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
  gap: "12px",
}

const statCardStyle = {
  background: "linear-gradient(160deg, rgba(255,255,255,0.96) 0%, rgba(255,255,255,0.82) 100%)",
  border: "1px solid rgba(255,255,255,0.9)",
  borderRadius: "26px",
  padding: "20px 22px",
  backdropFilter: "blur(16px)",
  boxShadow: "0 22px 48px rgba(168,85,247,0.12)",
}

const statLabelStyle = {
  display: "block",
  color: "#7c3aed",
  fontSize: "0.82rem",
  marginBottom: "10px",
  fontWeight: 700,
  textTransform: "uppercase",
  letterSpacing: "0.08em",
}

const statValueStyle = {
  display: "block",
  fontSize: "1.1rem",
  wordBreak: "break-word",
  color: "#111827",
}

const controlsCardStyle = {
  maxWidth: "1120px",
  margin: "0 auto 24px",
  background:
    "linear-gradient(135deg, rgba(255,255,255,0.92) 0%, rgba(254,249,195,0.76) 48%, rgba(224,231,255,0.88) 100%)",
  border: "1px solid rgba(255,255,255,0.95)",
  borderRadius: "30px",
  padding: "24px",
  boxShadow: "0 28px 90px rgba(236,72,153,0.14)",
}

const controlsGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
  gap: "16px",
}

const fieldStyle = {
  display: "grid",
  gap: "8px",
  color: "#312e81",
  fontWeight: 700,
}

const chartCardStyle = {
  maxWidth: "1120px",
  margin: "0 auto",
  background:
    "linear-gradient(180deg, rgba(255,255,255,0.96) 0%, rgba(240,249,255,0.96) 100%)",
  borderRadius: "34px",
  padding: "24px",
  border: "1px solid rgba(255,255,255,0.95)",
  boxShadow: "0 28px 90px rgba(14,165,233,0.14)",
}

const chartHeaderStyle = {
  display: "flex",
  justifyContent: "space-between",
  gap: "16px",
  marginBottom: "18px",
  paddingBottom: "14px",
  borderBottom: "1px solid rgba(59,130,246,0.12)",
}

const chartTitleStyle = {
  margin: 0,
  fontSize: "1.35rem",
  fontWeight: 700,
  color: "#111827",
}

const chartSubtitleStyle = {
  margin: "8px 0 0",
  color: "#7c3aed",
  fontWeight: 600,
}

const statusStyle = {
  margin: "14px 0 8px",
  color: "#be185d",
  fontWeight: 600,
}

const hintStyle = {
  margin: 0,
  color: "#475569",
}

const svgStyle = {
  width: "100%",
  height: "auto",
  minHeight: "320px",
}

const wideSvgStyle = {
  width: "100%",
  height: "auto",
  minWidth: "680px",
}

const pieStyle = {
  width: "100%",
  maxWidth: "360px",
  height: "auto",
}

const splitChartStyle = {
  display: "grid",
  gridTemplateColumns: "minmax(0, 360px) minmax(0, 1fr)",
  gap: "24px",
  alignItems: "center",
}

const legendStyle = {
  display: "grid",
  gap: "10px",
}

const legendItemStyle = {
  display: "flex",
  alignItems: "center",
  gap: "10px",
  color: "#1f2937",
  background: "rgba(255,255,255,0.72)",
  padding: "10px 12px",
  borderRadius: "14px",
}

const legendSwatchStyle = {
  width: "14px",
  height: "14px",
  borderRadius: "999px",
}

const captionStyle = {
  margin: "14px 0 0",
  color: "#334155",
  fontWeight: 600,
}

const emptyStateStyle = {
  minHeight: "280px",
  display: "grid",
  placeItems: "center",
  textAlign: "center",
  borderRadius: "26px",
  background: "linear-gradient(135deg, #fef3c7 0%, #fde68a 18%, #fbcfe8 54%, #bfdbfe 100%)",
  padding: "24px",
  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.55)",
}
