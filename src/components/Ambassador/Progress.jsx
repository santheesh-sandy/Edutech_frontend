export default function Progress({ value, label }) {
  return (
    <div className="amb-progress">
      <div className="amb-bar" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label={label}><i style={{ width: `${value}%` }} /></div>
      <b>{value}%</b>
    </div>
  );
}
