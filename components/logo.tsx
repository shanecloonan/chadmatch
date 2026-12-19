export function Logo({
  alt,
  className,
  width,
  height,
}: {
  alt: string;
  className?: string;
  width?: number;
  height?: number;
}) {
  return <img src="/x10-logo.svg" alt={alt} className={className} width={width} height={height} />;
}
