import Link from "next/link"

export default function ChartsBuilder() {
  return (
    <section style={sectionStyle}>
      <h2 style={{ marginTop: 0 }}>Heart Disease Analysis</h2>
      <p style={copyStyle}>
        Open the dedicated analysis page to upload a CSV, choose the field, and switch between
        distplot, pie, violin, heatmap, pairplot, and joint plot views.
      </p>
      <Link href="/heart-disease-analysis" style={linkStyle}>
        Open analysis page
      </Link>
    </section>
  )
}

const sectionStyle = {
  border: "1px solid #d4d4d8",
  borderRadius: "12px",
  padding: "24px",
}

const copyStyle = {
  color: "#52525b",
  marginBottom: "16px",
}

const linkStyle = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  borderRadius: "999px",
  background: "#0f172a",
  color: "#fff",
  padding: "10px 18px",
  textDecoration: "none",
}
