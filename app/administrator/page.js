import NotebookBuilder from "@/components/administrator/NotebookBuilder"
import TutorialBuilder from "@/components/administrator/TutorialBuilder"
import ChartsBuilder from "@/components/administrator/ChartsBuilder"

export default function AdministratorPage() {
  return (
    <div style={{ padding: "40px" }}>
      <h1>Notebook Studio - Admin Dashboard</h1>

      <NotebookBuilder />
      <hr />

      <TutorialBuilder />
      <hr />

      <ChartsBuilder />
    </div>
  )
}