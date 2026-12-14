
import "./Logo.css";

export default function Logo({ size = 70, className = "" }) {
  const ROLE_URL = import.meta.env.PROD
    ? "/"
    : "http://localhost:5173/";

  return (
    <a
      href={ROLE_URL}
      className={`logo ${className}`}
      title="Back to Role Selection"
      style={{
        textDecoration: "none",
        cursor: "pointer",
      }}
    >
      <img
        src={`${import.meta.env.BASE_URL}logo.png`}
        alt="LifeCare AI"
        className="logo-full"
        style={{
          width: `${size}px`,
          height: `${size}px`,
        }}
      />
    </a>
  );
}
