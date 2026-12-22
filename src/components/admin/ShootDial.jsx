import React from 'react';
import { Link } from 'react-router-dom';
import DotNumber from '@/components/admin/DotNumber';
import { viewPath } from '@/components/admin/FounderShell';
import { STAGES } from '@/lib/founderToday';
import { money } from '@/lib/format';

const C = 220; // centre of the 440 x 440 drawing
const DISC = 172;
const HUB = 58;
const RING = 204;
const SWEEP = 270; // the goal runs from 12 o'clock round to 9

const at = (radius, degrees) => {
  const a = ((degrees - 90) * Math.PI) / 180;
  return [C + radius * Math.cos(a), C + radius * Math.sin(a)];
};
const p = (point) => point.map((n) => n.toFixed(2)).join(' ');
const arc = (radius, from, to) => `M${p(at(radius, from))}A${radius} ${radius} 0 ${to - from > 180 ? 1 : 0} 1 ${p(at(radius, to))}`;
const wedge = (from, to) =>
  `M${p(at(HUB, from))}L${p(at(DISC, from))}A${DISC} ${DISC} 0 0 1 ${p(at(DISC, to))}L${p(at(HUB, to))}A${HUB} ${HUB} 0 0 0 ${p(at(HUB, from))}Z`;

/**
 * The dial. Six slices, one for each place a shoot can stand, clockwise from the
 * first request to done; the ring outside is this week's fees on their way to
 * the goal. Each slice opens those shoots.
 */
export default function ShootDial({ stages, week, goal }) {
  const list = STAGES.filter((stage) => stage.key !== 'stopped');
  const share = Math.min(1, week / goal);
  const end = share * SWEEP;
  const ticks = Array.from({ length: 55 }, (_, i) => (i / 54) * SWEEP).filter((angle) => angle > end + 5);

  return (
    <div className="gd-dial">
      <svg viewBox="0 0 440 440" aria-hidden="true" className="gd-dial__ring">
        {ticks.map((angle) => (
          <line key={angle} x1={at(RING - 3, angle)[0]} y1={at(RING - 3, angle)[1]} x2={at(RING + 3, angle)[0]} y2={at(RING + 3, angle)[1]} />
        ))}
        {end > 1 && <path className="is-earned" d={arc(RING, 0, end)} />}
        <circle className="gd-dial__knob" cx={at(RING, end)[0]} cy={at(RING, end)[1]} r="13" />
        <circle className="gd-dial__dot" cx={at(RING, end)[0]} cy={at(RING, end)[1]} r="4.5" />
      </svg>
      <span className="gd-dial__goal">{money(goal)} goal</span>

      <div className="gd-dial__disc" aria-hidden="true" />
      <svg viewBox="0 0 440 440" className="gd-dial__wedges" role="group" aria-label="Where every shoot stands">
        {list.map((stage, i) => (
          <Link key={stage.key} to={viewPath({ view: 'shoots', stage: stage.key })} aria-label={`${stage.label}: ${stages[stage.key]}`}>
            <path d={wedge(i * 60 - 30, i * 60 + 30)} />
          </Link>
        ))}
        {list.map((stage, i) => (
          <line key={stage.key} x1={at(HUB + 4, i * 60 + 30)[0]} y1={at(HUB + 4, i * 60 + 30)[1]} x2={at(DISC - 3, i * 60 + 30)[0]} y2={at(DISC - 3, i * 60 + 30)[1]} />
        ))}
      </svg>
      {list.map((stage, i) => {
        const [x, y] = at(117, i * 60);
        return (
          <span
            key={stage.key}
            aria-hidden="true"
            className={`gd-dial__stage ${stages[stage.key] ? '' : 'is-zero'}`}
            style={{ left: `${(x / 440) * 100}%`, top: `${(y / 440) * 100}%` }}
          >
            <DotNumber value={stages[stage.key]} />
            {stage.label}
          </span>
        );
      })}
      <Link to={viewPath({ view: 'money' })} className="gd-dial__hub" aria-label={`${money(week)} in fees this week. Open money.`}>
        <strong>{money(week)}</strong>
        <small>this week</small>
      </Link>
    </div>
  );
}
