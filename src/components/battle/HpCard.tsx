interface HpCardProps {
  character: string;
  characterId?: string;
  level: string;
  barId: string;
  textId: string;
  initialHp: string;
}

export function HpCard({
  character,
  characterId,
  level,
  barId,
  textId,
  initialHp
}: HpCardProps) {
  return (
    <div className="hp-card">
      <div className="hp-card-head">
        <span id={characterId}>{character}</span>
        <span>{level}</span>
      </div>
      <div className="hp-bar-outer">
        <div className="hp-bar-inner" id={barId} />
      </div>
      <div className="hp-numbers" id={textId}>
        {initialHp}
      </div>
    </div>
  );
}
