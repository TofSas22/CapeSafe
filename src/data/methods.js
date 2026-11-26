// Crime methods are the clustering keys for syndicate detection.
// Stored as keys in the database, only displayed translated (`method.<key>`, `sign.<key>`).
export const METHODS = [
  'trail_mugging',
  'airport_follow',
  'atm_distraction',
  'fake_police',
  'smash_grab',
  'car_breakin',
  'pickpocket',
  'other',
]

// Stored exactly as written here; displayed through `crime.<value>`.
export const CRIME_TYPES = ['Robbery', 'Theft', 'Assault', 'Scam', 'Hijacking']
export const SOS_TYPE = 'SOS'

// Case progress, in order. `arrest` and `resolved` are both end states.
export const STATUSES = ['logged', 'called_back', 'saps_case', 'investigating', 'arrest', 'resolved']
export const OPEN_STATUSES = ['logged', 'called_back', 'saps_case', 'investigating']

// Countries offered on the report form (ISO codes; names come from lang files).
export const COUNTRIES = ['GB', 'DE', 'FR', 'US', 'NL', 'ZA', 'OTHER']
