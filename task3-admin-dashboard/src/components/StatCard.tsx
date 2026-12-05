interface StatCardProps {
  label: string;
  value: string;
  detail?: string;
}

export function StatCard({ label, value, detail }: StatCardProps) {
  return (
    <div className="card glass h-100 stat-card">
      <div className="card-body p-4">
        <p className="muted-label mb-2">{label}</p>
        <p className="h2 mb-1 num stat-value">{value}</p>
        {detail !== undefined && <p className="small text-body-secondary mb-0">{detail}</p>}
      </div>
    </div>
  );
}
