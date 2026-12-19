/** Small CSS loading spinner. `small` fits inside buttons; `label` adds text under a block spinner. */
export default function Spinner({ small = false, label = '' }) {
  if (small) return <span className="spinner small" role="status" aria-label="Loading" />;
  return (
    <div className="loading" role="status" aria-live="polite">
      <span className="spinner" />
      {label && <div className="loading-label">{label}</div>}
    </div>
  );
}
