'use client';
import { useState } from 'react';
import { TIMEZONE_GROUPS, zoneName } from '@/lib/timezones';

/** Time zone picker plus the Location box. Picking a time zone fills the Location with that city (it can still be edited). */
export default function ZoneLocationFields({ timezone, location }: { timezone?: string | null; location?: string | null }) {
  const [loc, setLoc] = useState(location ?? '');
  const tz = timezone ?? 'Africa/Djibouti';
  return (
    <>
      <div>
        <label htmlFor="timezone">Time Zone Shown on the Website</label>
        <select
          id="timezone"
          name="timezone"
          className="field"
          defaultValue={tz}
          onChange={(ev) => {
            const z = ev.target.value;
            if (z && z !== 'UTC') setLoc(zoneName(z).replace(/\s*\(.*\)\s*$/, ''));
          }}
        >
          {timezone && !TIMEZONE_GROUPS.some((g) => g.zones.includes(timezone)) && <option value={timezone}>{timezone}</option>}
          {TIMEZONE_GROUPS.map((g) => (
            <optgroup key={g.group} label={g.group}>
              {g.zones.map((z) => <option key={z} value={z}>{zoneName(z)}</option>)}
            </optgroup>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="location">Location</label>
        <input id="location" name="location" className="field" value={loc} onChange={(ev) => setLoc(ev.target.value)} />
      </div>
    </>
  );
}
