import { Link } from "react-router-dom";

export default function Nav() {
  return (
    <nav style={{ padding: "12px 24px", fontFamily: "sans-serif", borderBottom: "1px solid #ccc", display: "flex", gap: 20 }}>
      <Link to="/customer">Customer</Link>
      <Link to="/driver">Driver</Link>
      <Link to="/db">Database</Link>
    </nav>
  );
}
