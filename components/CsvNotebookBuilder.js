"use client"

import { useMemo, useState } from "react"

const DEFAULT_STEPS = {
  preview: true,
  missingness: true,
  drop_duplicates: true,
}

export default function CsvNotebookBuilder() {
  const [file, setFile] = useState(null)
  const [datasetName, setDatasetName] = useState("")
  const [steps, setSteps] = useState(DEFAULT_STEPS)
  const [status, setStatus] = useState({ type: "idle", message: "" })
  const [result, setResult] = useState(null)

  const inferredName = useMemo(() => {
    if (!file) {
      return ""
    }

    return file.name.replace(/\.csv$/i, "")
  }, [file])

  const effectiveDatasetName = datasetName.trim() || inferredName

  const handleStepChange = (event) => {
    const { name, checked } = event.target

    setSteps((current) => ({
      ...current,
      [name]: checked,
    }))
  }

  const handleFileChange = (event) => {
    const nextFile = event.target.files?.[0] ?? null

    setFile(nextFile)
    setResult(null)
    setStatus({ type: "idle", message: "" })

    if (!datasetName.trim() && nextFile) {
      setDatasetName(nextFile.name.replace(/\.csv$/i, ""))
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!file) {
      setStatus({ type: "error", message: "Select a CSV file first." })
      return
    }

    if (!effectiveDatasetName) {
      setStatus({ type: "error", message: "Provide a dataset name." })
      return
    }

    const formData = new FormData()

    formData.append("file", file)
    formData.append("datasetName", effectiveDatasetName)
    formData.append("steps", JSON.stringify(steps))

    setStatus({ type: "loading", message: "Saving CSV and generating notebook..." })
    setResult(null)

    try {
      const response = await fetch("/api/notebook", {
        method: "POST",
        body: formData,
      })

      const payload = await response.json()

      if (!response.ok) {
        throw new Error(payload.error || "Notebook generation failed.")
      }

      setResult(payload)
      setStatus({ type: "success", message: "Notebook assets created." })
    } catch (error) {
      setStatus({
        type: "error",
        message: error.message || "Notebook generation failed.",
      })
    }
  }

  return (
    <section style={sectionStyle}>
      <h2 style={{ marginTop: 0 }}>CSV Notebook Builder</h2>
      <p style={helperTextStyle}>
        Upload a raw CSV and generate a starter notebook, the saved raw file, and a cleaned CSV scaffold in{" "}
        <code>app/ipynb</code>.
      </p>

      <form onSubmit={handleSubmit} style={formStyle}>
        <label style={fieldStyle}>
          <span>Raw CSV file</span>
          <input type="file" accept=".csv,text/csv" onChange={handleFileChange} />
        </label>

        <label style={fieldStyle}>
          <span>Dataset name</span>
          <input
            type="text"
            value={datasetName}
            onChange={(event) => setDatasetName(event.target.value)}
            placeholder="customer_churn"
          />
        </label>

        <fieldset style={fieldsetStyle}>
          <legend>Cleaning steps</legend>

          <label style={checkboxStyle}>
            <input
              type="checkbox"
              name="preview"
              checked={steps.preview}
              onChange={handleStepChange}
            />
            Preview data and schema
          </label>

          <label style={checkboxStyle}>
            <input
              type="checkbox"
              name="missingness"
              checked={steps.missingness}
              onChange={handleStepChange}
            />
            Inspect and fill missing values
          </label>

          <label style={checkboxStyle}>
            <input
              type="checkbox"
              name="drop_duplicates"
              checked={steps.drop_duplicates}
              onChange={handleStepChange}
            />
            Remove duplicate rows
          </label>
        </fieldset>

        <button type="submit" disabled={status.type === "loading"} style={buttonStyle}>
          {status.type === "loading" ? "Generating..." : "Generate Notebook Assets"}
        </button>
      </form>

      {status.message ? (
        <p style={{ color: status.type === "error" ? "#b91c1c" : "#14532d", marginBottom: 0 }}>
          {status.message}
        </p>
      ) : null}

      {result ? (
        <div style={resultStyle}>
          <p style={{ marginTop: 0 }}>
            Saved dataset <strong>{result.dataset}</strong> with {result.rowCount} cleaned row(s) in{" "}
            <code>app/ipynb</code>.
          </p>
          <ul style={listStyle}>
            <li>Raw CSV: <code>{result.files.rawCsv}</code></li>
            <li>Notebook: <code>{result.files.notebook}</code></li>
            <li>Cleaned CSV: <code>{result.files.cleanedCsv}</code></li>
          </ul>
        </div>
      ) : null}
    </section>
  )
}

const sectionStyle = {
  border: "1px solid #d4d4d8",
  borderRadius: "12px",
  padding: "24px",
  maxWidth: "720px",
}

const formStyle = {
  display: "grid",
  gap: "16px",
}

const fieldStyle = {
  display: "grid",
  gap: "8px",
}

const fieldsetStyle = {
  display: "grid",
  gap: "10px",
  border: "1px solid #e4e4e7",
  padding: "16px",
  borderRadius: "10px",
}

const checkboxStyle = {
  display: "flex",
  alignItems: "center",
  gap: "8px",
}

const buttonStyle = {
  width: "fit-content",
  padding: "10px 16px",
  borderRadius: "8px",
  border: "none",
  background: "#111827",
  color: "#fff",
  cursor: "pointer",
}

const helperTextStyle = {
  color: "#52525b",
  marginBottom: "20px",
}

const resultStyle = {
  marginTop: "20px",
  padding: "16px",
  borderRadius: "10px",
  background: "#f4f4f5",
}

const listStyle = {
  marginBottom: 0,
}
