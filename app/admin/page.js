import CsvNotebookBuilder from "@/components/CsvNotebookBuilder"

export default function AdminPage() {
  return (
    <main style={{ padding: "40px" }}>
      <h1>Notebook Studio Admin</h1>
      <CsvNotebookBuilder />
    </main>
  )
}
