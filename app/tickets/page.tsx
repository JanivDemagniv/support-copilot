import { listTickets, PRIORITIES } from "@/lib/tickets";

export const dynamic = "force-dynamic";

export default async function TicketsPage() {
  const tickets = await listTickets();
  const counts = PRIORITIES.map((p) => ({ p, n: tickets.filter((t) => t.priority === p && t.status !== "resolved").length }));

  return (
    <div className="tickets">
      <h1>Tickets opened by the agent</h1>
      <div className="stats">
        {counts.map(({ p, n }) => (
          <div key={p} className="stat">
            <span className={`priority ${p}`}>{p}</span>
            <strong>{n}</strong>
          </div>
        ))}
      </div>

      {tickets.length === 0 ? (
        <p className="muted">No tickets yet. Ask the agent for a refund or report an outage to see triage in action.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Summary</th>
              <th>Category</th>
              <th>Priority</th>
              <th>Status</th>
              <th>Created</th>
            </tr>
          </thead>
          <tbody>
            {tickets.map((t) => (
              <tr key={t.id}>
                <td className="mono">{t.id}</td>
                <td>
                  <div dir="auto">{t.summary}</div>
                  <div className="muted small" dir="auto">{t.details}</div>
                </td>
                <td>{t.category}</td>
                <td>
                  <span className={`priority ${t.priority}`}>{t.priority}</span>
                </td>
                <td>{t.status.replace("_", " ")}</td>
                <td className="small">{new Date(t.createdAt).toLocaleString("en-GB")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
