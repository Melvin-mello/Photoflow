/** Hash-router-safe "skip to content" link (a plain #anchor would change the route). */
export function SkipLink({ target, label }: { target: string; label: string }) {
  return (
    <a
      href={`#${target}`}
      className="skip-link"
      onClick={(e) => {
        e.preventDefault();
        const el = document.getElementById(target);
        el?.focus();
        el?.scrollIntoView();
      }}
    >
      {label}
    </a>
  );
}
