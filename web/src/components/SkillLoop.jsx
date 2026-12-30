import { ArrowRightLeft, Briefcase, GraduationCap } from 'lucide-react';

// Three stops on one circle. x and y: the middle of the stop. The colours are those of the sign-up pages.
const STOPS = [
  { name: 'Learn', tone: 'blue', x: 180, y: 70, Icon: GraduationCap },
  { name: 'Exchange', tone: 'gold', x: 284, y: 250, Icon: ArrowRightLeft },
  { name: 'Earn', tone: 'green', x: 76, y: 250, Icon: Briefcase },
];

// The picture at the top of the home page. The text beside it says the same, so screen readers skip it.
export default function SkillLoop() {
  return (
    <svg className="skill-loop" viewBox="0 0 360 340" aria-hidden="true">
      <circle className="skill-loop-line" cx="180" cy="190" r="120" />
      {STOPS.map(({ name, tone, x, y, Icon }) => (
        <g key={name} className={`skill-loop-${tone}`}>
          <circle cx={x} cy={y} r="44" />
          <Icon x={x - 17} y={y - 17} width={34} height={34} />
          <text x={x} y={y + 70}>
            {name}
          </text>
        </g>
      ))}
    </svg>
  );
}
