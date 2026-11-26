// App areas, all in the City of Cape Town. Names and tips live in data/lang/*.js
// under `zone.<id>.*`; this file holds only the structure.
// `precincts` maps each area to the SAPS station(s) in area_baseline.
// `watch` lists the criminal methods (data/methods.js) most reported there.

export const ZONES = [
  {
    id: 'airport',
    lat: -33.9715, lng: 18.6021,
    risk: 'high',
    precincts: ['Nyanga'], // N2 Exit 18 wrong turn leads into Nyanga
    watch: ['airport_follow', 'smash_grab', 'fake_police'],
    rules: ['rule.airport_route', 'rule.no_stop_exit18', 'rule.lock_doors'],
  },
  {
    id: 'cbd',
    lat: -33.9249, lng: 18.4241,
    risk: 'mid',
    precincts: ['Cape Town Central'],
    watch: ['atm_distraction', 'pickpocket', 'smash_grab'],
    rules: ['rule.atm_inside', 'rule.phone_away', 'rule.emergency_numbers'],
  },
  {
    id: 'lionshead',
    lat: -33.9356, lng: 18.3890,
    risk: 'high',
    precincts: ['Sea Point', 'Camps Bay'],
    watch: ['trail_mugging', 'car_breakin', 'pickpocket'],
    rules: ['rule.hike_group', 'rule.daylight', 'rule.emergency_numbers'],
  },
  {
    id: 'tafelberg',
    lat: -33.9576, lng: 18.4030, // upper cableway station, front of the plateau
    risk: 'mid',
    precincts: ['Cape Town Central', 'Camps Bay'],
    watch: ['trail_mugging', 'car_breakin'],
    rules: ['rule.hike_group', 'rule.cableway', 'rule.emergency_numbers'],
  },
  {
    id: 'waterfront',
    lat: -33.9036, lng: 18.4207,
    risk: 'low',
    precincts: ['Table Bay Harbour'],
    watch: ['pickpocket', 'atm_distraction', 'car_breakin'],
    rules: ['rule.atm_inside', 'rule.phone_away', 'rule.official_taxis'],
  },
]

export const ZONE_IDS = ZONES.map((z) => z.id)
export const zoneById = (id) => ZONES.find((z) => z.id === id)

// N2 Exit 18: the wrong turn off the airport road that tourists are warned about.
export const EXIT_18 = { lat: -33.9590, lng: 18.5800 }

// The three arrival rules on Welcome and Home.
export const ARRIVAL_RULES = ['rule.airport_route', 'rule.atm_inside', 'rule.emergency_numbers']
