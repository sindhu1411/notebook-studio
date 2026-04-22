import { mkdir, writeFile } from "fs/promises"
import path from "path"

export const runtime = "nodejs"

export async function POST(req) {
  try {
    const formData = await req.formData()
    const file = formData.get("file")
    const datasetName = formData.get("datasetName")
    const steps = parseSteps(formData.get("steps"))

    if (!(file instanceof File)) {
      return Response.json({ error: "A CSV file is required." }, { status: 400 })
    }

    const rawDatasetName = typeof datasetName === "string" ? datasetName : file.name.replace(/\.csv$/i, "")
    const datasetSlug = sanitizeDatasetName(rawDatasetName)

    if (!datasetSlug) {
      return Response.json({ error: "A valid dataset name is required." }, { status: 400 })
    }

    const originalFileName = sanitizeFileName(file.name)

    if (!originalFileName.toLowerCase().endsWith(".csv")) {
      return Response.json({ error: "Only CSV uploads are supported." }, { status: 400 })
    }

    const bytes = Buffer.from(await file.arrayBuffer())
    const rawCsv = bytes.toString("utf8")
    const cleaned = cleanCsv(rawCsv, steps)
    const notebook = buildNotebook({
      rawCsvFileName: `${datasetSlug}.raw.csv`,
      cleanedCsvFileName: `${datasetSlug}.cleaned.csv`,
      steps,
    })

    const notebookDir = path.join(process.cwd(), "app", "ipynb")
    const rawCsvPath = path.join(notebookDir, `${datasetSlug}.raw.csv`)
    const notebookPath = path.join(notebookDir, `${datasetSlug}.ipynb`)
    const cleanedCsvPath = path.join(notebookDir, `${datasetSlug}.cleaned.csv`)

    await mkdir(notebookDir, { recursive: true })
    await writeFile(rawCsvPath, rawCsv, "utf8")
    await writeFile(notebookPath, JSON.stringify(notebook, null, 2), "utf8")
    await writeFile(cleanedCsvPath, cleaned.csv, "utf8")

    return Response.json({
      dataset: datasetSlug,
      rowCount: cleaned.rowCount,
      files: {
        rawCsv: toProjectRelative(rawCsvPath),
        notebook: toProjectRelative(notebookPath),
        cleanedCsv: toProjectRelative(cleanedCsvPath),
      },
    })
  } catch (error) {
    return Response.json(
      {
        error: error instanceof Error ? error.message : "Notebook generation failed.",
      },
      { status: 500 }
    )
  }
}

function parseSteps(value) {
  if (typeof value !== "string") {
    return {}
  }

  try {
    const parsed = JSON.parse(value)
    return typeof parsed === "object" && parsed !== null ? parsed : {}
  } catch {
    return {}
  }
}

function sanitizeDatasetName(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

function sanitizeFileName(value) {
  return String(value || "dataset.csv")
    .trim()
    .replace(/[/\\]/g, "-")
}

function toProjectRelative(value) {
  return path.relative(process.cwd(), value)
}

function cleanCsv(csvText, steps) {
  const rows = parseCsv(csvText)

  if (!rows.length) {
    return { csv: "", rowCount: 0 }
  }

  const header = rows[0].map((cell) => cell.trim())
  let dataRows = rows
    .slice(1)
    .map((row) => normalizeRow(row, header.length))
    .map((row) => row.map((cell) => cell.trim()))
    .filter((row) => row.some((cell) => cell !== ""))

  if (steps.drop_duplicates) {
    const seen = new Set()

    dataRows = dataRows.filter((row) => {
      const key = JSON.stringify(row)

      if (seen.has(key)) {
        return false
      }

      seen.add(key)
      return true
    })
  }

  const cleanedRows = [header, ...dataRows]
  return {
    csv: stringifyCsv(cleanedRows),
    rowCount: dataRows.length,
  }
}

function normalizeRow(row, width) {
  const nextRow = row.slice(0, width)

  while (nextRow.length < width) {
    nextRow.push("")
  }

  return nextRow
}

function parseCsv(csvText) {
  const rows = []
  let row = []
  let cell = ""
  let inQuotes = false

  for (let index = 0; index < csvText.length; index += 1) {
    const char = csvText[index]
    const next = csvText[index + 1]

    if (char === "\"") {
      if (inQuotes && next === "\"") {
        cell += "\""
        index += 1
      } else {
        inQuotes = !inQuotes
      }
      continue
    }

    if (char === "," && !inQuotes) {
      row.push(cell)
      cell = ""
      continue
    }

    if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && next === "\n") {
        index += 1
      }

      row.push(cell)
      rows.push(row)
      row = []
      cell = ""
      continue
    }

    cell += char
  }

  if (cell !== "" || row.length > 0) {
    row.push(cell)
    rows.push(row)
  }

  return rows
}

function stringifyCsv(rows) {
  return `${rows
    .map((row) =>
      row
        .map((cell) => {
          const value = String(cell ?? "")
          return /[",\n\r]/.test(value) ? `"${value.replace(/"/g, "\"\"")}"` : value
        })
        .join(",")
    )
    .join("\n")}\n`
}

function buildNotebook({ rawCsvFileName, cleanedCsvFileName, steps }) {
  const lines = [
    "import pandas as pd\n",
    "\n",
    `raw_path = "${rawCsvFileName}"\n`,
    `cleaned_path = "${cleanedCsvFileName}"\n`,
    "\n",
    "df = pd.read_csv(raw_path)\n",
  ]

  if (steps.preview) {
    lines.push("\n")
    lines.push("display(df.head())\n")
    lines.push("print(df.info())\n")
  }

  if (steps.missingness) {
    lines.push("\n")
    lines.push("missing_summary = df.isna().sum().sort_values(ascending=False)\n")
    lines.push("display(missing_summary[missing_summary > 0])\n")
    lines.push("df = df.fillna(\"\")\n")
  }

  if (steps.drop_duplicates) {
    lines.push("\n")
    lines.push("df = df.drop_duplicates()\n")
  }

  lines.push("\n")
  lines.push("df.columns = [column.strip() for column in df.columns]\n")
  lines.push("df.to_csv(cleaned_path, index=False)\n")
  lines.push("display(df.head())\n")

  return {
    cells: [
      {
        cell_type: "markdown",
        metadata: {},
        source: [
          "# CSV Cleaning Notebook\n",
          "\n",
          "This notebook was generated by the admin upload flow.\n",
        ],
      },
      {
        cell_type: "code",
        execution_count: null,
        metadata: {},
        outputs: [],
        source: lines,
      },
    ],
    metadata: {
      kernelspec: {
        display_name: "Python 3",
        language: "python",
        name: "python3",
      },
      language_info: {
        name: "python",
        version: "3.x",
      },
    },
    nbformat: 4,
    nbformat_minor: 5,
  }
}
