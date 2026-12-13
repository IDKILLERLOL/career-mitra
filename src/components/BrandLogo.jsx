export default function BrandLogo({ size = "md", className = "" }) {
  const iconCls =
    size === "sm"
      ? "h-8 w-auto object-contain shrink-0 cm-brand-logo-img"
      : "h-8 sm:h-9 w-auto object-contain shrink-0 cm-brand-logo-img";
  const textCls =
    size === "sm"
      ? "h-8 sm:h-9 w-auto object-contain shrink-0 cm-brand-logo-img"
      : "h-9 sm:h-10 w-auto object-contain shrink-0 cm-brand-logo-img";

  return (
    <span className={`cm-brand-logo inline-flex items-center gap-2 shrink-0 select-none ${className}`}>
      <img src="/plain logo no bg.png" alt="" className={iconCls} />
      <img src="/plain text no bg.png" alt="CareerMitra" className={textCls} />
    </span>
  );
}
