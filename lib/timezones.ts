/** Time zones offered for events, grouped by region. The value is the standard zone name; the label is the city people know. */
export const TIMEZONE_GROUPS: { group: string; zones: string[] }[] = [
  { group: 'Africa', zones: ['Africa/Djibouti', 'Africa/Addis_Ababa', 'Africa/Asmara', 'Africa/Mogadishu', 'Africa/Nairobi', 'Africa/Kampala', 'Africa/Dar_es_Salaam', 'Africa/Kigali', 'Africa/Khartoum', 'Africa/Juba', 'Africa/Cairo', 'Africa/Tripoli', 'Africa/Tunis', 'Africa/Algiers', 'Africa/Casablanca', 'Africa/Dakar', 'Africa/Abidjan', 'Africa/Accra', 'Africa/Lagos', 'Africa/Kinshasa', 'Africa/Luanda', 'Africa/Harare', 'Africa/Johannesburg'] },
  { group: 'Middle East', zones: ['Asia/Riyadh', 'Asia/Aden', 'Asia/Muscat', 'Asia/Dubai', 'Asia/Doha', 'Asia/Bahrain', 'Asia/Kuwait', 'Asia/Baghdad', 'Asia/Amman', 'Asia/Beirut', 'Asia/Damascus', 'Asia/Jerusalem', 'Asia/Tehran', 'Europe/Istanbul'] },
  { group: 'Asia', zones: ['Asia/Karachi', 'Asia/Kabul', 'Asia/Tashkent', 'Asia/Kolkata', 'Asia/Dhaka', 'Asia/Colombo', 'Asia/Bangkok', 'Asia/Jakarta', 'Asia/Singapore', 'Asia/Kuala_Lumpur', 'Asia/Manila', 'Asia/Hong_Kong', 'Asia/Shanghai', 'Asia/Taipei', 'Asia/Seoul', 'Asia/Tokyo'] },
  { group: 'Europe', zones: ['Europe/London', 'Europe/Dublin', 'Europe/Lisbon', 'Europe/Madrid', 'Europe/Paris', 'Europe/Brussels', 'Europe/Amsterdam', 'Europe/Berlin', 'Europe/Zurich', 'Europe/Rome', 'Europe/Vienna', 'Europe/Prague', 'Europe/Warsaw', 'Europe/Stockholm', 'Europe/Oslo', 'Europe/Copenhagen', 'Europe/Helsinki', 'Europe/Athens', 'Europe/Bucharest', 'Europe/Kyiv', 'Europe/Moscow'] },
  { group: 'United States and Canada', zones: ['America/New_York', 'America/Chicago', 'America/Denver', 'America/Phoenix', 'America/Los_Angeles', 'America/Anchorage', 'Pacific/Honolulu', 'America/Toronto', 'America/Vancouver'] },
  { group: 'Other', zones: ['UTC'] },
];
const NAMES: Record<string, string> = {
  'America/New_York': 'New York (Eastern)', 'America/Chicago': 'Chicago (Central)', 'America/Denver': 'Denver (Mountain)', 'America/Phoenix': 'Phoenix (Arizona)',
  'America/Los_Angeles': 'Los Angeles (Pacific)', 'America/Anchorage': 'Anchorage (Alaska)', 'Pacific/Honolulu': 'Honolulu (Hawaii)', 'Asia/Aden': 'Aden (Yemen)',
  'Asia/Kolkata': 'Kolkata (India)', 'Europe/Kyiv': 'Kyiv', 'UTC': 'UTC',
};
export const zoneName = (z: string) => NAMES[z] ?? (z.split('/').pop() ?? z).replace(/_/g, ' ');
