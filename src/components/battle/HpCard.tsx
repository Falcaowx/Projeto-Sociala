interface HpCardProps {
  nameId: string;
  name: string;
  level: string;
  barId: string;
  hpTextId: string;
  hpText: string;
}

export function HpCard({
  nameId,
  name,
  level,
  barId,
  hpTextId,
  hpText
}: HpCardProps) {
  return (
    <div className="hp-card">
      <div className="hp-card-head">
        <span id={nameId}>{name}</span>
        <span>{level}</span>
      </div>
      <div className="hp-bar-outer">
        <div className="hp-bar-inner" id={barId} />
      </div>
      <div className="hp-numbers" id={hpTextId}>
        {hpText}
      </div>
    </div>
  );
}
