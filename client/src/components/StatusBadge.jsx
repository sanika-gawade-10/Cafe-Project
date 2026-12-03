export default function StatusBadge({ value }) {
  const key = (value || "unknown").toLowerCase();
  return <span className={`badge badge-${key.replaceAll(" ", "-")}`}>{value || "Unknown"}</span>;
}
