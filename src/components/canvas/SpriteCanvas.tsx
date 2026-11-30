interface SpriteCanvasProps {
  id: string;
  width: number;
  height: number;
  className: string;
}

export function SpriteCanvas({
  id,
  width,
  height,
  className
}: SpriteCanvasProps) {
  return (
    <canvas
      id={id}
      width={width}
      height={height}
      className={className}
    />
  );
}
