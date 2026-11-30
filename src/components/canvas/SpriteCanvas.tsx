interface SpriteCanvasProps {
  id: string;
  width: number;
  height: number;
}

export function SpriteCanvas({ id, width, height }: SpriteCanvasProps) {
  return (
    <canvas
      id={id}
      width={width}
      height={height}
      className="battle-sprite-canvas"
    />
  );
}
