const colors = { Active: 'green', Inactive: 'gray', 'On Leave': 'yellow', Terminated: 'red' };
export default function StatusBadge({ status }) { return <span className={`status-badge ${colors[status] || 'gray'}`}><span />{status}</span>; }
