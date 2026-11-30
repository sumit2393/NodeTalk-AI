interface BrandProps {
  className?: string;
}

export function Brand({ className = '' }: BrandProps) {
  return (
    <div className={`brand-lockup ${className}`.trim()}>
      <div className="brand-mark">N</div>
      <div>
        <strong>NodeTalk</strong>
        <span>DATA WORKSPACE</span>
      </div>
    </div>
  );
}
